<template>
  <main v-if="authorizationError" class="sso-oauth-authorize-error" role="alert">
    <el-result icon="error" :title="$t('app.auth.ssoAuthorize.invalidRequestTitle')" :sub-title="authorizationError" />
  </main>

  <template v-else>
    <AccountLoginPanel
      ref="accountLoginPanelRef"
      :model-value="loginForm"
      :rules="loginRules"
      :loading="accountLoading || authorizing"
      :show-ding-talk-login="false"
      @update:model-value="updateLoginForm"
      @submit="handleAccountLogin"
    />

    <SmsVerificationDialog
      :model-value="smsVerificationVisible"
      :form="smsVerificationForm"
      :tip="smsVerificationTip"
      :captcha-visible="captchaVisible"
      :captcha-url="codeUrl"
      :checking="checkingUser"
      :sending="sendingSmsCode"
      :loading="accountLoading || authorizing"
      :phone-number-readonly="phoneNumberReadonly"
      :resend-seconds="smsCodeResendSeconds"
      @update:model-value="updateSmsVerificationVisibility"
      @update:form="updateSmsVerificationForm"
      @request-captcha="showCaptcha"
      @refresh-captcha="refreshCaptcha"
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
  /** 是否执行静默授权。 */
  silent: boolean;
  /** 应用可选的自定义回调地址。 */
  callback?: string;
}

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
  codeUrl,
  loading: accountLoading,
  checkingUser,
  sendingSmsCode,
  smsVerificationVisible,
  captchaVisible,
  smsCodeResendSeconds,
  smsVerificationForm,
  phoneNumberReadonly,
  smsVerificationTip,
  authenticateAccount,
  closeSmsVerification,
  showCaptcha,
  hideCaptcha,
  refreshCaptcha,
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

/** 当前路由解析出的换码参数；缺少 appKey 时为 undefined。 */
const authorizeRequest = computed<SsoAuthorizeRouteRequest | undefined>(() => resolveAuthorizeRequest(route.query));
/** 当前路由解析失败时展示的 i18n 错误，阻止无 appKey 的请求在认证成功后才暴露错误。 */
const authorizationError = computed<string>(() => {
  return authorizeRequest.value ? '' : t('app.auth.ssoAuthorize.missingAppKey');
});

/**
 * 验证后端换码结果的跳转必填字段，并把授权码交还给应用回调地址。
 */
function redirectToApplication(result: SsoAuthorizeCodeResult): boolean {
  if (!result.callbackUrl || !result.code) {
    ElMessage.error(t('app.auth.ssoAuthorize.invalidResponse'));
    return false;
  }
  window.location.assign(buildSsoAuthorizeRedirectUrl(result.callbackUrl, result.code, result.state));
  return true;
}

/**
 * 用当前本地 token 换取授权码。
 *
 * @returns 换码并发起应用跳转时返回 true；未登录、token 过期或接口失败时返回 false。
 */
async function authorizeWithCurrentToken(checkExpire: boolean): Promise<boolean> {
  const requestData = authorizeRequest.value;
  const token = getToken();
  if (!requestData || !token) {
    return false;
  }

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
      return false;
    }
    return redirectToApplication(response.data);
  } catch (error) {
    // 500 等业务错误已由请求层展示 msg；静默 401 没有统一提示，需在授权页明确告知用户重新登录。
    if (isUnauthorizedSessionError(error)) {
      ElMessage.error(error instanceof Error ? error.message : t('app.request.unauthorized'));
    }
    return false;
  } finally {
    authorizing.value = false;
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
    await authorizeWithCurrentToken(false);
  }
}

/** 短信二次验证成功后关闭一次性弹窗状态，再换取应用授权码。 */
async function handleSmsVerificationSubmit(): Promise<void> {
  const authenticated = await authenticateWithSmsVerification();
  if (!authenticated) {
    return;
  }
  closeSmsVerification();
  await authorizeWithCurrentToken(false);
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
  const requestData = authorizeRequest.value;
  if (requestData?.silent && getToken()) {
    void authorizeWithCurrentToken(true);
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
</style>
