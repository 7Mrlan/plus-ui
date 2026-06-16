import type { DingTalkBindOutcome, DingTalkBindRequest, DingTalkIdentity, DingTalkLoginOutcome } from './types';

const delay = (milliseconds: number): Promise<void> => {
  return new Promise(resolve => {
    window.setTimeout(resolve, milliseconds);
  });
};

const fixtureIdentity: DingTalkIdentity = {
  dingTalkUserId: 'fixture-unionid-20260615',
  dingTalkUsername: '张小小',
  openId: 'fixture-openid-20260615',
  accessCode: 'fixture-access-code',
  unionId: 'fixture-unionid-20260615',
  avatar: '',
  email: 'zhangxiaoxiao@company.com',
  department: '研发中心',
  title: '高级开发工程师',
  source: 'DINGTALK_OAUTH2',
  lastLoginTime: '2026-06-15 10:00:00'
};

/**
 * 仅供前端开发联调按钮触发，模拟扫码后需要绑定域账号的业务状态。
 */
export async function simulateDingTalkQrLogin(): Promise<DingTalkLoginOutcome> {
  await delay(360);
  return {
    identity: fixtureIdentity,
    bindingRequired: true
  };
}

/**
 * 仅供前端开发联调按钮触发，模拟绑定成功但后端暂未返回系统 token 的状态。
 */
export async function simulateDingTalkBinding(request: DingTalkBindRequest): Promise<DingTalkBindOutcome> {
  await delay(360);
  return {
    binding: {
      adUsername: request.adUsername,
      displayName: fixtureIdentity.dingTalkUsername,
      department: fixtureIdentity.department,
      email: fixtureIdentity.email,
      title: fixtureIdentity.title
    }
  };
}
