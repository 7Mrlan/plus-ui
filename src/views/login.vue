<template>
  <div class="login-stage-root">
    <div v-if="!preloadReady" class="login-loading">
      <div class="loading-dot"></div>
      <p>正在加载...</p>
    </div>

    <AccountLoginPanel
      v-if="preloadReady && (stage === 'account' || stage === 'scan')"
      class="login-account-layer"
      :class="{ 'is-active': stage === 'account' || stage === 'scan' }"
      :aria-hidden="stage !== 'account' && stage !== 'scan'"
      :inert="stage !== 'account' && stage !== 'scan'"
      :model-value="loginForm"
      :rules="loginRules"
      :loading="accountLoading"
      :code-url="codeUrl"
      :captcha-enabled="captchaEnabled"
      :right-panel-mode="stage === 'scan' ? 'custom' : 'account'"
      @update:model-value="updateLoginForm"
      @submit="handleAccountLogin"
      @refresh-code="getCode"
      @dingtalk-click="showScanStage"
    >
      <template v-if="stage === 'scan'" #right-panel>
        <DingTalkScanPanel
          :container-id="scanContainerId"
          :status="scanStatus"
          :show-fixture-button="showFixtureButton"
          @account-click="showAccountStage"
          @start-real-scan="handleRealScan"
          @simulate-scan="handleFixtureScan"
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
import type { DingTalkBindOutcome, DingTalkIdentity, DingTalkLoginOutcome } from '@/api/oauth/types';
import { useUserStore } from '@/store/modules/user';
import type { BindingMode, DomainBindingForm, LoginStage } from './login/types';
import AccountLoginPanel from './login/components/AccountLoginPanel.vue';
import BindingSuccessPanel from './login/components/BindingSuccessPanel.vue';
import DingTalkBindingPanel from './login/components/DingTalkBindingPanel.vue';
import DingTalkScanPanel from './login/components/DingTalkScanPanel.vue';
import { useAccountLogin } from './login/composables/useAccountLogin';
import { useDingTalkBinding } from './login/composables/useDingTalkBinding';
import { useDingTalkScan } from './login/composables/useDingTalkScan';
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
const { loginForm, loginRules, codeUrl, captchaEnabled, loading: accountLoading, getCode, updateLoginForm } = account;
const { status: scanStatus } = scan;
const { loading: bindingLoading, errorMessage: bindingErrorMessage } = binding;
const stage = ref<LoginStage>('account');
const scannedIdentity = ref<DingTalkIdentity>();
const bindingMode = ref<BindingMode>('real');
const successHasSystemToken = ref(false);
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
      message: '请输入工号/邮箱/手机号'
    }
  ],
  password: [
    {
      required: true,
      trigger: 'blur',
      message: '请输入密码'
    }
  ]
}));

const showFixtureButton = computed<boolean>(() => import.meta.env.MODE === 'development');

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

const runWhenBrowserIdle = (task: () => void): void => {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(task, { timeout: 1600 });
    return;
  }
  window.setTimeout(task, 600);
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

const applySystemToken = async (systemToken: string): Promise<void> => {
  userStore.applyLoginToken(systemToken);
  await account.redirectToTarget();
};

const continueAfterScan = async (outcome: DingTalkLoginOutcome, mode: BindingMode): Promise<void> => {
  if (outcome.systemToken) {
    await applySystemToken(outcome.systemToken);
    return;
  }
  scannedIdentity.value = outcome.identity;
  bindingMode.value = mode;
  bindingForm.value = {
    username: '',
    password: '',
    rememberMe: false
  };
  await preload.ensure('binding');
  stage.value = 'binding';
};

const handleAccountLogin = async (): Promise<void> => {
  await account.handleLogin();
};

const handleRealScan = async (): Promise<void> => {
  try {
    const outcome = await scan.startRealScan();
    await continueAfterScan(outcome, 'real');
  } catch (error) {
    if (stage.value !== 'scan') {
      ElMessage.error(error instanceof Error ? error.message : String(error));
    }
  }
};

const handleFixtureScan = async (): Promise<void> => {
  const outcome = await scan.simulateScan();
  await continueAfterScan(outcome, 'fixture');
};

const handleDingTalkCallback = async (request: DingTalkCallbackRequest): Promise<void> => {
  scan.resetScan();
  stage.value = 'scan';
  await preload.preloadAll();
  try {
    await clearDingTalkCallbackQuery();
    const outcome = await scan.authorizeAuthCode(request.authCode, request.appId);
    await continueAfterScan(outcome, 'real');
  } catch (error) {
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
    ElMessage.error('缺少钉钉扫码身份，请重新扫码');
    stage.value = 'scan';
    return;
  }
  try {
    const outcome =
      bindingMode.value === 'fixture'
        ? await binding.bindWithFixture(scannedIdentity.value, bindingForm.value)
        : await binding.bindWithRealService(scannedIdentity.value, bindingForm.value);
    await continueAfterBinding(outcome);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : String(error));
  }
};

onMounted(() => {
  const callbackRequest = resolveDingTalkCallbackRequest(route.query);
  void account.initialize();
  if (callbackRequest) {
    void handleDingTalkCallback(callbackRequest);
    return;
  }
  void preload.preloadAll();
  runWhenBrowserIdle(() => {
    void scan.prewarmScan().catch(() => undefined);
  });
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
  transform: translateZ(0);
  will-change: opacity;
  contain: paint;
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
