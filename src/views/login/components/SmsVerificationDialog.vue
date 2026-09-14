<template>
  <hyn-dialog
    :model-value="visible"
    :title="t('app.auth.smsVerification.aria')"
    class="sms-verification-dialog"
    width="500px"
    top="14vh"
    body-class="sms-verification-body"
    scroll-mode="none"
    :show-footer="false"
    :destroy-on-close="true"
    :close-on-click-modal="false"
    @update:model-value="visible = $event"
  >
    <section class="verification-card">
      <button
        type="button"
        class="dialog-close"
        :aria-label="t('common.close')"
        :title="t('common.close')"
        @click="visible = false"
      >
        <el-icon><Close /></el-icon>
      </button>

      <header class="verification-header">
        <div class="security-mark" aria-hidden="true">
          <svg-icon icon-class="phone" />
        </div>
        <h2>{{ t('app.auth.smsVerification.title') }}</h2>
      </header>

      <el-alert v-if="tip" class="verification-tip" type="warning" show-icon :closable="false" :title="tip" />

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="verification-form"
        hide-required-asterisk
        :validate-on-rule-change="false"
        @submit.prevent="submit"
      >
        <el-form-item prop="phoneNumber">
          <label class="field-label" for="sms-verification-phone">
            {{ t('app.auth.smsVerification.phoneNumberLabel') }}
          </label>
          <el-input
            id="sms-verification-phone"
            v-model="phoneNumber"
            size="large"
            type="tel"
            autocomplete="tel"
            name="phoneNumber"
            :disabled="checking || loading || phoneNumberReadonly"
            :placeholder="t('app.auth.smsVerification.phoneNumberPlaceholder')"
          >
            <template #prefix><svg-icon icon-class="phone" class="field-icon" /></template>
          </el-input>
        </el-form-item>

        <transition name="captcha-expand">
          <el-form-item v-if="captchaVisible" prop="code" class="captcha-form-item">
            <label class="field-label" for="sms-verification-captcha">
              {{ t('app.auth.captchaVerification.label') }}
            </label>
            <div class="captcha-row">
              <el-input
                id="sms-verification-captcha"
                ref="captchaInputRef"
                v-model="captchaCode"
                size="large"
                autocomplete="off"
                name="smsVerificationCaptcha"
                :disabled="checking || loading || sending || !captchaUrl"
                :placeholder="t('app.auth.captchaVerification.placeholder')"
                @keyup.enter="sendSmsCode"
              >
                <template #prefix><svg-icon icon-class="validCode" class="field-icon" /></template>
              </el-input>
              <button
                type="button"
                class="captcha-image-button"
                :disabled="checking || loading || sending"
                :title="t('app.auth.captchaVerification.refresh')"
                :aria-label="t('app.auth.captchaVerification.refresh')"
                @click="refreshCaptcha"
              >
                <img v-if="captchaUrl" :src="captchaUrl" class="captcha-image" alt="" />
                <span v-else class="captcha-loading">{{ t('app.auth.captchaVerification.loading') }}</span>
              </button>
            </div>
          </el-form-item>
        </transition>

        <el-form-item prop="smsCode">
          <label class="field-label" for="sms-verification-code">
            {{ t('app.auth.smsVerification.smsCodeLabel') }}
          </label>
          <div class="sms-code-row">
            <el-input
              id="sms-verification-code"
              v-model="smsCode"
              size="large"
              autocomplete="one-time-code"
              inputmode="numeric"
              name="smsCode"
              :disabled="checking || loading"
              :placeholder="t('app.auth.smsVerification.smsCodePlaceholder')"
            >
              <template #prefix><svg-icon icon-class="message" class="field-icon" /></template>
            </el-input>
            <el-button
              class="send-code-button"
              :disabled="checking || loading || sending || resendSeconds > 0 || (captchaVisible && !captchaUrl)"
              :loading="sending"
              native-type="button"
              @click="handleSendCode"
            >
              {{ sendCodeText }}
            </el-button>
          </div>
        </el-form-item>

        <el-button
          class="verification-submit"
          type="primary"
          size="large"
          native-type="submit"
          :loading="loading"
          :disabled="checking"
        >
          {{ loading ? t('app.auth.smsVerification.verifyingLogin') : t('app.auth.smsVerification.submit') }}
        </el-button>
      </el-form>
    </section>
  </hyn-dialog>
</template>

<script setup lang="ts">
import { Close } from '@element-plus/icons-vue';
import { computed, nextTick, ref, watch } from 'vue';
import { useAppI18n } from '@/utils/i18n';
import type { SmsVerificationForm } from '../types';

const props = defineProps<{
  /** 短信验证弹窗可见状态，由账号登录流程统一控制。 */
  modelValue: boolean;
  /** 当前短信验证临时表单，图形验证码会话在用户请求发送短信后才创建。 */
  form: SmsVerificationForm;
  /** `/preLogin` 要求短信验证时返回的安全提示；为空时不渲染提示区域。 */
  tip: string;
  /** 是否在当前表单中显示图形验证码。 */
  captchaVisible: boolean;
  /** 当前图形验证码图片地址。 */
  captchaUrl: string;
  /** `/preLogin` 预登录请求中的加载状态。 */
  checking: boolean;
  /** `/sms/code` 请求中的加载状态。 */
  sending: boolean;
  /** 最终 `/login` 请求中的加载状态。 */
  loading: boolean;
  /** 后端已返回手机号时锁定手机号输入，防止更换接收号码。 */
  phoneNumberReadonly: boolean;
  /** 短信验证码重发剩余秒数；大于零时禁止重复发送。 */
  resendSeconds: number;
}>();

const emit = defineEmits<{
  /** 更新弹窗可见状态；父级关闭时会清理一次性验证码会话。 */
  (e: 'update:modelValue', value: boolean): void;
  /** 回写短信验证临时表单，保持手机号、图形验证码和短信验证码为同一份状态。 */
  (e: 'update:form', value: SmsVerificationForm): void;
  /** 手机号校验通过后请求加载并显示表单内图形验证码。 */
  (e: 'request-captcha'): void;
  /** 用户点击验证码图片时请求父级刷新图片和 UUID。 */
  (e: 'refresh-captcha'): void;
  /** 手机号和图形验证码校验通过后发送短信验证码。 */
  (e: 'send-sms-code'): void;
  /** 完成手机号和短信验证码校验后提交最终登录。 */
  (e: 'submit'): void;
}>();

/** Element Plus 表单实例，仅用于校验发送短信和最终登录所需字段。 */
const formRef = ref<ElFormInstance>();
/** 图形验证码输入框实例；组件展开后自动接收键盘焦点。 */
const captchaInputRef = ref<ElInputInstance>();
const { t } = useAppI18n();

/** 将弹窗显隐统一回写给父级，父级关闭时负责清理一次性验证码状态。 */
const visible = computed<boolean>({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
});

/** 向 Element Plus 表单提供当前验证模型，字段修改仍通过 update:form 回写父级。 */
const form = computed<SmsVerificationForm>(() => props.form);

const phoneNumber = computed<string>({
  get: () => props.form.phoneNumber,
  set: value => emit('update:form', { ...props.form, phoneNumber: value })
});

/** 图形验证码输入只在用户主动发送短信后展示，UUID 始终由父级验证码接口维护。 */
const captchaCode = computed<string>({
  get: () => props.form.code,
  set: value => emit('update:form', { ...props.form, code: value })
});

/** 用户接收后输入的短信验证码。 */
const smsCode = computed<string>({
  get: () => props.form.smsCode,
  set: value => emit('update:form', { ...props.form, smsCode: value })
});

/** 图形验证码展示时清除短信验证码的旧错误并自动聚焦，保证用户先完成当前步骤。 */
watch(
  () => props.captchaVisible,
  async visible => {
    if (!visible) {
      return;
    }
    await nextTick();
    formRef.value?.clearValidate(['code', 'smsCode']);
    captchaInputRef.value?.focus();
  },
  { flush: 'post' }
);

/** 图形验证码可见时同步启用其必填校验，避免用户仅展开组件却绕过图形验证发送短信。 */
const rules = computed<ElFormRules>(() => ({
  phoneNumber: [
    {
      required: true,
      trigger: 'blur',
      message: t('app.auth.smsVerification.rules.phoneNumberRequired')
    }
  ],
  code: [
    {
      required: true,
      trigger: 'blur',
      message: t('app.auth.captchaVerification.rules.codeRequired')
    }
  ],
  smsCode: [
    {
      required: true,
      trigger: 'blur',
      message: t('app.auth.smsVerification.rules.smsCodeRequired')
    }
  ]
}));

/** 根据图形验证码展示状态、发送状态和剩余时间输出唯一的按钮文案。 */
const sendCodeText = computed<string>(() => {
  if (props.sending) {
    return t('app.auth.smsVerification.sendingCode');
  }
  if (props.resendSeconds > 0) {
    return t('app.auth.smsVerification.resendCode', { seconds: props.resendSeconds });
  }
  if (props.captchaVisible) {
    return t('app.auth.captchaVerification.submit');
  }
  return t('app.auth.smsVerification.sendCode');
});

/**
 * 首次发送仅校验手机号并展开图形验证码；用户确认图形验证码后才发送短信。
 */
const handleSendCode = async (): Promise<void> => {
  if (props.captchaVisible) {
    await sendSmsCode();
    return;
  }
  await requestCaptcha();
};

/**
 * 仅校验手机号后请求加载并显示当前表单内的图形验证码，短信验证码必须等服务端发送成功后再填写。
 */
const requestCaptcha = async (): Promise<void> => {
  // 发送前只验证手机号，避免用户尚未收到短信时被短信验证码规则阻塞。
  const valid = await formRef.value
    ?.validateField('phoneNumber')
    .then(() => true)
    .catch(() => false);
  if (!valid) {
    ElMessage.warning(t('app.auth.requiredWarning'));
    return;
  }
  emit('request-captcha');
};

/** 刷新图形验证码时同步清除当前步骤的显式错误，避免新验证码沿用旧输入的失败状态。 */
const refreshCaptcha = (): void => {
  formRef.value?.clearValidate('code');
  emit('refresh-captcha');
};

/**
 * 校验手机号和图形验证码后请求发送短信；发送成功后的倒计时和收起行为由父级统一维护。
 */
const sendSmsCode = async (): Promise<void> => {
  // 图形验证码的原生 form-item 校验只在用户确认发送时触发，组件刚展开时保持静默。
  const valid = await formRef.value
    ?.validateField(['phoneNumber', 'code'])
    .then(() => true)
    .catch(() => false);
  if (!valid) {
    ElMessage.warning(t('app.auth.requiredWarning'));
    return;
  }
  emit('send-sms-code');
};

/**
 * 校验手机号和短信验证码后交由父级执行最终登录请求。
 */
const submit = async (): Promise<void> => {
  // 图形验证码步骤未完成时不校验短信验证码，避免出现误导性的“请输入短信验证码”红色提示。
  if (props.captchaVisible && !props.form.code.trim()) {
    const captchaValid = await formRef.value
      ?.validateField('code')
      .then(() => true)
      .catch(() => false);
    if (!captchaValid) {
      await nextTick();
      captchaInputRef.value?.focus();
    }
    return;
  }

  // 最终登录必须通过完整表单校验，保证 `/login` 不会收到缺失的手机号或短信验证码。
  const valid = await formRef.value
    ?.validate()
    .then(() => true)
    .catch(() => false);
  if (!valid) {
    ElMessage.warning(t('app.auth.requiredWarning'));
    return;
  }
  emit('submit');
};
</script>

<style lang="scss" scoped>
:global(.sms-verification-dialog) {
  width: min(500px, calc(100vw - 32px)) !important;
  overflow: hidden;
  border: 1px solid rgba(219, 230, 246, 0.92);
  border-radius: 22px;
  box-shadow: 0 24px 72px rgba(13, 48, 106, 0.22);
  background: #fff;
}

:global(.sms-verification-dialog .el-dialog__header) {
  display: none;
}

:global(.sms-verification-body) {
  width: 100%;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  scrollbar-gutter: auto;
}

.verification-card {
  position: relative;
  padding: 34px;
  overflow: hidden;
  background:
    radial-gradient(circle at 100% 0%, rgba(49, 131, 246, 0.15), transparent 34%),
    linear-gradient(145deg, #fff 0%, #fbfdff 100%);
}

.verification-card::before {
  position: absolute;
  top: -125px;
  right: -98px;
  width: 225px;
  height: 225px;
  border: 1px solid rgba(42, 121, 232, 0.1);
  border-radius: 50%;
  content: '';
  pointer-events: none;
}

.dialog-close {
  position: absolute;
  z-index: 2;
  top: 18px;
  right: 18px;
  width: 32px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #75849a;
  cursor: pointer;
  border: 0;
  border-radius: 10px;
  background: #f3f7fc;
  transition:
    color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.dialog-close:hover {
  color: #184f99;
  background: #eaf3ff;
  transform: rotate(90deg);
}

.dialog-close:focus-visible,
.captcha-image-button:focus-visible {
  outline: 3px solid rgba(31, 112, 232, 0.22);
  outline-offset: 2px;
}

.verification-header {
  position: relative;
  z-index: 1;
  margin-bottom: 30px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.security-mark {
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 46px;
  color: #fff;
  border-radius: 15px;
  box-shadow: 0 12px 24px rgba(29, 105, 225, 0.24);
  background: linear-gradient(145deg, #398cff 0%, #1558d3 100%);
}

.security-mark :deep(.svg-icon) {
  width: 23px;
  height: 23px;
}

.verification-header h2 {
  margin: 0;
  color: #17253c;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.verification-tip {
  min-height: 44px;
  margin: -12px 0 24px;
  align-items: center;
  border: 1px solid #f6d89b;
  border-radius: 12px;
}

.verification-tip.el-alert--warning {
  color: #946117;
  background: #fff5dd;
}

.verification-tip.el-alert--warning :deep(.el-alert__title),
.verification-tip.el-alert--warning :deep(.el-alert__icon) {
  color: #946117;
  font-size: 13px;
  line-height: 1.5;
}

.verification-form {
  position: relative;
  z-index: 1;
}

:global(.sms-verification-dialog .verification-form .el-form-item) {
  margin-bottom: 24px;
}

:global(.sms-verification-dialog .verification-form .el-form-item__content) {
  display: block;
}

.field-label {
  min-height: 18px;
  margin-bottom: 8px;
  display: block;
  color: #344866;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
}

.verification-form :deep(.el-input__wrapper) {
  min-height: 48px;
  padding: 1px 13px;
  box-shadow: 0 0 0 1px #d9e4f2 inset;
  border-radius: 12px;
  background: #fff;
  transition:
    box-shadow 0.18s ease,
    background 0.18s ease;
}

.verification-form :deep(.el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px #2479e7 inset,
    0 0 0 4px rgba(36, 121, 231, 0.1);
}

.verification-form :deep(.el-input.is-disabled .el-input__wrapper) {
  box-shadow: 0 0 0 1px #e3eaf4 inset;
  background: #f4f7fb;
}

.field-icon {
  width: 17px;
  height: 17px;
  color: #8090a5;
}

.captcha-form-item {
  transform-origin: top center;
}

.captcha-row,
.sms-code-row {
  display: flex;
  gap: 10px;
}

.captcha-row :deep(.el-input),
.sms-code-row :deep(.el-input) {
  min-width: 0;
  flex: 1 1 auto;
}

.captcha-image-button {
  width: 122px;
  min-height: 48px;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid #d9e4f2;
  border-radius: 12px;
  background: #fff;
  transition:
    border-color 0.18s ease,
    transform 0.18s ease;
}

.captcha-image-button:hover:not(:disabled) {
  border-color: #90baef;
  transform: translateY(-1px);
}

.captcha-image-button:disabled {
  cursor: wait;
}

.captcha-image {
  width: 100%;
  height: 48px;
  display: block;
  object-fit: contain;
}

.captcha-loading {
  display: inline-block;
  color: #718198;
  font-size: 12px;
}

.send-code-button {
  width: 132px;
  min-height: 48px;
  margin: 0;
  color: #1d69cc;
  border-color: #bfd8fb;
  border-radius: 12px;
  background: #f4f9ff;
  font-weight: 700;
}

.send-code-button:hover:not(:disabled),
.send-code-button:focus-visible:not(:disabled) {
  color: #fff;
  border-color: #2678e6;
  background: #2678e6;
}

.verification-submit {
  width: 100%;
  min-height: 50px;
  margin-top: 2px;
  border: 0;
  border-radius: 13px;
  box-shadow: 0 14px 25px rgba(29, 101, 217, 0.2);
  background: linear-gradient(105deg, #2a7de9 0%, #115bd5 100%);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.verification-submit:hover:not(:disabled) {
  background: linear-gradient(105deg, #1d70dd 0%, #0e50c4 100%);
  transform: translateY(-1px);
}

.captcha-expand-enter-active,
.captcha-expand-leave-active {
  overflow: hidden;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.captcha-expand-enter-from,
.captcha-expand-leave-to {
  opacity: 0;
  transform: translateY(-8px) scaleY(0.92);
}

@media (max-width: 520px) {
  .verification-card {
    padding: 28px 20px 24px;
  }

  .verification-header {
    margin-bottom: 26px;
  }

  .verification-header h2 {
    font-size: 23px;
  }

  .captcha-image-button,
  .send-code-button {
    width: 116px;
  }
}
</style>
