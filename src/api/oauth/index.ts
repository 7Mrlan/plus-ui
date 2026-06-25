import { oauthRequest } from '@/utils/oauth-request';
import type {
  DingTalkAuthCodeRequest,
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingInfo,
  DingTalkBindingStatus,
  DingTalkIdentity,
  DingTalkLoginOutcome,
  DingTalkOriginalUserInfo,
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
  dingTalkBind: '/oauth2/dingtalk/bind'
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

const resolveText = (value: string | null | undefined): string | undefined => {
  const trimmedValue = value?.trim();
  return trimmedValue || undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readStringField = (payload: Record<string, unknown>, field: string): string | undefined => {
  const value = payload[field];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new Error(`钉钉扫码响应 originalUserStr.${field} 应为字符串或 null`);
  }
  return resolveText(value);
};

/**
 * 解析后端透传的钉钉原始用户 JSON，补齐 openId/unionId 等扫码身份字段。
 */
const parseOriginalUserStr = (originalUserStr: string | null | undefined): DingTalkOriginalUserInfo | undefined => {
  const normalizedOriginalUserStr = resolveText(originalUserStr);
  if (!normalizedOriginalUserStr) {
    return undefined;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(normalizedOriginalUserStr) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `钉钉扫码响应 originalUserStr 不是有效 JSON: ${reason}; originalUserStr=${normalizedOriginalUserStr}`,
      { cause: error }
    );
  }
  if (!isRecord(payload)) {
    throw new Error(`钉钉扫码响应 originalUserStr 结构不正确: ${normalizedOriginalUserStr}`);
  }
  return {
    nick: readStringField(payload, 'nick'),
    openId: readStringField(payload, 'openId'),
    openid: readStringField(payload, 'openid'),
    unionId: readStringField(payload, 'unionId'),
    unionid: readStringField(payload, 'unionid'),
    avatar: readStringField(payload, 'avatar')
  };
};

const readOriginalUserInfo = (user: DingTalkOAuthUser): DingTalkOriginalUserInfo | undefined => {
  if (user.originalUser) {
    return user.originalUser.userInfo || user.originalUser;
  }
  return parseOriginalUserStr(user.originalUserStr);
};

const resolveOriginalUnionId = (originalUser: DingTalkOriginalUserInfo | undefined): string | undefined => {
  return resolveText(originalUser?.unionId) || resolveText(originalUser?.unionid);
};

const resolveOriginalOpenId = (originalUser: DingTalkOriginalUserInfo | undefined): string | undefined => {
  return resolveText(originalUser?.openId) || resolveText(originalUser?.openid);
};

const resolvePayloadSystemToken = (payload: OAuthTokenPayload | null | undefined): string | undefined => {
  if (!payload) {
    return undefined;
  }
  if (typeof payload.token === 'string') {
    return resolveText(payload.token);
  }
  return (
    resolveText(payload.systemToken) ||
    resolveText(payload.loginToken) ||
    resolveText(payload.adminToken) ||
    resolveText(payload.ruoyiToken) ||
    resolveText(payload.accessToken)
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
  const originalUser = readOriginalUserInfo(user);
  const originalUnionId = resolveOriginalUnionId(originalUser);
  const originalOpenId = resolveOriginalOpenId(originalUser);
  const dingTalkUserId = resolveText(user.uuid) || resolveText(token?.unionId) || originalUnionId;
  const dingTalkUsername = resolveText(user.nickname) || resolveText(user.username) || resolveText(originalUser?.nick);
  if (!dingTalkUserId) {
    throw new Error('钉钉扫码响应缺少 dingTalkUserId: uuid/unionId 均为空');
  }
  if (!dingTalkUsername) {
    throw new Error('钉钉扫码响应缺少 dingTalkUsername');
  }
  return {
    dingTalkUserId,
    dingTalkUsername,
    openId: resolveText(token?.openId) || originalOpenId,
    accessCode: resolveText(token?.accessCode),
    unionId: resolveText(token?.unionId) || originalUnionId,
    avatar: resolveText(user.avatar) || resolveText(originalUser?.avatar),
    email: resolveText(user.email),
    department: resolveText(user.department),
    title: resolveText(user.title),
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

const resolveRetResponseToken = <T extends OAuthTokenPayload>(
  response: OAuthRetResult<T> & OAuthTokenPayload
): string | undefined => {
  return resolvePayloadSystemToken(response) || resolvePayloadSystemToken(response.data);
};

const assertBindingQuerySuccess = (
  response: OAuthRetResult<DingTalkBindingInfo> & OAuthTokenPayload
): DingTalkBindingStatus => {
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
