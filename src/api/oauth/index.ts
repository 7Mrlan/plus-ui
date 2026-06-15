import { oauthRequest } from '@/utils/oauth-request';
import type {
  DingTalkAuthCodeRequest,
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingInfo,
  DingTalkIdentity,
  DingTalkLoginOutcome,
  DingTalkOAuthToken,
  DingTalkOAuthUser,
  OAuthCodeResult,
  OAuthRetResult
} from './types';

const oauthEndpoints = {
  dingTalkQrLogin: '/OAuth2/DingTalkOAuth2Login',
  dingTalkBind: '/OAuth2/BindDingTalkAD'
};

const readTokenObject = (user: DingTalkOAuthUser): DingTalkOAuthToken | undefined => {
  if (typeof user.token === 'object' && user.token !== null) {
    return user.token;
  }
  return undefined;
};

const resolveSystemToken = (user: DingTalkOAuthUser): string | undefined => {
  if (typeof user.token === 'string') {
    return user.token || undefined;
  }
  return readTokenObject(user)?.accessToken || undefined;
};

/**
 * 从扫码响应中提取稳定的钉钉身份，缺少关键字段时立即抛出可诊断错误。
 */
const normalizeDingTalkIdentity = (user: DingTalkOAuthUser): DingTalkIdentity => {
  const token = readTokenObject(user);
  const dingTalkUserId = user.uuid || token?.unionId || user.originalUser?.userInfo?.unionid;
  const dingTalkUsername = user.nickname || user.username || user.originalUser?.userInfo?.nick;
  if (!dingTalkUserId) {
    throw new Error('钉钉扫码响应缺少 dingTalkUserId: uuid/unionId 均为空');
  }
  if (!dingTalkUsername) {
    throw new Error(`钉钉扫码响应缺少 dingTalkUsername: dingTalkUserId=${dingTalkUserId}`);
  }
  return {
    dingTalkUserId,
    dingTalkUsername,
    openId: token?.openId || user.originalUser?.userInfo?.openid || undefined,
    accessCode: token?.accessCode || undefined,
    unionId: token?.unionId || user.originalUser?.userInfo?.unionid || undefined,
    avatar: user.avatar || user.originalUser?.userInfo?.avatar || undefined,
    email: user.email,
    department: user.department,
    title: user.title,
    source: 'DINGTALK_SCAN'
  };
};

/**
 * 校验 code 体系响应，并转换为登录页只关心的扫码结果。
 */
const normalizeDingTalkLoginOutcome = (response: OAuthCodeResult<DingTalkOAuthUser>): DingTalkLoginOutcome => {
  if (response.code !== 2000) {
    throw new Error(`钉钉扫码登录失败: code=${response.code}, msg=${response.msg ?? '无错误消息'}`);
  }
  if (!response.data) {
    throw new Error('钉钉扫码登录失败: 响应 data 为空');
  }
  const identity = normalizeDingTalkIdentity(response.data);
  const systemToken = resolveSystemToken(response.data);
  return {
    identity,
    bindingRequired: !systemToken,
    systemToken
  };
};

const assertRetSuccess = <T>(response: OAuthRetResult<T>, action: string): T => {
  if (response.ret !== 0) {
    throw new Error(`${action}失败: ret=${response.ret}, msg=${response.msg ?? '无错误消息'}`);
  }
  if (!response.data) {
    throw new Error(`${action}失败: 响应 data 为空`);
  }
  return response.data;
};

/**
 * 使用钉钉 iframe 回调 authCode 换取钉钉身份或系统 token。
 */
export async function loginByDingTalkAuthCode(data: DingTalkAuthCodeRequest): Promise<DingTalkLoginOutcome> {
  const response = await oauthRequest<OAuthCodeResult<DingTalkOAuthUser>>({
    url: oauthEndpoints.dingTalkQrLogin,
    method: 'post',
    data
  });
  return normalizeDingTalkLoginOutcome(response);
}

/**
 * 绑定钉钉身份与域账号；后端未返回系统 token 时只返回绑定结果，不伪造登录。
 */
export async function bindDingTalkAccount(data: DingTalkBindRequest): Promise<DingTalkBindOutcome> {
  const response = await oauthRequest<OAuthRetResult<DingTalkBindingInfo>>({
    url: oauthEndpoints.dingTalkBind,
    method: 'post',
    data
  });
  return {
    binding: assertRetSuccess(response, '钉钉绑定域账号')
  };
}
