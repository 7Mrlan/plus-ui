<template>
  <div v-if="stage === 'account' && !preloadReady" class="login-loading">
    <div class="loading-dot"></div>
    <p>正在加载...</p>
  </div>

  <AccountLoginPanel
    v-else-if="stage === 'account'"
    :model-value="loginForm"
    :rules="loginRules"
    :loading="accountLoading"
    :code-url="codeUrl"
    :captcha-enabled="captchaEnabled"
    @update:model-value="updateLoginForm"
    @submit="handleAccountLogin"
    @refresh-code="getCode"
    @dingtalk-click="showScanStage"
  />

  <DingTalkScanPanel
    v-else-if="stage === 'scan'"
    :container-id="scanContainerId"
    :status="scanStatus"
    :show-fixture-button="showFixtureButton"
    @account-click="showAccountStage"
    @start-real-scan="handleRealScan"
    @simulate-scan="handleFixtureScan"
  />

  <DingTalkBindingPanel
    v-else-if="stage === 'binding' && scannedIdentity"
    v-model="bindingForm"
    :identity="scannedIdentity"
    :rules="bindingRules"
    :loading="bindingLoading"
    :error-message="bindingErrorMessage"
    @submit="handleBindingSubmit"
  />

  <BindingSuccessPanel
    v-else-if="stage === 'success'"
    :has-system-token="successHasSystemToken"
    @back-account="showAccountStage"
  />
</template>

<script setup name="Login" lang="ts">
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
  void account.initialize();
  void preload.preloadAll();
  runWhenBrowserIdle(() => {
    void scan.prewarmScan().catch(() => undefined);
  });
});
</script>

<style scoped>
.login-loading {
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
