<template>
  <AccountLoginPanel
    v-if="stage === 'account'"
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
    :error-message="scanErrorMessage"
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
    :fixture-mode="bindingMode === 'fixture'"
    @submit="handleBindingSubmit"
  />

  <BindingSuccessPanel v-else :has-system-token="successHasSystemToken" @back-account="showAccountStage" />

  <div class="el-login-footer">
    <span>Copyright © 2018-{{ currentYear }} YZL All Rights Reserved.</span>
  </div>
</template>

<script setup name="Login" lang="ts">
import type { DingTalkBindOutcome, DingTalkIdentity, DingTalkLoginOutcome } from '@/api/oauth/types';
import { useUserStore } from '@/store/modules/user';
import AccountLoginPanel from './login/components/AccountLoginPanel.vue';
import BindingSuccessPanel from './login/components/BindingSuccessPanel.vue';
import DingTalkBindingPanel from './login/components/DingTalkBindingPanel.vue';
import DingTalkScanPanel from './login/components/DingTalkScanPanel.vue';
import { useAccountLogin } from './login/composables/useAccountLogin';
import { useDingTalkBinding } from './login/composables/useDingTalkBinding';
import { useDingTalkScan } from './login/composables/useDingTalkScan';
import type { BindingMode, DomainBindingForm, LoginStage } from './login/types';

const currentYear = new Date().getFullYear();
const scanContainerId = 'dingtalk-qr-container';
const account = useAccountLogin();
const scan = useDingTalkScan(scanContainerId, 300);
const binding = useDingTalkBinding();
const userStore = useUserStore();
const {
  loginForm,
  loginRules,
  codeUrl,
  captchaEnabled,
  loading: accountLoading,
  getCode,
  updateLoginForm
} = account;
const { status: scanStatus, errorMessage: scanErrorMessage } = scan;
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

const showAccountStage = (): void => {
  scan.resetScan();
  stage.value = 'account';
};

const showScanStage = (): void => {
  scan.resetScan();
  stage.value = 'scan';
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
    ElMessage.error(error instanceof Error ? error.message : String(error));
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
});
</script>

<style lang="scss" scoped>
.el-login-footer {
  height: 40px;
  line-height: 40px;
  position: fixed;
  bottom: 0;
  width: 100%;
  text-align: center;
  color: rgba(48, 49, 51, 0.58);
  font-size: 12px;
  letter-spacing: 0.08em;
}
</style>
