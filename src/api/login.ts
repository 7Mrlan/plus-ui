import type { UserInfo } from '@/api/system/user/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  LoginData,
  LoginResult,
  PreLoginRequest,
  PreLoginResult,
  RegisterForm,
  SmsCodeRequest,
  VerifyCodeResult
} from './types';

/**
 * 使用用户名、密码和验证码登录。
 */
export function login(data: LoginData): AxiosPromise<LoginResult> {
  return request({
    url: '/login',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data
  });
}

/**
 * 使用账号密码执行预登录，并由后端决定直接签发 token 或进入短信二次验证。
 *
 * @remarks
 * 请求体严格遵循 `/preLogin` 契约，不附加 `rememberMe` 等页面状态字段。
 */
export function preLogin(data: PreLoginRequest): AxiosPromise<PreLoginResult> {
  return request({
    url: '/preLogin',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data
  });
}

/**
 * 使用图形验证码向指定账号的手机号码发送短信验证码。
 *
 * @remarks
 * Swagger 明确将参数定义为 query string 且使用 PascalCase 名称；此处在 API 边界完成映射，页面状态保持 TypeScript 的 camelCase 约定。
 */
export function sendSmsCode(data: SmsCodeRequest): AxiosPromise<unknown> {
  return request({
    url: '/sms/code',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    params: {
      PhoneNumber: data.phoneNumber,
      Username: data.username,
      Code: data.code,
      Uuid: data.uuid
    }
  });
}

/**
 * 通过公开注册接口注册新系统用户。
 */
export function register(data: RegisterForm) {
  return request({
    url: '/register',
    headers: {
      isToken: false,
      repeatSubmit: false
    },
    method: 'post',
    data
  });
}

/**
 * 结束当前后端会话。
 */
export function logout(authToken: string): AxiosPromise<unknown> {
  return request({
    url: '/logout',
    method: 'post',
    headers: {
      Authorization: `Bearer ${authToken}`
    },
    silentUnauthorized: true
  });
}

/**
 * 加载当前用户资料、角色和权限。
 */
export function getInfo(): AxiosPromise<UserInfo> {
  return request({
    url: '/getInfo',
    method: 'get'
  });
}

/**
 * 路由守卫初始化阶段加载当前用户资料；401 时静默拒绝，由守卫统一清理会话并跳转登录页。
 */
export function getInfoForRouteGuard(): AxiosPromise<UserInfo> {
  return request({
    url: '/getInfo',
    method: 'get',
    silentUnauthorized: true
  });
}

/**
 * 静默加载当前用户资料；用于登录入口校验本地残留 token，401 时不弹重新登录确认框。
 */
export function getInfoSilently(): AxiosPromise<UserInfo> {
  return request({
    url: '/getInfo',
    method: 'get',
    silentUnauthorized: true,
    silentContractError: true
  });
}

/**
 * 获取登录页使用的验证码元数据和 base64 图片。
 */
export function getCodeImg(): AxiosPromise<VerifyCodeResult> {
  return request({
    url: '/captchaImage',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  });
}
