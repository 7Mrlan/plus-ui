import { oauthRequest } from '@/utils/oauth-request';
import type {
  DingTalkAuthCodeRequest,
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingInfo,
  DingTalkBindingStatus,
  DingTalkIdentity,
  DingTalkLoginOutcome,
  DingTalkOAuthToken,
  DingTalkOAuthUser,
  DingTalkQrConfig,
  DingTalkQrConfigResponse,
  OAuthMessagePayload,
  OAuthTokenPayload,
  OAuthCodeResult,
  OAuthRetResult
} from './types';

const oauthEndpoints = {
  dingTalkQrConfig: '/oauth2/clientId',
  dingTalkQrLogin: '/oauth2/dingtalk/oauth2/login',
  dingTalkBinding: '/oauth2/dingtalk/binding',
  dingTalkBind: '/oauth2/dingtalk/bind',
};

const dingTalkOAuth2AuthSource = 'DINGTALK_OAUTH2';

/**
 * 用户可见错误仅展示后端 message/msg；无后端文案时使用当前业务动作的简短失败提示。
 */
const createOAuthResponseError = (payload: OAuthMessagePayload, fallbackMessage: string): Error => {
  return new Error(payload.message?.trim() || payload.msg?.trim() || fallbackMessage);
};

const normalizeDingTalkQrConfig = (payload: DingTalkQrConfigResponse): DingTalkQrConfig => {
  const clientId = payload.clientId?.trim();
  const redirectUri = payload.redirectUri?.trim();
  if (!clientId || !redirectUri) {
    throw createOAuthResponseError(payload, '钉钉扫码配置接口响应缺少必要配置');
  }
  return {
    clientId,
    redirectUri
  };
};

let dingTalkQrConfigPromise: Promise<DingTalkQrConfig> | undefined;

const readTokenObject = (user: DingTalkOAuthUser): DingTalkOAuthToken | undefined => {
  if (typeof user.token === 'object' && user.token !== null) {
    return user.token;
  }
  return undefined;
};

const resolveTokenText = (token: string | null | undefined): string | undefined => {
  const trimmedToken = token?.trim();
  return trimmedToken || undefined;
};

const resolvePayloadSystemToken = (payload: OAuthTokenPayload | null | undefined): string | undefined => {
  if (!payload) {
    return undefined;
  }
  if (typeof payload.token === 'string') {
    return resolveTokenText(payload.token);
  }
  return (
    resolveTokenText(payload.systemToken) ||
    resolveTokenText(payload.loginToken) ||
    resolveTokenText(payload.adminToken) ||
    resolveTokenText(payload.ruoyiToken) ||
    resolveTokenText(payload.accessToken)
  );
};

const resolveSystemToken = (user: DingTalkOAuthUser): string | undefined => {
  return resolvePayloadSystemToken(user);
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
    throw new Error('钉钉扫码响应缺少 dingTalkUsername');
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
    source: 'DINGTALK_OAUTH2'
  };
};

/**
 * 校验 code 体系响应，并转换为登录页只关心的扫码结果。
 */
const normalizeDingTalkLoginOutcome = (response: OAuthCodeResult<DingTalkOAuthUser>): DingTalkLoginOutcome => {
  if (response.code !== 2000) {
    throw createOAuthResponseError(response, '钉钉扫码登录失败');
  }
  if (!response.data) {
    throw new Error('钉钉扫码登录失败: 响应 data 为空');
  }
  const identity = normalizeDingTalkIdentity(response.data);
  const systemToken = resolveSystemToken(response.data);
  return {
    identity,
    systemToken
  };
};

const assertRetSuccess = <T>(response: OAuthRetResult<T>, action: string): T => {
  if (response.ret !== 0) {
    throw createOAuthResponseError(response, `${action}失败`);
  }
  if (!response.data) {
    throw new Error(`${action}失败: 响应 data 为空`);
  }
  return response.data;
};

const isBindingNotFound = (response: OAuthRetResult<DingTalkBindingInfo>): boolean => {
  return response.ret !== 0 && Boolean((response.message || response.msg)?.includes('未找到绑定信息'));
};

const resolveRetResponseToken = <T extends OAuthTokenPayload>(response: OAuthRetResult<T> & OAuthTokenPayload): string | undefined => {
  return resolvePayloadSystemToken(response) || resolvePayloadSystemToken(response.data);
};

const assertBindingQuerySuccess = (response: OAuthRetResult<DingTalkBindingInfo> & OAuthTokenPayload): DingTalkBindingStatus => {
  if (isBindingNotFound(response)) {
    return {
      bound: false
    };
  }
  if (response.ret !== 0) {
    throw createOAuthResponseError(response, '查询钉钉绑定信息失败');
  }
  if (!response.data) {
    throw new Error('查询钉钉绑定信息失败: 响应 data 为空');
  }
  return {
    bound: true,
    binding: response.data,
    systemToken: resolveRetResponseToken(response)
  };
};

/**
 * 获取钉钉内嵌二维码需要的 ClientId 与回调地址。
 */
export async function getDingTalkQrConfig(): Promise<DingTalkQrConfig> {
  if (!dingTalkQrConfigPromise) {
    dingTalkQrConfigPromise = oauthRequest<DingTalkQrConfigResponse>({
      url: oauthEndpoints.dingTalkQrConfig,
      method: 'get',
      params: {
        authSource: dingTalkOAuth2AuthSource
      }
    })
      .then(normalizeDingTalkQrConfig)
      .catch((error: unknown) => {
        dingTalkQrConfigPromise = undefined;
        throw error;
      });
  }
  return dingTalkQrConfigPromise;
}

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
 * 查询钉钉用户是否已绑定域账号；未绑定是正常业务分支，其他 ret 失败直接抛错。
 */
export async function getDingTalkBinding(dingtalkUserId: string): Promise<DingTalkBindingStatus> {
  const normalizedUserId = dingtalkUserId.trim();
  if (!normalizedUserId) {
    throw new Error('查询钉钉绑定信息失败: dingtalkUserId 为空');
  }
  const response = await oauthRequest<OAuthRetResult<DingTalkBindingInfo> & OAuthTokenPayload>({
    url: oauthEndpoints.dingTalkBinding,
    method: 'get',
    params: {
      dingtalkUserId: normalizedUserId
    }
  });
  return assertBindingQuerySuccess(response);
}

/**
 * 绑定钉钉身份与域账号；仅使用绑定接口返回的登录态，不再调用后端测试用 AD 登录接口。
 */
export async function bindDingTalkAccount(data: DingTalkBindRequest): Promise<DingTalkBindOutcome> {
  const response = await oauthRequest<OAuthRetResult<DingTalkBindingInfo> & OAuthTokenPayload>({
    url: oauthEndpoints.dingTalkBind,
    method: 'post',
    data
  });
  return {
    binding: assertRetSuccess(response, '钉钉绑定域账号'),
    systemToken: resolveRetResponseToken(response)
  };
}
