import { oauthRequest } from '@/utils/oauth-request';
import { t } from '@/utils/i18n';
import type {
  DingTalkAuthCodeRequest,
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingInfo,
  DingTalkBindingQueryResponse,
  DingTalkBindingStatus,
  DingTalkIdentity,
  DingTalkLoginOutcome,
  DingTalkOriginalUserInfo,
  DingTalkOAuthToken,
  DingTalkOAuthUser,
  DingTalkQrConfig,
  DingTalkQrConfigResponse,
  OAuthTokenPayload
} from './types';

/** 钉钉 OAuth 端点映射，路径来自当前后端契约；业务代码不得在页面里拼接这些地址。 */
const oauthEndpoints = {
  dingTalkQrConfig: '/oauth2/clientId',
  dingTalkQrLogin: '/oauth2/dingtalk/oauth2/login',
  dingTalkBinding: '/oauth2/dingtalk/binding',
  dingTalkBind: '/oauth2/dingtalk/bind'
};

const dingTalkOAuth2AuthSource = 'DINGTALK_OAUTH2';

/** 规范化钉钉二维码配置响应；缺少 clientId 或 redirectUri 时直接报契约错误，避免登录页渲染不可用二维码。 */
const normalizeDingTalkQrConfig = (payload: DingTalkQrConfigResponse): DingTalkQrConfig => {
  const clientId = payload.clientId?.trim();
  const redirectUri = payload.redirectUri?.trim();
  // 二维码组件必须同时拥有 clientId 和 redirectUri，缺任一项都不能让登录页继续渲染半成品扫码入口。
  if (!clientId || !redirectUri) {
    throw new Error('钉钉扫码配置接口响应 data 缺少必要配置');
  }
  return {
    clientId,
    redirectUri
  };
};

/** 二维码配置请求缓存，避免登录页重复挂载时并发请求同一份 clientId/redirectUri。 */
let dingTalkQrConfigPromise: Promise<DingTalkQrConfig> | undefined;

/** 读取钉钉响应中的 token 对象；字符串或空值不是当前确认契约，交给后续字段解析兜底。 */
const readTokenObject = (user: DingTalkOAuthUser): DingTalkOAuthToken | undefined => {
  if (typeof user.token === 'object' && user.token !== null) {
    return user.token;
  }
  return undefined;
};

/** 把后端可能返回的空字符串归一化为 undefined，后续字段优先级判断只处理有效文本。 */
const resolveText = (value: string | null | undefined): string | undefined => {
  const trimmedValue = value?.trim();
  return trimmedValue || undefined;
};

/** 判断 JSON 解析结果是否是可读取字段的普通对象，避免把数组或 null 当成用户信息读取。 */
const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/** 从 originalUserStr 中读取字符串字段；非字符串值视为后端契约异常而不是静默忽略。 */
const readStringField = (payload: Record<string, unknown>, field: string): string | undefined => {
  const value = payload[field];
  if (value === undefined || value === null) {
    return undefined;
  }
  // originalUserStr 来自后端透传 JSON；字段类型不符说明契约变更，不能静默转字符串掩盖问题。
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
  // 钉钉历史字段存在大小写差异；这里只收敛已见过的 openId/unionId 形态，避免扩大兼容面。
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

/** 钉钉原始用户信息存在 unionId/unionid 两种历史大小写，前端只在该已知范围内归一化。 */
const resolveOriginalUnionId = (originalUser: DingTalkOriginalUserInfo | undefined): string | undefined => {
  return resolveText(originalUser?.unionId) || resolveText(originalUser?.unionid);
};

/** 钉钉原始用户信息存在 openId/openid 两种历史大小写，其他拼写不在当前契约内。 */
const resolveOriginalOpenId = (originalUser: DingTalkOriginalUserInfo | undefined): string | undefined => {
  return resolveText(originalUser?.openId) || resolveText(originalUser?.openid);
};

/** 从登录或绑定响应中读取系统登录 token；字段优先级来自当前后端实际响应，不新增未确认别名。 */
const resolvePayloadSystemToken = (payload: OAuthTokenPayload | null | undefined): string | undefined => {
  if (!payload) {
    return undefined;
  }
  return (
    resolveText(payload.systemToken) ||
    resolveText(payload.loginToken) ||
    resolveText(payload.adminToken) ||
    resolveText(payload.ruoyiToken) ||
    resolveText(payload.accessToken)
  );
};

/** 在扫码登录用户对象上复用系统 token 解析规则，保持登录和绑定后的会话判断一致。 */
const resolveSystemToken = (user: DingTalkOAuthUser): string | undefined => {
  return resolvePayloadSystemToken(user);
};

/**
 * 读取标准 ApiResult 的 data，成功响应缺少 data 时直接报告后端契约错误。
 */
const assertOAuthData = <T>(payload: T | null | undefined, action: string): T => {
  if (payload === null || payload === undefined) {
    throw new Error(`${action}失败: 响应 data 为空`);
  }
  return payload;
};

/** 将接口异常值收敛成短文本，绑定状态契约错误需要带上实际类型方便后端排查。 */
const describeContractValue = (value: unknown): string => {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  return typeof value;
};

/**
 * 读取绑定查询的 bound 字段；缺失或类型漂移时直接报告契约错误。
 */
const assertDingTalkBindingBound = (payload: DingTalkBindingQueryResponse): boolean => {
  if (typeof payload.bound !== 'boolean') {
    throw new Error(
      `查询钉钉绑定信息失败: GET ${oauthEndpoints.dingTalkBinding} 响应 data.bound 应为 boolean，实际为 ${describeContractValue(payload.bound)}`
    );
  }
  return payload.bound;
};

/**
 * 已绑定分支只暴露域账号资料和登录态字段，避免把 bound/code/redirectUrl 当成绑定资料继续传播。
 */
const buildDingTalkBindingInfo = (payload: DingTalkBindingQueryResponse): DingTalkBindingInfo => ({
  token: payload.token,
  systemToken: payload.systemToken,
  loginToken: payload.loginToken,
  adminToken: payload.adminToken,
  ruoyiToken: payload.ruoyiToken,
  accessToken: payload.accessToken,
  adUsername: payload.adUsername,
  displayName: payload.displayName,
  department: payload.department,
  email: payload.email,
  title: payload.title
});

/**
 * 将绑定查询响应转换为页面状态；bound=false 是进入域账号绑定页的正常路径。
 */
const normalizeDingTalkBindingStatus = (payload: DingTalkBindingQueryResponse): DingTalkBindingStatus => {
  if (!assertDingTalkBindingBound(payload)) {
    // 未绑定是后端明确状态，不能因为 data 存在就继续走已绑定登录分支。
    return {
      bound: false
    };
  }
  // 只有 bound=true 才允许提取系统 token；缺失 token 由页面中断自动登录。
  const binding = buildDingTalkBindingInfo(payload);
  return {
    bound: true,
    binding,
    systemToken: resolvePayloadSystemToken(binding)
  };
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
 * 将标准扫码登录 data 转换为登录页只关心的扫码结果。
 */
const normalizeDingTalkLoginOutcome = (user: DingTalkOAuthUser): DingTalkLoginOutcome => {
  const identity = normalizeDingTalkIdentity(user);
  const systemToken = resolveSystemToken(user);
  return {
    identity,
    systemToken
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
      .then(response => normalizeDingTalkQrConfig(assertOAuthData(response.data, t('dingTalkApi.qrConfig'))))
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
  const response = await oauthRequest<DingTalkOAuthUser>({
    url: oauthEndpoints.dingTalkQrLogin,
    method: 'post',
    data
  });
  return normalizeDingTalkLoginOutcome(assertOAuthData(response.data, '钉钉扫码登录'));
}

/**
 * 查询钉钉用户是否已绑定域账号；非 200 code 由统一请求层直接作为失败处理。
 */
export async function getDingTalkBinding(dingtalkUserId: string): Promise<DingTalkBindingStatus> {
  const normalizedUserId = dingtalkUserId.trim();
  if (!normalizedUserId) {
    throw new Error('查询钉钉绑定信息失败: dingtalkUserId 为空');
  }
  const response = await oauthRequest<DingTalkBindingQueryResponse>({
    url: oauthEndpoints.dingTalkBinding,
    method: 'get',
    params: {
      dingtalkUserId: normalizedUserId
    }
  });
  return normalizeDingTalkBindingStatus(assertOAuthData(response.data, '查询钉钉绑定信息'));
}

/**
 * 绑定钉钉身份与域账号；仅使用绑定接口返回的登录态，不再调用后端测试用 AD 登录接口。
 */
export async function bindDingTalkAccount(data: DingTalkBindRequest): Promise<DingTalkBindOutcome> {
  const response = await oauthRequest<DingTalkBindingInfo>({
    url: oauthEndpoints.dingTalkBind,
    method: 'post',
    data
  });
  const binding = assertOAuthData(response.data, '钉钉绑定域账号');
  return {
    binding,
    systemToken: resolvePayloadSystemToken(binding)
  };
}
