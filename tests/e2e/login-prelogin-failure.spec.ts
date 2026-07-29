import { expect, test } from 'playwright/test';
import type { Page } from 'playwright/test';

interface VueComponentInstance {
  emit: (eventName: string) => void;
}

interface VueComponentElement extends HTMLElement {
  __vueParentComponent?: VueComponentInstance;
}

const preLoginRequestPath = '**/dev-api/preLogin';

/** 通过组件公开的 success 事件完成拼图，避免将第三方拼图随机坐标作为测试前置条件。 */
const completePuzzleVerification = async (page: Page): Promise<void> => {
  const puzzle = page.locator('.login-puzzle-vcode');
  await expect(puzzle).toBeVisible();
  await puzzle.evaluate(element => {
    const component = (element as VueComponentElement).__vueParentComponent;
    if (!component) {
      throw new Error('Unable to access the puzzle verification component.');
    }
    component.emit('success');
  });
};

test('resets the puzzle after a pre-login network failure', async ({ page }) => {
  let preLoginRequestCount = 0;
  await page.route(preLoginRequestPath, async route => {
    preLoginRequestCount += 1;
    await route.abort('connectionfailed');
  });

  await page.goto('/login');
  await page.locator('#domain-login-username').fill('test-user');
  await page.locator('#domain-login-password').fill('test-password');
  await completePuzzleVerification(page);

  await expect.poll(() => preLoginRequestCount).toBe(1);
  await expect(page.locator('.puzzle-verification')).not.toHaveClass(/is-verified/);

  await page.locator('#domain-login-password').press('Enter');
  await expect.poll(() => preLoginRequestCount, { timeout: 1_000 }).toBe(1);
});
