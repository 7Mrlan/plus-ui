<template>
  <div class="login-stage-root">
    <div v-if="!preloadReady" class="login-loading">
      <div class="loading-dot"></div>
      <p>{{ $t('app.auth.flow.preloading') }}</p>
    </div>

    <AccountLoginPanel
      v-if="preloadReady && isAccountShellStage"
      ref="accountLoginPanelRef"
      class="login-account-layer"
      :class="{ 'is-active': isAccountShellStage }"
      :aria-hidden="!isAccountShellStage"
      :inert="!isAccountShellStage"
      :model-value="loginForm"
      :rules="loginRules"
      :loading="accountLoading"
      :right-panel-mode="stage === 'scan' || isAuthorizationStageReady ? 'custom' : 'account'"
      :show-ding-talk-login="true"
      @update:model-value="updateLoginForm"
      @submit="handleAccountLogin"
      @dingtalk-click="showScanStage"
    >
      <template v-if="stage === 'scan'" #right-panel>
        <DingTalkScanPanel
          :container-id="scanContainerId"
          :status="scanStatus"
          @account-click="showAccountStage"
          @start-real-scan="handleRealScan"
        />
      </template>
      <template v-else-if="isAuthorizationStageReady" #right-panel>
        <AuthorizationConsentPanel
          :user="userStore.currentUser"
          :avatar="userStore.avatar"
          :loading="authorizationLoading"
          :error-message="authorizationErrorMessage"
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
      :captcha-url="codeUrl"
      :checking="checkingUser"
      :sending="sendingSmsCode"
      :loading="accountLoading"
      :phone-number-readonly="phoneNumberReadonly"
      :resend-seconds="smsCodeResendSeconds"
      @update:model-value="updateSmsVerificationVisibility"
      @update:form="updateSmsVerificationForm"
      @request-captcha="showCaptcha"
      @refresh-captcha="refreshCaptcha"
      @send-sms-code="handleSendSmsCode"
      @submit="handleSmsVerificationSubmit"
    />

    <DingTalkBindingPanel
      v-if="preloadReady && stage === 'binding' && scannedIdentity"
      class="login-stage-layer"
      v-model="bindingForm"
      :identity="scannedIdentity"
      :rules="bindingRules"
      :loading="bindingLoading"
      :error-message="bindingErrorMessage"
      @submit="handleBindingSubmit"
    />

    <BindingSuccessPanel
      v-if="preloadReady && stage === 'success'"
      class="login-stage-layer"
      :has-system-token="successHasSystemToken"
      @back-account="showAccountStage"
    />
  </div>
</template>

<script setup name="Login" lang="ts">
import { useRoute, useRouter, type LocationQuery, type LocationQueryValue } from 'vue-router';
import type {
  DingTalkBindingStatus,
  DingTalkBindOutcome,
  DingTalkIdentity,
  DingTalkLoginOutcome
} from '@/api/oauth/types';
import { useUserStore } from '@/store/modules/user';
import { useAppI18n } from '@/utils/i18n';
import { redirectAfterLogin } from '@/utils/loginRedirect';
import type { DomainBindingForm, LoginStage } from './login/types';
import AccountLoginPanel from './login/components/AccountLoginPanel.vue';
import AuthorizationConsentPanel from './login/components/AuthorizationConsentPanel.vue';
import BindingSuccessPanel from './login/components/BindingSuccessPanel.vue';
import DingTalkBindingPanel from './login/components/DingTalkBindingPanel.vue';
import DingTalkScanPanel from './login/components/DingTalkScanPanel.vue';
import SmsVerificationDialog from './login/components/SmsVerificationDialog.vue';
import { useAccountLogin } from './login/composables/useAccountLogin';
import { useDingTalkBinding } from './login/composables/useDingTalkBinding';
import { isDingTalkScanCancelledError, useDingTalkScan } from './login/composables/useDingTalkScan';
import { useLoginImagePreload } from './login/composables/useLoginImagePreload';

/** 登录页调用账号面板公开重置能力时使用的组件实例类型。 */
interface AccountLoginPanelInstance {
  /** 清除拼图成功态并随机生成下一次验证。 */
  resetPuzzleVerification: () => void;
}

const scanContainerId = 'dingtalk-qr-container';
const dingTalkOAuth2AuthSource = 'DINGTALK_OAUTH2';
/** 钉钉 OAuth2 回调只允许消费这些一次性 query，处理完成后必须从地址栏清除。 */
const dingTalkCallbackQueryKeys = [
  'authSource',
  'AuthSource',
  'code',
  'Code',
  'authCode',
  'Auth_code',
  'Authorization_code',
  'state',
  'State',
  'appId',
  'AppId'
] as const;
const route = useRoute();
const router = useRouter();
const account = useAccountLogin();
/** 钉钉扫码流程控制器，集中管理 iframe、message 监听和 authCode 授权。 */
const scan = useDingTalkScan(scanContainerId, { width: 300, height: 300 });
const binding = useDingTalkBinding();
const preload = useLoginImagePreload();
const { ready: preloadReady } = preload;
const userStore = useUserStore();
const { t } = useAppI18n();
const accountLoginPanelRef = ref<AccountLoginPanelInstance>();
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
  redirectToTarget,
  authenticateAccount,
  closeSmsVerification,
  showCaptcha,
  hideCaptcha,
  refreshCaptcha,
  sendVerificationSmsCode,
  authenticateWithSmsVerification,
  updateLoginForm,
  updateSmsVerificationForm
} = account;
const { status: scanStatus } = scan;
const { loading: bindingLoading, errorMessage: bindingErrorMessage } = binding;
// 登录流程阶段控制当前展示面板，账号登录、扫码和绑定不能互相复用临时状态。
const stage = ref<LoginStage>('account');
// 扫码返回身份只在绑定阶段使用，避免未完成绑定时误写入账号登录表单。
const scannedIdentity = ref<DingTalkIdentity>();
/** 绑定成功页是否已经拿到系统 token；没有 token 时只展示绑定完成，不执行登录跳转。 */
const successHasSystemToken = ref(false);
/** 授权确认页 loading 独立于账号登录 loading，避免两个入口的按钮状态互相影响。 */
const authorizationLoading = ref(false);
/** 钉钉绑定域账号表单，密码只在提交绑定时使用，不做本地持久化。 */
const bindingForm = ref<DomainBindingForm>({
  username: '',
  password: '',
  rememberMe: false
});

/** 钉钉 OAuth2 回调进入系统登录流程所需的最小参数。 */
interface DingTalkCallbackRequest {
  authCode: string;
  appId: string;
}

// 绑定表单校验和账号登录校验分离，扫码绑定需要额外确认账号和密码。
const bindingRules = computed<ElFormRules>(() => ({
  username: [
    {
      required: true,
      trigger: 'blur',
      message: t('app.auth.flow.bindingUsernameRequired')
    }
  ],
  password: [
    {
      required: true,
      trigger: 'blur',
      message: t('app.auth.flow.bindingPasswordRequired')
    }
  ]
}));
// 账号壳阶段决定是否展示登录主面板，避免授权确认或绑定流程复用账号登录布局。
const isAccountShellStage = computed<boolean>(
  () => stage.value === 'account' || stage.value === 'scan' || stage.value === 'authorization'
);
const isAuthorizationStageReady = computed<boolean>(
  () => stage.value === 'authorization' && Boolean(userStore.currentUser)
);

/** 读取路由 query 的第一个字符串值，数组 query 只消费首个值以保持回调语义确定。 */
const readFirstQueryValue = (value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined => {
  const firstValue = Array.isArray(value) ? value[0] : value;
  const normalizedValue = firstValue?.trim();
  return normalizedValue || undefined;
};

/** 按候选 key 顺序读取 query，兼容后端和钉钉不同大小写命名。 */
const readFirstQueryValueByKeys = (query: LocationQuery, keys: readonly string[]): string | undefined => {
  for (const key of keys) {
    // 候选 key 有优先级，先命中标准字段时不再继续读取历史别名。
    const value = readFirstQueryValue(query[key]);
    if (value) {
      return value;
    }
  }
  return undefined;
};

const authorizationRedirectUrl = computed<string>(
  () => readFirstQueryValueByKeys(route.query, ['redirectUrl', 'redirect']) || ''
);
const authorizationSilent = computed<string | undefined>(() => readFirstQueryValue(route.query.silent));
const authorizationFlowRequested = computed<boolean>(() => {
  if (authorizationSilent.value === 'false') {
    return true;
  }
  return !authorizationSilent.value && Boolean(authorizationRedirectUrl.value);
});
const authorizationErrorMessage = computed<string>(() => {
  if (!authorizationFlowRequested.value || authorizationRedirectUrl.value) {
    return '';
  }
  return t('app.auth.authorization.missingRedirectUrl');
});

/**
 * 从钉钉 OAuth2 回调地址中提取授权码；非钉钉回调不进入扫码登录流程。
 */
const resolveDingTalkCallbackRequest = (query: LocationQuery): DingTalkCallbackRequest | undefined => {
  const authSource = readFirstQueryValueByKeys(query, ['authSource', 'AuthSource']);
  if (authSource !== dingTalkOAuth2AuthSource) {
    return undefined;
  }
  // 只有明确标记为钉钉来源的回调才允许读取 code，避免普通登录 redirect 被误当扫码结果。
  const authCode = readFirstQueryValueByKeys(query, ['authCode', 'code', 'Code', 'Auth_code', 'Authorization_code']);
  if (!authCode) {
    return undefined;
  }
  return {
    authCode,
    appId: readFirstQueryValueByKeys(query, ['appId', 'AppId']) || ''
  };
};

/**
 * 清理一次性 OAuth2 回调参数，避免刷新页面重复消费已使用的 authCode。
 */
const clearDingTalkCallbackQuery = async (): Promise<void> => {
  const nextQuery: LocationQuery = { ...route.query };
  dingTalkCallbackQueryKeys.forEach(key => {
    delete nextQuery[key];
  });
  // 使用 replace 清理一次性 code，防止刷新或浏览器后退重复消费钉钉授权结果。
  await router.replace({
    path: '/login',
    query: nextQuery
  });
};

type CancelIdleTask = () => void;

let idlePrewarmCancel: CancelIdleTask | undefined;

/** 在浏览器空闲时预热钉钉 SDK；不支持 requestIdleCallback 时用短延迟兜底。 */
const runWhenBrowserIdle = (task: () => void): CancelIdleTask => {
  let cancelled = false;
  const runTask = (): void => {
    if (!cancelled) {
      task();
    }
  };
  if (typeof window.requestIdleCallback === 'function') {
    // idle 任务必须可取消，组件卸载后不能继续拉 SDK 或写入 DOM。
    const idleId = window.requestIdleCallback(runTask, { timeout: 1600 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(idleId);
    };
  }
  const timeoutId = window.setTimeout(runTask, 600);
  return () => {
    cancelled = true;
    window.clearTimeout(timeoutId);
  };
};

/** 切回账号登录阶段，并清理扫码 iframe，避免隐藏扫码流程继续回调。 */
const showAccountStage = async (): Promise<void> => {
  scan.resetScan();
  await preload.ensure('account');
  stage.value = 'account';
};

/** 切到扫码阶段后等待 DOM 更新，再启动真实扫码，确保 SDK 能找到容器。 */
const showScanStage = (): void => {
  scan.resetScan();
  stage.value = 'scan';
  void nextTick().then(() => {
    if (stage.value === 'scan') {
      void handleRealScan();
    }
  });
};

/**
 * 授权确认入口只复用已有登录态和 `/getInfo` 用户资料；token 不可用时回到账号登录。
 */
const prepareAuthorizationStage = async (): Promise<void> => {
  if (!authorizationFlowRequested.value) {
    return;
  }
  if (!userStore.token) {
    await showAccountStage();
    return;
  }
  authorizationLoading.value = true;
  try {
    // 授权确认必须基于当前 token 拉取用户资料，避免展示过期缓存里的用户身份。
    await userStore.getInfoSilently();
    if (!userStore.currentUser) {
      throw new Error('Authorization user info is missing after /getInfo');
    }
    await preload.ensure('authorization');
    stage.value = 'authorization';
  } catch {
    userStore.clearSession();
    await showAccountStage();
  } finally {
    authorizationLoading.value = false;
  }
};

/** 主动授权流完成身份选择后，将浏览器交还给后端授权入口返回的跳转地址。 */
const redirectAuthorizationTarget = async (): Promise<void> => {
  const redirectUrl = authorizationRedirectUrl.value;
  if (!redirectUrl) {
    ElMessage.warning(t('app.auth.authorization.missingRedirectUrl'));
    await showAccountStage();
    return;
  }
  await redirectAfterLogin(router, redirectUrl);
};

/** 用户确认继续授权时跳转到后端授权入口返回的目标地址。 */
const handleAuthorizationConfirm = async (): Promise<void> => {
  authorizationLoading.value = true;
  try {
    // redirect 可能是外部授权地址，统一交给 redirectAfterLogin 校验和执行。
    await redirectAuthorizationTarget();
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : String(error));
  } finally {
    authorizationLoading.value = false;
  }
};

/** 切换账号会清理当前 token，避免授权确认页继续沿用旧登录态。 */
const handleAuthorizationSwitchAccount = async (): Promise<void> => {
  userStore.clearSession();
  await showAccountStage();
};

/** 应用后端返回的系统 token，并复用账号登录的 redirect 处理流程。 */
const applySystemToken = async (systemToken: string): Promise<void> => {
  userStore.applyLoginToken(systemToken);
  await account.redirectToTarget();
};

/**
 * 已绑定状态由 /oauth2/dingtalk/binding 确认后，才允许使用后端明确返回的系统登录态。
 */
const resolveBoundLoginToken = (
  outcome: DingTalkLoginOutcome,
  bindingStatus: DingTalkBindingStatus
): string | undefined => {
  return bindingStatus.systemToken || outcome.systemToken;
};

/** 扫码授权后继续判断绑定状态，已绑定直接登录，未绑定进入域账号绑定。 */
const continueAfterScan = async (outcome: DingTalkLoginOutcome): Promise<void> => {
  const bindingStatus = await binding.queryBinding(outcome.identity);
  if (bindingStatus.bound) {
    // 只有绑定接口确认已绑定后，系统 token 才可信；缺失 token 必须中断流程。
    const boundLoginToken = resolveBoundLoginToken(outcome, bindingStatus);
    if (!boundLoginToken) {
      throw new Error(t('app.auth.flow.missingBoundToken'));
    }
    await applySystemToken(boundLoginToken);
    return;
  }
  scannedIdentity.value = outcome.identity;
  bindingForm.value = {
    username: '',
    password: '',
    rememberMe: false
  };
  await preload.ensure('binding');
  stage.value = 'binding';
};

/** 账号认证完成后按当前入口继续普通跳转或 OAuth2 授权确认流程。 */
const continueAfterAccountAuthentication = async (): Promise<void> => {
  if (authorizationFlowRequested.value) {
    await redirectAuthorizationTarget();
    return;
  }
  await redirectToTarget();
};

/** 拼图验证和表单校验通过后执行预登录；无需短信码时直接进入系统。 */
const handleAccountLogin = async (): Promise<void> => {
  const authenticationOutcome = await authenticateAccount();
  if (authenticationOutcome === 'failed') {
    accountLoginPanelRef.value?.resetPuzzleVerification();
    return;
  }
  if (authenticationOutcome === 'authenticated') {
    await continueAfterAccountAuthentication();
  }
};

/** 短信验证码校验完成后提交最终登录，并复用预登录成功后的跳转规则。 */
const handleSmsVerificationSubmit = async (): Promise<void> => {
  const authenticated = await authenticateWithSmsVerification();
  if (!authenticated) {
    return;
  }
  closeSmsVerification();
  await continueAfterAccountAuthentication();
};

/** 图形验证码填写完成后发送短信；成功时收起表单内验证码并启动重发倒计时。 */
const handleSendSmsCode = async (): Promise<void> => {
  const sent = await sendVerificationSmsCode();
  if (sent) {
    hideCaptcha();
  }
};

/** 用户主动关闭短信验证弹窗时清理短信状态并生成下一次登录使用的新拼图。 */
const updateSmsVerificationVisibility = (visible: boolean): void => {
  if (!visible) {
    closeSmsVerification();
    accountLoginPanelRef.value?.resetPuzzleVerification();
  }
};

/** 启动钉钉真实扫码；主动取消不提示错误，其他失败进入扫码错误态。 */
const handleRealScan = async (): Promise<void> => {
  try {
    const outcome = await scan.startRealScan();
    await continueAfterScan(outcome);
  } catch (error) {
    if (isDingTalkScanCancelledError(error)) {
      return;
    }
    // 真实错误既写入扫码面板状态，也弹出消息，避免 iframe 区域只停在 loading。
    scan.markScanError(error);
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

/** 处理钉钉 OAuth2 页面回跳；先清理地址栏一次性参数，再继续授权登录。 */
const handleDingTalkCallback = async (request: DingTalkCallbackRequest): Promise<void> => {
  scan.resetScan();
  stage.value = 'scan';
  await preload.preloadAll();
  try {
    // authCode 通常只能使用一次，必须先 replace 清理，避免后续刷新重复提交。
    await clearDingTalkCallbackQuery();
    const outcome = await scan.authorizeAuthCode(request.authCode, request.appId);
    await continueAfterScan(outcome);
  } catch (error) {
    scan.markScanError(error);
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

/** 域账号绑定完成后继续登录或展示成功页，取决于后端是否同时返回系统 token。 */
const continueAfterBinding = async (outcome: DingTalkBindOutcome): Promise<void> => {
  if (outcome.systemToken) {
    successHasSystemToken.value = true;
    await applySystemToken(outcome.systemToken);
    return;
  }
  successHasSystemToken.value = false;
  await preload.ensure('success');
  stage.value = 'success';
};

/** 提交钉钉身份与域账号绑定；缺少扫码身份时回到扫码阶段重新获取。 */
const handleBindingSubmit = async (): Promise<void> => {
  if (!scannedIdentity.value) {
    ElMessage.error(t('app.auth.flow.missingScanIdentity'));
    stage.value = 'scan';
    return;
  }
  try {
    // 绑定请求只在用户确认后发送，避免扫码身份和域账号表单被自动组合提交。
    const outcome = await binding.bindWithRealService(scannedIdentity.value, bindingForm.value);
    await continueAfterBinding(outcome);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

watch(
  () => [route.query.silent, route.query.redirectUrl, route.query.redirect],
  () => {
    if (authorizationFlowRequested.value) {
      void prepareAuthorizationStage();
      return;
    }
    if (stage.value === 'authorization') {
      void showAccountStage();
    }
  }
);

onMounted(() => {
  const callbackRequest = resolveDingTalkCallbackRequest(route.query);
  // 账号登录初始化只恢复本地记住账号；图形验证码在短信验证弹窗打开后按需获取。
  account.initialize();
  if (callbackRequest) {
    // 钉钉 OAuth2 回调只能消费一次，进入回调处理后不再预热普通扫码流程。
    void handleDingTalkCallback(callbackRequest);
    return;
  }
  // 静态资源预加载不阻塞账号表单可用性，但能避免切换绑定/成功页时出现空白。
  void preload.preloadAll();
  if (authorizationFlowRequested.value) {
    // 授权确认入口优先恢复当前登录态，不能先启动扫码预热污染右侧自定义面板。
    void prepareAuthorizationStage();
    return;
  }
  // 普通账号登录页只在浏览器空闲时预热扫码 SDK，减少首屏主线程竞争。
  idlePrewarmCancel = runWhenBrowserIdle(() => {
    void scan.prewarmScan().catch(() => undefined);
  });
});

onBeforeUnmount(() => {
  idlePrewarmCancel?.();
  scan.resetScan();
});
</script>

<style scoped>
.login-stage-root {
  position: relative;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  overflow: hidden;
  background: #fff;
}

.login-account-layer {
  position: fixed;
  inset: 0;
  z-index: 0;
  opacity: 0;
  pointer-events: none;
  overflow-x: hidden;
  overflow-y: auto;
  transform: translateZ(0);
  will-change: opacity;
  contain: layout style;
}

.login-account-layer.is-active {
  z-index: 1;
  opacity: 1;
  pointer-events: auto;
}

.login-stage-layer {
  position: relative;
  z-index: 2;
}

.login-loading {
  position: relative;
  z-index: 3;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  background: #fff;
  color: #909399;
  font-size: 16px;
}

.loading-dot {
  width: 36px;
  height: 36px;
  border: 3px solid #e4e7ed;
  border-top-color: #176de6;
  border-radius: 50%;
  animation: login-spin 0.8s linear infinite;
}

@keyframes login-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
