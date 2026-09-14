<template>
  <main v-if="requestErrorMessage || isAuthorizationFailure" class="sso-oauth-authorize-error" role="alert">
    <el-result
      icon="error"
      :title="$t(isAuthorizationFailure ? 'app.auth.ssoAuthorize.authorizeFailedTitle' : 'app.auth.ssoAuthorize.invalidRequestTitle')"
      :sub-title="requestErrorMessage || authorizationFailureMessage"
    />
  </main>

  <main v-else-if="isAuthorizationPending" class="sso-oauth-authorize-pending" aria-busy="true"></main>

  <template v-else>
    <AccountLoginPanel
      ref="accountLoginPanelRef"
      :model-value="loginForm"
      :rules="loginRules"
      :loading="accountLoading || authorizing"
      :right-panel-mode="isAuthorizationConfirmation ? 'custom' : 'account'"
      :show-ding-talk-login="false"
      :captcha-suspended="smsVerificationVisible"
      @update:model-value="updateLoginForm"
      @submit="handleAccountLogin"
    >
      <template v-if="isAuthorizationConfirmation" #right-panel>
        <AuthorizationConsentPanel
          :user="userStore.currentUser"
          :avatar="userStore.avatar"
          :loading="authorizing"
          :error-message="authorizationFailureMessage"
          @confirm="handleAuthorizationConfirm"
          @switch-account="handleAuthorizationSwitchAccount"
        />
      </template>
    </AccountLoginPanel>

    <SmsVerificationDialog
      :model-value="smsVerificationVisible"
      :form="smsVerificationForm"
      :tip="smsVerificationTip"
      :captcha-visible="captchaVisible"
      :captcha-verified="smsSliderVerified"
      :checking="checkingUser"
      :sending="sendingSmsCode"
      :loading="accountLoading || authorizing"
      :phone-number-readonly="phoneNumberReadonly"
      :resend-seconds="smsCodeResendSeconds"
      @update:model-value="updateSmsVerificationVisibility"
      @update:form="updateSmsVerificationForm"
      @request-captcha="showCaptcha"
      @send-sms-code="handleSendSmsCode"
      @submit="handleSmsVerificationSubmit"
    />
  </template>
</template>

<script setup name="SsoOAuthAuthorize" lang="ts">
import type { LocationQuery, LocationQueryValue } from 'vue-router';
import { getSsoAuthorizeCode } from '@/api/sso/oauth/authorize';
import type { SsoAuthorizeCodeResult } from '@/api/sso/oauth/authorize/types';
import { useUserStore } from '@/store/modules/user';
import { getToken } from '@/utils/auth';
import { useAppI18n } from '@/utils/i18n';
import { isUnauthorizedSessionError } from '@/utils/request';
import AccountLoginPanel from '@/views/login/components/AccountLoginPanel.vue';
import AuthorizationConsentPanel from '@/views/login/components/AuthorizationConsentPanel.vue';
import SmsVerificationDialog from '@/views/login/components/SmsVerificationDialog.vue';
import { useAccountLogin } from '@/views/login/composables/useAccountLogin';
import { buildSsoAuthorizeRedirectUrl } from './redirectUrl';

/** 登录账号面板暴露的拼图重置能力。 */
interface AccountLoginPanelInstance {
  /** 结束失败的认证尝试后重新生成拼图验证。 */
  resetPuzzleVerification: () => void;
}

/**
 * 授权页入口 query 解析后的换码参数。
 *
 * @remarks
 * 字段名和空值语义严格对应后端 `GET /sso/oauth/authorize/code`，不接受历史别名或其他 OAuth 参数。
 */
interface SsoAuthorizeRouteRequest {
  /** OAuth 应用标识。 */
  appKey: string;
  /** 应用传入的 CSRF 状态值；未传时提交空字符串。 */
  state: string;
  /** 是否跳过账号确认并直接换取授权码。 */
  silent: boolean;
  /** 应用可选的自定义回调地址。 */
  callback?: string;
}

/** 新授权页的账号登录、当前用户确认、自动换码和失败展示阶段。 */
type SsoAuthorizeStage =
  | 'account'
  | 'preparing-confirmation'
  | 'confirmation'
  | 'automatic-authorization'
  | 'failure';

/** 当前 token 换码请求的可恢复结果，用于避免把业务失败误判为会话过期。 */
type SsoAuthorizeOutcome = 'redirected' | 'unauthorized' | 'failed';

const route = useRoute();
const userStore = useUserStore();
const account = useAccountLogin();
const { t } = useAppI18n();
const accountLoginPanelRef = ref<AccountLoginPanelInstance>();
/** 换码请求进行中时锁定账号和短信表单，防止重复签发一次性授权码。 */
const authorizing = ref(false);
const {
  loginForm,
  loginRules,
  loading: accountLoading,
  checkingUser,
  sendingSmsCode,
  smsVerificationVisible,
  captchaVisible,
  smsSliderVerified,
  smsCodeResendSeconds,
  smsVerificationForm,
  phoneNumberReadonly,
  smsVerificationTip,
  authenticateAccount,
  closeSmsVerification,
  showCaptcha,
  hideCaptcha,
  sendVerificationSmsCode,
  authenticateWithSmsVerification,
  updateLoginForm,
  updateSmsVerificationForm,
  initialize
} = account;

/**
 * 从 Vue Router query 中读取单个字符串值；数组参数只消费首项，避免同名参数产生不确定的授权请求。
 */
function readQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return typeof firstValue === 'string' ? firstValue : undefined;
}

/**
 * 解析授权入口参数，只接受已确认的 appKey/state/silent/callback 字段。
 */
function resolveAuthorizeRequest(query: LocationQuery): SsoAuthorizeRouteRequest | undefined {
  const appKey = readQueryValue(query.appKey)?.trim();
  if (!appKey) {
    // appKey 是后端定位授权应用的唯一必填参数，缺失时不能让用户完成登录后才收到应用错误。
    return undefined;
  }

  const callback = readQueryValue(query.callback)?.trim();
  // state 是应用传入的 CSRF 值，不能 trim 或重写；空字符串与方案示例保持一致。
  return {
    appKey,
    state: readQueryValue(query.state) ?? '',
    silent: readQueryValue(query.silent) === 'true',
    callback: callback || undefined
  };
}

/** 根据 silent 语义和本地会话决定授权页首帧，silent=true 时直接进入自动换码。 */
function resolveInitialAuthorizeStage(silentAuthorization: boolean, hasToken: boolean): SsoAuthorizeStage {
  if (!hasToken) {
    return 'account';
  }
  return silentAuthorization ? 'automatic-authorization' : 'preparing-confirmation';
}

/** 当前路由解析出的换码参数；缺少 appKey 时为 undefined。 */
const authorizeRequest = computed<SsoAuthorizeRouteRequest | undefined>(() => resolveAuthorizeRequest(route.query));
/** 当前路由解析失败时展示的 i18n 错误，阻止无 appKey 的请求在认证成功后才暴露错误。 */
const requestErrorMessage = computed<string>(() => {
  return authorizeRequest.value ? '' : t('app.auth.ssoAuthorize.missingAppKey');
});
/** 资料加载或换码失败的面向用户错误；明确 401 外不得借此清除有效本地会话。 */
const authorizationFailureMessage = ref('');
/** 当前授权阶段；未传 silent 或 `silent=false` 时要求展示并等待当前用户确认。 */
const authorizationStage = ref<SsoAuthorizeStage>(
  resolveInitialAuthorizeStage(authorizeRequest.value?.silent === true, Boolean(getToken()))
);
/** 当前用户资料加载或 silent 自动换码时使用空白跳板，防止闪现不应出现的账号表单。 */
const isAuthorizationPending = computed<boolean>(() => {
  return authorizationStage.value === 'preparing-confirmation' || authorizationStage.value === 'automatic-authorization';
});
/** 当前阶段是否应展示已登录用户并等待确认。 */
const isAuthorizationConfirmation = computed<boolean>(() => authorizationStage.value === 'confirmation');
/** 自动授权或用户资料加载失败时展示结果页，保留本地 token 供用户稍后重试。 */
const isAuthorizationFailure = computed<boolean>(() => authorizationStage.value === 'failure');

/**
 * 验证后端换码结果的跳转必填字段，并把授权码交还给应用回调地址。
 */
function redirectToApplication(result: SsoAuthorizeCodeResult): boolean {
  if (!result.callbackUrl || !result.code) {
    authorizationFailureMessage.value = t('app.auth.ssoAuthorize.invalidResponse');
    return false;
  }
  window.location.assign(buildSsoAuthorizeRedirectUrl(result.callbackUrl, result.code, result.state));
  return true;
}

/** 从请求层异常读取可展示的失败原因；未知异常统一显示现有网络异常文案。 */
function resolveAuthorizationFailureMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return t('app.request.networkError');
}

/**
 * 用当前本地 token 换取授权码。
 *
 * @returns 区分已跳转、明确会话失效和其他失败，调用方据此避免误清理有效会话。
 */
async function authorizeWithCurrentToken(checkExpire: boolean): Promise<SsoAuthorizeOutcome> {
  const requestData = authorizeRequest.value;
  const token = getToken();
  if (!requestData) {
    return 'failed';
  }
  if (!token) {
    return 'unauthorized';
  }

  authorizationFailureMessage.value = '';
  authorizing.value = true;
  try {
    const response = await getSsoAuthorizeCode({
      ...requestData,
      checkExpire,
      token
    });
    if (checkExpire && response.data.tokenExpire === true) {
      // 探测接口明确告诉前端 token 已过期时才清理，避免任意业务错误误删用户会话。
      userStore.clearSession();
      return 'unauthorized';
    }
    return redirectToApplication(response.data) ? 'redirected' : 'failed';
  } catch (error) {
    // 500 等业务错误已由请求层展示 msg；静默 401 没有统一提示，需在授权页明确告知用户重新登录。
    if (isUnauthorizedSessionError(error)) {
      ElMessage.error(error instanceof Error ? error.message : t('app.request.unauthorized'));
      return 'unauthorized';
    }
    authorizationFailureMessage.value = resolveAuthorizationFailureMessage(error);
    return 'failed';
  } finally {
    authorizing.value = false;
  }
}

/** 校验已有会话并加载当前用户资料，成功后进入等待用户确认的授权面板。 */
async function prepareAuthorizationConfirmation(): Promise<void> {
  if (!getToken()) {
    authorizationStage.value = 'account';
    return;
  }

  authorizationFailureMessage.value = '';
  authorizationStage.value = 'preparing-confirmation';
  try {
    await userStore.getInfoSilently();
    if (!userStore.currentUser) {
      throw new Error('Authorization user info is missing after /getInfo');
    }
    authorizationStage.value = 'confirmation';
  } catch (error) {
    if (isUnauthorizedSessionError(error)) {
      // 仅在请求层明确标记会话失效时清理动态路由并回到账密登录。
      userStore.clearSession();
      authorizationStage.value = 'account';
      return;
    }
    authorizationFailureMessage.value = resolveAuthorizationFailureMessage(error);
    authorizationStage.value = 'failure';
  }
}

/** 用户确认使用当前账号后才换取授权码。 */
async function handleAuthorizationConfirm(): Promise<void> {
  const outcome = await authorizeWithCurrentToken(true);
  if (outcome === 'unauthorized') {
    authorizationStage.value = 'account';
  }
}

/** 用户选择其他账号时清理当前会话并返回账号密码登录。 */
function handleAuthorizationSwitchAccount(): void {
  userStore.clearSession();
  authorizationFailureMessage.value = '';
  authorizationStage.value = 'account';
  accountLoginPanelRef.value?.resetPuzzleVerification();
}

/** 执行 silent 自动换码；只有明确失效的会话才返回登录页。 */
async function handleAutomaticAuthorization(checkExpire: boolean): Promise<void> {
  const outcome = await authorizeWithCurrentToken(checkExpire);
  if (outcome === 'unauthorized') {
    authorizationStage.value = 'account';
    return;
  }
  if (outcome === 'failed') {
    authorizationStage.value = 'failure';
  }
}

/** 账号密码预登录完成后立即换取授权码；失败时重置拼图，避免复用旧验证状态。 */
async function handleAccountLogin(): Promise<void> {
  const outcome = await authenticateAccount();
  if (outcome === 'failed') {
    accountLoginPanelRef.value?.resetPuzzleVerification();
    return;
  }
  if (outcome === 'authenticated') {
    if (authorizeRequest.value?.silent) {
      await handleAutomaticAuthorization(false);
      return;
    }
    await prepareAuthorizationConfirmation();
  }
}

/** 短信二次验证成功后关闭一次性弹窗状态，再换取应用授权码。 */
async function handleSmsVerificationSubmit(): Promise<void> {
  const authenticated = await authenticateWithSmsVerification();
  if (!authenticated) {
    return;
  }
  closeSmsVerification();
  if (authorizeRequest.value?.silent) {
    await handleAutomaticAuthorization(false);
    return;
  }
  await prepareAuthorizationConfirmation();
}

/** 图形验证码通过后发送短信，成功时收起验证码输入避免重复提交。 */
async function handleSendSmsCode(): Promise<void> {
  const sent = await sendVerificationSmsCode();
  if (sent) {
    hideCaptcha();
  }
}

/** 用户主动关闭短信验证弹窗时清理一次性状态并重新生成账号拼图。 */
function updateSmsVerificationVisibility(visible: boolean): void {
  if (!visible) {
    closeSmsVerification();
    accountLoginPanelRef.value?.resetPuzzleVerification();
  }
}

onMounted(() => {
  initialize();
  if (authorizationStage.value === 'preparing-confirmation') {
    void prepareAuthorizationConfirmation();
    return;
  }
  if (authorizationStage.value === 'automatic-authorization') {
    void handleAutomaticAuthorization(true);
  }
});
</script>

<style scoped lang="scss">
.sso-oauth-authorize-error {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f8fafc;
}

.sso-oauth-authorize-pending {
  min-height: 100vh;
  min-height: 100dvh;
  background: #f8fafc;
}
</style>
