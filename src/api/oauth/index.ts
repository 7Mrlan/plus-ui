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

const stringifyPayload = (payload: unknown): string => {
  try {
    return JSON.stringify(payload ?? null);
  } catch {
    return '[unserializable payload]';
  }
};

const normalizeDingTalkQrConfig = (payload: DingTalkQrConfig): DingTalkQrConfig => {
  const clientId = payload.clientId?.trim();
  const redirectUri = payload.redirectUri?.trim();
  if (!clientId || !redirectUri) {
    throw new Error(`钉钉扫码配置接口响应缺少 clientId 或 redirectUri: response=${stringifyPayload(payload)}`);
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
    source: 'DINGTALK_OAUTH2'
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

const isBindingNotFound = (response: OAuthRetResult<DingTalkBindingInfo>): boolean => {
  return response.ret !== 0 && Boolean(response.msg?.includes('未找到绑定信息'));
};

const resolveRetResponseToken = <T extends OAuthTokenPayload>(response: OAuthRetResult<T> & OAuthTokenPayload): string | undefined => {
  return resolvePayloadSystemToken(response) || resolvePayloadSystemToken(response.data);
};

const assertBindingQuerySuccess = (
  response: OAuthRetResult<DingTalkBindingInfo> & OAuthTokenPayload,
  dingtalkUserId: string
): DingTalkBindingStatus => {
  if (isBindingNotFound(response)) {
    return {
      bound: false
    };
  }
  if (response.ret !== 0) {
    throw new Error(
      `查询钉钉绑定信息失败: dingtalkUserId=${dingtalkUserId}, ret=${response.ret}, msg=${response.msg ?? '无错误消息'}, response=${stringifyPayload(response)}`
    );
  }
  if (!response.data) {
    throw new Error(`查询钉钉绑定信息失败: 响应 data 为空, dingtalkUserId=${dingtalkUserId}, response=${stringifyPayload(response)}`);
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
    dingTalkQrConfigPromise = oauthRequest<DingTalkQrConfig>({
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
  return assertBindingQuerySuccess(response, normalizedUserId);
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
