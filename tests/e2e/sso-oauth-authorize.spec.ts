import { expect, test } from 'playwright/test';
import type { Page, Route } from 'playwright/test';

interface VueComponentInstance {
  emit: (eventName: string) => void;
}

interface VueComponentElement extends HTMLElement {
  __vueParentComponent?: VueComponentInstance;
}

interface AuthorizeCodeResponse {
  code: number;
  msg: string;
  data: {
    callbackUrl: string;
    code: string;
    state: string | null;
    silent: boolean;
    tokenExpire: boolean | null;
  };
}

const authorizeCodeRequestPath = '**/dev-api/sso/oauth/authorize/code**';
const preLoginRequestPath = '**/dev-api/preLogin';
const ssoTokenStorageKey = 'Admin-Token';

/** 通过组件公开的 success 事件完成拼图，避免将第三方拼图随机坐标作为授权页测试前置条件。 */
async function completePuzzleVerification(page: Page): Promise<void> {
  const puzzle = page.locator('.login-puzzle-vcode');
  await expect(puzzle).toBeVisible();
  await puzzle.evaluate(element => {
    const component = (element as VueComponentElement).__vueParentComponent;
    if (!component) {
      throw new Error('Unable to access the puzzle verification component.');
    }
    component.emit('success');
  });
}

/** 拦截应用回调地址，确保授权页测试不访问真实第三方应用。 */
async function mockApplicationCallback(page: Page): Promise<void> {
  await page.route('https://app.example.com/**', async (route: Route) => {
    await route.fulfill({ status: 200, contentType: 'text/html', body: '<main>Application callback</main>' });
  });
}

/** 构造接口确认的标准授权码换取成功响应。 */
function createAuthorizeCodeResponse(
  callbackUrl: string,
  code: string,
  state: string | null,
  tokenExpire: boolean | null
): AuthorizeCodeResponse {
  return {
    code: 200,
    msg: '操作成功.',
    data: {
      callbackUrl,
      code,
      state,
      silent: true,
      tokenExpire
    }
  };
}

test('converts legacy application authorization URLs to the frontend authorization route', async ({ page }) => {
  await page.goto('/login');

  const convertedUrls = await page.evaluate(async () => {
    const { resolveFrontendSsoAuthorizeUrl } = await import('/src/views/workspace/utils/applicationPresentation.ts');
    return {
      nestedQuery: resolveFrontendSsoAuthorizeUrl(
        '/login?redirect=%2Fapi%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1001%26silent%3Dtrue%26state%3Dcsrf-state%26callback%3Dhttps%253A%252F%252Fapp.example.com%252Fcallback%253Fsource%253Dsso'
      ),
      outerQuery: resolveFrontendSsoAuthorizeUrl(
        '/login?redirect=/api/sso/oauth/authorize/login?appKey=1002&silent=false&state=login-state&callback=https%3A%2F%2Fapp.example.com%2Fcallback'
      ),
      externalUrl: resolveFrontendSsoAuthorizeUrl('https://external.example.com/oauth/authorize?client_id=1003')
    };
  });

  const nestedQueryUrl = new URL(convertedUrls.nestedQuery);
  expect(nestedQueryUrl.pathname).toBe('/sso/oauth/authorize');
  expect(nestedQueryUrl.searchParams.get('appKey')).toBe('1001');
  expect(nestedQueryUrl.searchParams.get('silent')).toBe('true');
  expect(nestedQueryUrl.searchParams.get('state')).toBe('csrf-state');
  expect(nestedQueryUrl.searchParams.get('callback')).toBe('https://app.example.com/callback?source=sso');

  const outerQueryUrl = new URL(convertedUrls.outerQuery);
  expect(outerQueryUrl.pathname).toBe('/sso/oauth/authorize');
  expect(outerQueryUrl.searchParams.get('appKey')).toBe('1002');
  expect(outerQueryUrl.searchParams.get('silent')).toBe('false');
  expect(outerQueryUrl.searchParams.get('state')).toBe('login-state');
  expect(outerQueryUrl.searchParams.get('callback')).toBe('https://app.example.com/callback');
  expect(convertedUrls.externalUrl).toBe('https://external.example.com/oauth/authorize?client_id=1003');
});

test('uses the existing token for silent authorization and appends code and state to a hash callback route', async ({ page }) => {
  let requestCount = 0;
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'silent-sso-token');
  }, ssoTokenStorageKey);
  await mockApplicationCallback(page);
  await page.route(authorizeCodeRequestPath, async route => {
    requestCount += 1;
    const requestUrl = new URL(route.request().url());
    expect(route.request().headers().authorization).toBe('Bearer silent-sso-token');
    expect(requestUrl.searchParams.get('appKey')).toBe('1001');
    expect(requestUrl.searchParams.get('state')).toBe('csrf-state');
    expect(requestUrl.searchParams.get('silent')).toBe('true');
    expect(requestUrl.searchParams.get('callback')).toBe('https://app.example.com/#/callback?source=sso');
    expect(requestUrl.searchParams.get('checkExpire')).toBe('true');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        createAuthorizeCodeResponse('https://app.example.com/#/callback?source=sso', 'one-time-code', 'csrf-state', false)
      )
    });
  });

  await page.goto(
    '/sso/oauth/authorize?appKey=1001&state=csrf-state&silent=true&callback=https%3A%2F%2Fapp.example.com%2F%23%2Fcallback%3Fsource%3Dsso'
  );

  await expect.poll(() => requestCount).toBe(1);
  await expect(page).toHaveURL('https://app.example.com/#/callback?source=sso&code=one-time-code&state=csrf-state');
});

test('clears an expired silent token and displays the account login form', async ({ page }) => {
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'expired-sso-token');
  }, ssoTokenStorageKey);
  await page.route(authorizeCodeRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(createAuthorizeCodeResponse('', '', null, true))
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBeNull();
});

test('does not silently authorize an existing token when silent is false', async ({ page }) => {
  let requestCount = 0;
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'existing-sso-token');
  }, ssoTokenStorageKey);
  await page.route(authorizeCodeRequestPath, async route => {
    requestCount += 1;
    await route.abort();
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=false');

  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect(page.locator('.dingtalk-entry')).toHaveCount(0);
  await expect.poll(() => requestCount).toBe(0);
});

test('exchanges the token returned by pre-login and redirects to the confirmed callback', async ({ page }) => {
  let authorizeRequestCount = 0;
  await mockApplicationCallback(page);
  await page.route(preLoginRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: '操作成功.',
        data: {
          needSmsCode: false,
          phoneNumber: null,
          tip: null,
          token: 'new-sso-token'
        }
      })
    });
  });
  await page.route(authorizeCodeRequestPath, async route => {
    authorizeRequestCount += 1;
    const requestUrl = new URL(route.request().url());
    expect(route.request().headers().authorization).toBe('Bearer new-sso-token');
    expect(requestUrl.searchParams.get('appKey')).toBe('1001');
    expect(requestUrl.searchParams.get('state')).toBe('login-state');
    expect(requestUrl.searchParams.get('silent')).toBe('false');
    expect(requestUrl.searchParams.get('checkExpire')).toBe('false');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(createAuthorizeCodeResponse('https://app.example.com/callback?source=sso', 'login-code', 'login-state', null))
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&state=login-state&silent=false');
  await page.locator('#domain-login-username').fill('test-user');
  await page.locator('#domain-login-password').fill('test-password');
  await completePuzzleVerification(page);

  await expect.poll(() => authorizeRequestCount).toBe(1);
  await expect(page).toHaveURL('https://app.example.com/callback?source=sso&code=login-code&state=login-state');
});

test('shows the backend message when authorization code exchange fails', async ({ page }) => {
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'invalid-app-token');
  }, ssoTokenStorageKey);
  await page.route(authorizeCodeRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 500, msg: '应用不存在或已停用', data: null })
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.getByText('应用不存在或已停用')).toBeVisible();
  await expect(page).toHaveURL(/\/sso\/oauth\/authorize\?appKey=1001&silent=true/);
});

test('clears the local session and prompts for login when authorization code exchange returns 401', async ({ page }) => {
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'expired-after-login-token');
  }, ssoTokenStorageKey);
  await page.route(authorizeCodeRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 401, msg: '未登录或 SSO 会话已过期', data: null })
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.getByText('无效的会话，或者会话已过期，请重新登录。')).toBeVisible();
  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBeNull();
});
