import { expect, test } from 'playwright/test';
import type { Page, Route } from 'playwright/test';
import type { UserInfo } from '@/api/system/user/types';
import type { ApiResult } from '@/utils/api-types';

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
const userInfoRequestPath = '**/dev-api/getInfo';
const captchaGenPath = '**/dev-api/captchaBehavior/gen**';
const captchaCheckPath = '**/dev-api/captchaBehavior/check';
const ssoTokenStorageKey = 'Admin-Token';

/** 1x1 透明 PNG；SDK 仅把它作为 img src 渲染，不参与拖动坐标计算。 */
const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/**
 * 拦截滑块验证码生成/校验接口：生成返回固定素材，校验固定成功并签发一次性 token，
 * 避免将随机缺口位置作为授权页测试前置条件。
 */
async function mockBehaviorCaptcha(page: Page): Promise<void> {
  await page.route(captchaGenPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: 'OK',
        data: {
          id: 'SLIDER_e2e',
          type: 'SLIDER',
          backgroundImage: tinyPng,
          templateImage: tinyPng,
          backgroundImageTag: 'e2e',
          templateImageTag: 'e2e',
          backgroundImageWidth: 600,
          backgroundImageHeight: 360,
          templateImageWidth: 110,
          templateImageHeight: 360,
          data: null
        }
      })
    });
  });
  await page.route(captchaCheckPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, msg: 'OK', data: { token: 'e2e-token' } })
    });
  });
}

/** 按分段轨迹真实拖动 TAC 滑块手柄完成验证，位置判定由 mock 的 /check 直接放行。 */
async function completeSliderVerification(page: Page): Promise<void> {
  const handle = page.locator('#tianai-captcha-slider-move-btn');
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  if (!box) {
    throw new Error('Unable to measure the slider handle.');
  }
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  for (let step = 1; step <= 10; step += 1) {
    const progress = step / 10;
    await page.mouse.move(startX + 200 * progress, startY + (step % 3) - 1, { steps: 2 });
  }
  await page.mouse.up();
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

/** 构造当前登录用户确认页所需的标准用户资料响应。 */
function createCurrentUserInfoResponse(): ApiResult<UserInfo> {
  return {
    code: 200,
    msg: '操作成功.',
    data: {
      user: {
        userId: 1,
        deptId: 1,
        userName: 'test-user',
        nickName: '测试用户',
        userType: 0,
        email: 'test-user@example.com',
        phonenumber: null,
        sex: null,
        avatar: null,
        status: '0',
        delFlag: '0',
        loginIp: null,
        loginDate: null,
        remark: null,
        dept: null
      },
      roles: ['ROLE_DEFAULT'],
      permissions: []
    }
  };
}

test('converts legacy application authorization URLs to the frontend authorization route', async ({ page }) => {
  await page.goto('/login');

  const convertedUrls = await page.evaluate(async () => {
    const { resolveFrontendSsoAuthorizeUrl } = await import('/src/utils/ssoAuthorizeRoute.ts');
    return {
      nestedQuery: resolveFrontendSsoAuthorizeUrl(
        '/login?redirect=%2Fapi%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1001%26silent%3Dtrue%26state%3Dcsrf-state%26callback%3Dhttps%253A%252F%252Fapp.example.com%252Fcallback%253Fsource%253Dsso',
        window.location.origin
      ),
      outerQuery: resolveFrontendSsoAuthorizeUrl(
        '/login?redirect=/api/sso/oauth/authorize/login?appKey=1002&silent=false&state=login-state&callback=https%3A%2F%2Fapp.example.com%2Fcallback',
        window.location.origin
      ),
      externalUrl: resolveFrontendSsoAuthorizeUrl(
        'https://external.example.com/oauth/authorize?client_id=1003',
        window.location.origin
      ),
      externalLegacyLogin: resolveFrontendSsoAuthorizeUrl(
        'https://external.example.com/login?redirect=%2Fapi%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1004',
        window.location.origin
      ),
      unsupportedLegacyPath: resolveFrontendSsoAuthorizeUrl(
        '/login?redirect=%2Fcustom%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1005',
        window.location.origin
      )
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
  expect(convertedUrls.externalLegacyLogin).toBe(
    'https://external.example.com/login?redirect=%2Fapi%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1004'
  );
  expect(convertedUrls.unsupportedLegacyPath).toBe(
    '/login?redirect=%2Fcustom%2Fsso%2Foauth%2Fauthorize%2Flogin%3FappKey%3D1005'
  );

  const sameOriginLegacyUrl = new URL('/api/sso/oauth/authorize/login', page.url());
  sameOriginLegacyUrl.searchParams.set('appKey', '1002');
  sameOriginLegacyUrl.searchParams.set('silent', 'true');
  sameOriginLegacyUrl.searchParams.set('state', 'e71afb971c2547f7a0f4d59053db9c85');
  await page.goto(`/login?silent=true&redirect=${encodeURIComponent(sameOriginLegacyUrl.toString())}`);
  await expect(page).toHaveURL(
    /\/sso\/oauth\/authorize\?appKey=1002&silent=true&state=e71afb971c2547f7a0f4d59053db9c85/
  );
});

test('automatically authorizes an existing token when silent is not true and appends code and state to a hash callback route', async ({
  page
}) => {
  let requestCount = 0;
  let resolveAuthorizeRequest: (() => void) | undefined;
  let fulfillAuthorizeCode: (() => Promise<void>) | undefined;
  const authorizeRequestReceived = new Promise<void>(resolve => {
    resolveAuthorizeRequest = resolve;
  });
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
    expect(requestUrl.searchParams.get('silent')).toBe('false');
    expect(requestUrl.searchParams.get('callback')).toBe('https://app.example.com/#/callback?source=sso');
    expect(requestUrl.searchParams.get('checkExpire')).toBe('true');
    resolveAuthorizeRequest?.();
    await new Promise<void>(resolve => {
      fulfillAuthorizeCode = async () => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            createAuthorizeCodeResponse('https://app.example.com/#/callback?source=sso', 'one-time-code', 'csrf-state', false)
          )
        });
        resolve();
      };
    });
  });

  await page.goto(
    '/sso/oauth/authorize?appKey=1001&state=csrf-state&callback=https%3A%2F%2Fapp.example.com%2F%23%2Fcallback%3Fsource%3Dsso'
  );

  await expect.poll(() => requestCount).toBe(1);
  await authorizeRequestReceived;
  await expect(page.locator('.sso-oauth-authorize-pending')).toBeVisible();
  await expect(page.locator('#domain-login-username')).toHaveCount(0);
  if (!fulfillAuthorizeCode) {
    throw new Error('The silent authorization request was not ready to fulfill.');
  }
  await fulfillAuthorizeCode();
  await expect(page).toHaveURL('https://app.example.com/#/callback?source=sso&code=one-time-code&state=csrf-state');
});

test('clears an expired silent confirmation session and displays the account login form', async ({ page }) => {
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'expired-sso-token');
  }, ssoTokenStorageKey);
  await page.route(userInfoRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 401, msg: '未登录或 SSO 会话已过期', data: null })
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBeNull();
});

test('keeps a valid session when silent confirmation cannot load the user profile', async ({ page }) => {
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'profile-load-failure-token');
  }, ssoTokenStorageKey);
  await page.route(userInfoRequestPath, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 500, msg: '用户资料暂时无法加载', data: null })
    });
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.getByText('授权失败')).toBeVisible();
  await expect(page.locator('.sso-oauth-authorize-error').getByText('用户资料暂时无法加载')).toBeVisible();
  await expect(page.locator('#domain-login-username')).toHaveCount(0);
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBe(
    'profile-load-failure-token'
  );
});

test('shows the account login form when a silent authorization request has no local session', async ({ page }) => {
  let requestCount = 0;
  await page.route(authorizeCodeRequestPath, async route => {
    requestCount += 1;
    await route.abort();
  });

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');

  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect(page.locator('.sso-oauth-authorize-pending')).toHaveCount(0);
  await expect.poll(() => requestCount).toBe(0);
});

test('shows the current user and waits for confirmation when silent is true', async ({ page }) => {
  let requestCount = 0;
  let resolveAuthorizeRequest: (() => void) | undefined;
  let fulfillAuthorizeCode: (() => Promise<void>) | undefined;
  const authorizeRequestReceived = new Promise<void>(resolve => {
    resolveAuthorizeRequest = resolve;
  });
  const callbackUrl = 'https://app.example.com/#/callback?source=sso&subject=alpha+beta%20value';
  const legacyAuthorizeRedirect = `/api/sso/oauth/authorize/login?${new URLSearchParams({
    appKey: '1001',
    silent: 'true',
    state: 'csrf-state',
    callback: callbackUrl
  }).toString()}`;
  await page.addInitScript(storageKey => {
    localStorage.setItem(storageKey, 'existing-sso-token');
  }, ssoTokenStorageKey);
  await mockApplicationCallback(page);
  await page.route(userInfoRequestPath, async route => {
    expect(route.request().headers().authorization).toBe('Bearer existing-sso-token');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(createCurrentUserInfoResponse())
    });
  });
  await page.route(authorizeCodeRequestPath, async route => {
    requestCount += 1;
    const requestUrl = new URL(route.request().url());
    expect(route.request().headers().authorization).toBe('Bearer existing-sso-token');
    expect(requestUrl.searchParams.get('silent')).toBe('true');
    expect(requestUrl.searchParams.get('state')).toBe('csrf-state');
    expect(requestUrl.searchParams.get('callback')).toBe(callbackUrl);
    expect(requestUrl.searchParams.get('checkExpire')).toBe('true');
    resolveAuthorizeRequest?.();
    await new Promise<void>(resolve => {
      fulfillAuthorizeCode = async () => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(createAuthorizeCodeResponse(callbackUrl, 'confirmed-code', 'csrf-state', false))
        });
        resolve();
      };
    });
  });

  await page.goto(`/login?redirect=${encodeURIComponent(legacyAuthorizeRedirect)}`);

  await expect(page.locator('.authorization-account')).toBeVisible();
  await expect(page.locator('.authorization-account strong')).toHaveText('测试用户');
  await expect(page.locator('#domain-login-username')).toHaveCount(0);
  await expect.poll(() => new URL(page.url()).searchParams.get('callback')).toBe(callbackUrl);
  await expect.poll(() => requestCount).toBe(0);
  await page.locator('.authorization-account').click();
  await authorizeRequestReceived;
  await expect.poll(() => requestCount).toBe(1);
  await expect(page.locator('.authorization-switch')).toBeDisabled();
  if (!fulfillAuthorizeCode) {
    throw new Error('The confirmation authorization request was not ready to fulfill.');
  }
  await fulfillAuthorizeCode();
  await expect(page).toHaveURL(`${callbackUrl}&code=confirmed-code&state=csrf-state`);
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

  await mockBehaviorCaptcha(page);
  await page.goto('/sso/oauth/authorize?appKey=1001&state=login-state&silent=false');
  await page.locator('#domain-login-username').fill('test-user');
  await page.locator('#domain-login-password').fill('test-password');
  await completeSliderVerification(page);

  await expect.poll(() => authorizeRequestCount).toBe(1);
  await expect(page).toHaveURL('https://app.example.com/callback?source=sso&code=login-code&state=login-state');
});

test('requires confirmation after account login when silent is true', async ({ page }) => {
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
          token: 'new-confirmation-token'
        }
      })
    });
  });
  await page.route(userInfoRequestPath, async route => {
    expect(route.request().headers().authorization).toBe('Bearer new-confirmation-token');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(createCurrentUserInfoResponse())
    });
  });
  await page.route(authorizeCodeRequestPath, async route => {
    authorizeRequestCount += 1;
    const requestUrl = new URL(route.request().url());
    expect(route.request().headers().authorization).toBe('Bearer new-confirmation-token');
    expect(requestUrl.searchParams.get('silent')).toBe('true');
    expect(requestUrl.searchParams.get('checkExpire')).toBe('true');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(createAuthorizeCodeResponse('https://app.example.com/callback', 'confirmed-login-code', '', false))
    });
  });

  await mockBehaviorCaptcha(page);
  await page.goto('/sso/oauth/authorize?appKey=1001&silent=true');
  await page.locator('#domain-login-username').fill('test-user');
  await page.locator('#domain-login-password').fill('test-password');
  await completeSliderVerification(page);

  await expect(page.locator('.authorization-account')).toBeVisible();
  await expect.poll(() => authorizeRequestCount).toBe(0);
  await page.locator('.authorization-account').click();
  await expect.poll(() => authorizeRequestCount).toBe(1);
  await expect(page).toHaveURL('https://app.example.com/callback?code=confirmed-login-code');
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

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=false');

  await expect(page.getByText('授权失败')).toBeVisible();
  await expect(page.locator('.sso-oauth-authorize-error').getByText('应用不存在或已停用')).toBeVisible();
  await expect(page.locator('#domain-login-username')).toHaveCount(0);
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBe(
    'invalid-app-token'
  );
  await expect(page).toHaveURL(/\/sso\/oauth\/authorize\?appKey=1001&silent=false/);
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

  await page.goto('/sso/oauth/authorize?appKey=1001&silent=false');

  await expect(page.getByText('无效的会话，或者会话已过期，请重新登录。')).toBeVisible();
  await expect(page.locator('#domain-login-username')).toBeVisible();
  await expect.poll(() => page.evaluate(storageKey => localStorage.getItem(storageKey), ssoTokenStorageKey)).toBeNull();
});
