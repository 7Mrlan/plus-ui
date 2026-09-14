import { expect, test } from 'playwright/test';
import type { Page } from 'playwright/test';

const preLoginRequestPath = '**/dev-api/preLogin';
const captchaGenPath = '**/dev-api/captchaBehavior/gen**';
const captchaCheckPath = '**/dev-api/captchaBehavior/check';

/** 1x1 透明 PNG；SDK 仅把它作为 img src 渲染，不参与拖动坐标计算。 */
const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/**
 * 拦截滑块验证码生成/校验接口：生成返回固定素材，校验固定成功并签发一次性 token，
 * 避免将随机缺口位置作为测试前置条件（位置判定由真实后端负责，不在本用例范围）。
 */
const mockBehaviorCaptcha = async (page: Page): Promise<void> => {
  await page.route(captchaGenPath, async route => {
    await route.fulfill({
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
      contentType: 'application/json',
      body: JSON.stringify({ code: 200, msg: 'OK', data: { token: 'e2e-token' } })
    });
  });
};

/** 按分段轨迹真实拖动 TAC 滑块手柄，SDK 采集轨迹后上报 /check，由 mock 判定通过。 */
const completeSliderVerification = async (page: Page): Promise<void> => {
  const handle = page.locator('#tianai-captcha-slider-move-btn');
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  if (!box) {
    throw new Error('Unable to measure the slider handle.');
  }
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  const targetX = startX + 200;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  for (let step = 1; step <= 10; step += 1) {
    const progress = step / 10;
    // 带少量纵向抖动的分段移动，模拟真人拖动轨迹
    await page.mouse.move(startX + 200 * progress, startY + (step % 3) - 1, { steps: 2 });
  }
  await page.mouse.up();
};

test('resets the slider verification after a pre-login network failure', async ({ page }) => {
  let preLoginRequestCount = 0;
  await page.route(preLoginRequestPath, async route => {
    preLoginRequestCount += 1;
    await route.abort('connectionfailed');
  });
  await mockBehaviorCaptcha(page);

  await page.goto('/login');
  await page.locator('#domain-login-username').fill('test-user');
  await page.locator('#domain-login-password').fill('test-password');
  await completeSliderVerification(page);

  await expect.poll(() => preLoginRequestCount).toBe(1);
  await expect(page.locator('.puzzle-verification')).not.toHaveClass(/is-verified/);

  await page.locator('#domain-login-password').press('Enter');
  await expect.poll(() => preLoginRequestCount, { timeout: 1_000 }).toBe(1);
});
