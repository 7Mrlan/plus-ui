<template>
  <div class="login-stage-root">
    <div v-if="!preloadReady" class="login-loading">
      <div class="loading-dot"></div>
      <p>{{ $t('app.auth.flow.preloading') }}</p>
    </div>

    <AccountLoginPanel
      v-if="preloadReady && isAccountShellStage"
      class="login-account-layer"
      :class="{ 'is-active': isAccountShellStage }"
      :aria-hidden="!isAccountShellStage"
      :inert="!isAccountShellStage"
      :model-value="loginForm"
      :rules="loginRules"
      :loading="accountLoading"
      :code-url="codeUrl"
      :captcha-enabled="captchaEnabled"
      :right-panel-mode="stage === 'scan' || isAuthorizationStageReady ? 'custom' : 'account'"
      @update:model-value="updateLoginForm"
      @submit="handleAccountLogin"
      @refresh-code="getCode"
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
import type { DingTalkBindingStatus, DingTalkBindOutcome, DingTalkIdentity, DingTalkLoginOutcome } from '@/api/oauth/types';
import { useUserStore } from '@/store/modules/user';
import { useAppI18n } from '@/utils/i18n';
import { redirectAfterLogin } from '@/utils/loginRedirect';
import type { DomainBindingForm, LoginStage } from './login/types';
import AccountLoginPanel from './login/components/AccountLoginPanel.vue';
import AuthorizationConsentPanel from './login/components/AuthorizationConsentPanel.vue';
import BindingSuccessPanel from './login/components/BindingSuccessPanel.vue';
import DingTalkBindingPanel from './login/components/DingTalkBindingPanel.vue';
import DingTalkScanPanel from './login/components/DingTalkScanPanel.vue';
import { useAccountLogin } from './login/composables/useAccountLogin';
import { useDingTalkBinding } from './login/composables/useDingTalkBinding';
import { isDingTalkScanCancelledError, useDingTalkScan } from './login/composables/useDingTalkScan';
import { useLoginImagePreload } from './login/composables/useLoginImagePreload';

const scanContainerId = 'dingtalk-qr-container';
const dingTalkOAuth2AuthSource = 'DINGTALK_OAUTH2';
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
const scan = useDingTalkScan(scanContainerId, { width: 300, height: 300 });
const binding = useDingTalkBinding();
const preload = useLoginImagePreload();
const { ready: preloadReady } = preload;
const userStore = useUserStore();
const { t } = useAppI18n();
const {
  loginForm,
  loginRules,
  codeUrl,
  captchaEnabled,
  loading: accountLoading,
  getCode,
  updateLoginForm,
  authenticateWithAccount
} = account;
const { status: scanStatus } = scan;
const { loading: bindingLoading, errorMessage: bindingErrorMessage } = binding;
const stage = ref<LoginStage>('account');
const scannedIdentity = ref<DingTalkIdentity>();
const successHasSystemToken = ref(false);
const authorizationLoading = ref(false);
const bindingForm = ref<DomainBindingForm>({
  username: '',
  password: '',
  rememberMe: false
});

interface DingTalkCallbackRequest {
  authCode: string;
  appId: string;
}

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
const isAccountShellStage = computed<boolean>(() => stage.value === 'account' || stage.value === 'scan' || stage.value === 'authorization');
const isAuthorizationStageReady = computed<boolean>(() => stage.value === 'authorization' && Boolean(userStore.currentUser));

const readFirstQueryValue = (value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined => {
  const firstValue = Array.isArray(value) ? value[0] : value;
  const normalizedValue = firstValue?.trim();
  return normalizedValue || undefined;
};

const readFirstQueryValueByKeys = (query: LocationQuery, keys: readonly string[]): string | undefined => {
  for (const key of keys) {
    const value = readFirstQueryValue(query[key]);
    if (value) {
      return value;
    }
  }
  return undefined;
};

const authorizationRedirectUrl = computed<string>(() => readFirstQueryValueByKeys(route.query, ['redirectUrl', 'redirect']) || '');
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
  await router.replace({
    path: '/login',
    query: nextQuery
  });
};

type CancelIdleTask = () => void;

let idlePrewarmCancel: CancelIdleTask | undefined;

const runWhenBrowserIdle = (task: () => void): CancelIdleTask => {
  let cancelled = false;
  const runTask = (): void => {
    if (!cancelled) {
      task();
    }
  };
  if (typeof window.requestIdleCallback === 'function') {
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

const showAccountStage = async (): Promise<void> => {
  scan.resetScan();
  await preload.ensure('account');
  stage.value = 'account';
};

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

const handleAuthorizationConfirm = async (): Promise<void> => {
  authorizationLoading.value = true;
  try {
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

const applySystemToken = async (systemToken: string): Promise<void> => {
  userStore.applyLoginToken(systemToken);
  await account.redirectToTarget();
};

/**
 * 已绑定状态由 /oauth2/dingtalk/binding 确认后，才允许使用后端明确返回的系统登录态。
 */
const resolveBoundLoginToken = (outcome: DingTalkLoginOutcome, bindingStatus: DingTalkBindingStatus): string | undefined => {
  return bindingStatus.systemToken || outcome.systemToken;
};

const continueAfterScan = async (outcome: DingTalkLoginOutcome): Promise<void> => {
  const bindingStatus = await binding.queryBinding(outcome.identity);
  if (bindingStatus.bound) {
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

const handleAccountLogin = async (): Promise<void> => {
  if (authorizationFlowRequested.value) {
    const authenticated = await authenticateWithAccount();
    if (authenticated) {
      await redirectAuthorizationTarget();
    }
    return;
  }
  await account.handleLogin();
};

const handleRealScan = async (): Promise<void> => {
  try {
    const outcome = await scan.startRealScan();
    await continueAfterScan(outcome);
  } catch (error) {
    if (isDingTalkScanCancelledError(error)) {
      return;
    }
    scan.markScanError(error);
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

const handleDingTalkCallback = async (request: DingTalkCallbackRequest): Promise<void> => {
  scan.resetScan();
  stage.value = 'scan';
  await preload.preloadAll();
  try {
    await clearDingTalkCallbackQuery();
    const outcome = await scan.authorizeAuthCode(request.authCode, request.appId);
    await continueAfterScan(outcome);
  } catch (error) {
    scan.markScanError(error);
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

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

const handleBindingSubmit = async (): Promise<void> => {
  if (!scannedIdentity.value) {
    ElMessage.error(t('app.auth.flow.missingScanIdentity'));
    stage.value = 'scan';
    return;
  }
  try {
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
  void account.initialize();
  if (callbackRequest) {
    void handleDingTalkCallback(callbackRequest);
    return;
  }
  void preload.preloadAll();
  if (authorizationFlowRequested.value) {
    void prepareAuthorizationStage();
    return;
  }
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
