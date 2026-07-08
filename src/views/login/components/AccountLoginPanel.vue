<template>
  <div class="login-page account-login-page">
    <div class="account-shell">
      <section class="account-hero" :aria-label="$t('app.auth.accountHeroAria')">
        <picture>
          <source :srcset="loginHeroArtworkWebp" type="image/webp" />
          <img class="hero-background" :src="loginHeroArtworkPng" width="1326" height="1187" fetchpriority="high" decoding="async" alt="" />
        </picture>
        <div class="hero-copy">
          <p class="hero-kicker">{{ $t('app.auth.heroKicker') }}</p>
          <h1>{{ $t('app.auth.heroTitle') }}</h1>
          <p class="hero-subtitle">{{ $t('app.auth.heroSubtitle') }}</p>
          <dl class="hero-metrics">
            <div>
              <dt>{{ $t('app.auth.metricOAuthTitle') }}</dt>
              <dd>{{ $t('app.auth.metricOAuth') }}</dd>
            </div>
            <div>
              <dt>{{ $t('app.auth.metricSSOTitle') }}</dt>
              <dd>{{ $t('app.auth.metricSSO') }}</dd>
            </div>
            <div>
              <dt>{{ $t('app.auth.metricSecurityTitle') }}</dt>
              <dd>{{ $t('app.auth.metricSecurity') }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section
        class="account-card"
        :class="{ 'is-custom-panel': rightPanelMode === 'custom' }"
        :aria-label="$t('app.auth.accountCardAria')"
      >
        <div class="language-corner">
          <LoginLanguageSelect />
        </div>

        <slot v-if="rightPanelMode === 'custom'" name="right-panel"></slot>

        <el-form
          v-else
          ref="formRef"
          :model="modelValue"
          :rules="rules"
          class="account-form"
          hide-required-asterisk
          autocomplete="on"
          @submit.prevent="submit"
        >
          <div class="panel-heading">
            <span>{{ $t('app.auth.accountPanelKicker') }}</span>
            <h2>{{ $t('app.auth.accountPanelTitle') }}</h2>
            <p>{{ $t('app.auth.accountPanelDescription') }}</p>
          </div>

          <el-form-item prop="username">
            <label class="field-label" for="domain-login-username">{{ $t('app.auth.accountLabel') }}</label>
            <el-input
              id="domain-login-username"
              ref="usernameInputRef"
              v-model="username"
              type="text"
              size="large"
              autocomplete="username"
              name="username"
              :placeholder="$t('app.auth.accountPlaceholder')"
            >
              <template #prefix><svg-icon icon-class="user" class="input-icon" /></template>
            </el-input>
          </el-form-item>

          <el-form-item prop="password">
            <label class="field-label" for="domain-login-password">{{ $t('app.auth.passwordLabel') }}</label>
            <el-input
              id="domain-login-password"
              ref="passwordInputRef"
              v-model="password"
              type="password"
              size="large"
              autocomplete="current-password"
              name="password"
              :placeholder="$t('app.auth.passwordPlaceholder')"
              show-password
            >
              <template #prefix><svg-icon icon-class="password" class="input-icon" /></template>
            </el-input>
          </el-form-item>

          <el-form-item v-if="captchaEnabled" prop="code" class="captcha-item">
            <label class="field-label" for="domain-login-captcha">{{ $t('app.auth.captchaLabel') }}</label>
            <div class="captcha-row">
              <el-input
                id="domain-login-captcha"
                v-model="code"
                type="text"
                size="large"
                autocomplete="off"
                name="domainLoginCaptcha"
                :placeholder="$t('login.code')"
              >
                <template #prefix><svg-icon icon-class="validCode" class="input-icon" /></template>
              </el-input>
              <button
                type="button"
                class="captcha-image-button"
                :title="$t('login.refreshCode')"
                :aria-label="$t('login.refreshCode')"
                @click="$emit('refresh-code')"
              >
                <img v-if="codeUrl" :src="codeUrl" class="captcha-image" alt="" />
              </button>
            </div>
          </el-form-item>

          <div class="form-meta">
            <el-checkbox v-model="rememberMe">{{ $t('app.auth.rememberMe') }}</el-checkbox>
            <button type="button" class="forgot-link" @click="openPasswordGuideDialog">
              {{ $t('app.auth.forgotPassword') }}
            </button>
          </div>

          <el-button :loading="loading" size="large" type="primary" native-type="submit" class="submit-button">
            <span v-if="!loading">{{ $t('app.auth.login') }}</span>
            <span v-else>{{ $t('login.logging') }}</span>
          </el-button>

          <div class="other-login">
            <div class="divider">
              <span></span>
              <strong>{{ $t('app.auth.otherLogin') }}</strong>
              <span></span>
            </div>
            <button type="button" class="dingtalk-entry" @click="$emit('dingtalk-click')">
              <span class="entry-icon"><img :src="dingtalkIcon" alt="" /></span>
              <span>{{ $t('app.auth.dingtalkLogin') }}</span>
            </button>
          </div>

          <p class="agreement">
            {{ $t('app.auth.agreementPrefix') }}
            <a href="#" class="agreement-link" @click.prevent>{{ $t('app.auth.userAgreement') }}</a>
            {{ $t('app.auth.agreementJoiner') }}
            <a href="#" class="agreement-link" @click.prevent>{{ $t('app.auth.privacyPolicy') }}</a>
          </p>
        </el-form>
      </section>
    </div>
    <PasswordResetGuideDialog v-model="passwordGuideVisible" />
  </div>
</template>

<script setup lang="ts">
import type { LoginData } from '@/api/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import loginHeroArtworkPng from '@/assets/login/login.png';
import loginHeroArtworkWebp from '@/assets/login/login.webp';
import { useAppI18n } from '@/utils/i18n';
import LoginLanguageSelect from './LoginLanguageSelect.vue';
import PasswordResetGuideDialog from './PasswordResetGuideDialog.vue';

const props = defineProps<{
  /** 账号登录表单值，由父级持有，组件只通过 update:modelValue 回写输入变化。 */
  modelValue: LoginData;
  /** Element Plus 表单校验规则，父级负责按当前登录模式和 i18n 构造。 */
  rules: ElFormRules;
  /** 登录提交加载态，防止重复点击并切换按钮文案。 */
  loading: boolean;
  /** 验证码图片地址，父级通过验证码接口刷新，组件只负责展示和触发刷新事件。 */
  codeUrl: string;
  /** 是否显示验证码输入框，取决于后端 captchaEnabled 配置。 */
  captchaEnabled: boolean;
  /** 右侧面板模式，custom 用于钉钉扫码或授权确认接管默认账号表单区域。 */
  rightPanelMode?: 'account' | 'custom';
}>();

const emit = defineEmits<{
  /** 表单字段变化时回写完整 LoginData，避免拆分字段导致 uuid/rememberMe 丢失。 */
  (e: 'update:modelValue', value: LoginData): void;
  /** 表单校验通过后触发真实登录请求。 */
  (e: 'submit'): void;
  /** 用户点击验证码图片时触发，父级负责重新请求验证码。 */
  (e: 'refresh-code'): void;
  /** 用户选择钉钉登录入口时触发，父级切换到扫码流程。 */
  (e: 'dingtalk-click'): void;
}>();

// 表单实例只用于校验、重置和滚动到错误项，不承载业务表单数据。
const formRef = ref<ElFormInstance>();
const usernameInputRef = ref<ElInputInstance>();
const passwordInputRef = ref<ElInputInstance>();
const { t } = useAppI18n();
// 忘记密码弹窗只承载本地图文指引，不影响账号登录表单数据。
const passwordGuideVisible = ref<boolean>(false);

const username = computed<string>({
  get: () => props.modelValue.username ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, username: value })
});

const password = computed<string>({
  get: () => props.modelValue.password ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, password: value })
});

/** 验证码输入只同步表单 code，uuid 由父级验证码接口维护，避免组件混入请求状态。 */
const code = computed<string>({
  get: () => props.modelValue.code ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, code: value })
});

const rememberMe = computed<boolean>({
  get: () => Boolean(props.modelValue.rememberMe),
  set: value => emit('update:modelValue', { ...props.modelValue, rememberMe: value })
});

/** 打开 ITAD 自助重置密码指引弹窗。 */
const openPasswordGuideDialog = (): void => {
  passwordGuideVisible.value = true;
};

/** 读取 Element Plus 内部原生 input 值，用于捕获密码管理器未触发 v-model 的自动填充。 */
const readNativeInputValue = (inputRef: ElInputInstance | undefined): string | undefined => {
  return inputRef?.input?.value;
};

/** 提交前同步浏览器密码管理器自动填充但未触发 input 事件的原生输入值。 */
const synchronizeBrowserCredentialValues = (): void => {
  const nativeUsername = readNativeInputValue(usernameInputRef.value);
  const nativePassword = readNativeInputValue(passwordInputRef.value);
  const nextValue: LoginData = { ...props.modelValue };
  let changed = false;

  if (nativeUsername !== undefined && nativeUsername !== nextValue.username) {
    nextValue.username = nativeUsername;
    changed = true;
  }
  if (nativePassword !== undefined && nativePassword !== nextValue.password) {
    nextValue.password = nativePassword;
    changed = true;
  }
  if (changed) {
    emit('update:modelValue', nextValue);
  }
};

/** 提交账号表单；校验前先同步浏览器自动填充值，避免用户看到已填但表单仍为空。 */
const submit = async (): Promise<void> => {
  synchronizeBrowserCredentialValues();
  await nextTick();
  // v-model 同步发生在 nextTick 后，表单校验必须等待父级 modelValue 更新完成。
  const valid = await formRef.value?.validate().catch(() => false);
  if (valid) {
    emit('submit');
    return;
  }
  ElMessage.warning(t('app.auth.requiredWarning'));
};
</script>

<style lang="scss" scoped>
@use '../styles/auth-layout' as auth;

.login-page {
  @include auth.auth-tokens;

  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  padding: clamp(18px, 2.2vw, 32px);
  display: flex;
  align-items: stretch;
  justify-content: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 24% 18%, rgba(23, 109, 230, 0.1) 0, rgba(23, 109, 230, 0) 34%),
    linear-gradient(180deg, #f8fafc 0%, var(--login-bg) 100%);
}

.account-shell {
  width: min(1680px, 100%);
  height: 100%;
  max-height: 860px;
  margin: auto;
  padding: 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 58.333333%) minmax(420px, 41.666667%);
  gap: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.76);
  border-radius: 34px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: var(--login-shadow-panel);
  backdrop-filter: blur(22px);
}

.account-hero {
  position: relative;
  min-height: 0;
  padding: clamp(34px, 4.2vw, 58px);
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  color: #fff;
  border-radius: 34px 0 0 34px;
  @include auth.artwork-background;
}

.hero-background {
  @include auth.artwork-image;
}

.hero-copy {
  position: relative;
  z-index: 1;
  width: min(560px, 92%);
  padding: 24px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 26px;
  background: linear-gradient(135deg, rgba(8, 50, 130, 0.46), rgba(4, 100, 215, 0.18));
  box-shadow: 0 24px 70px rgba(0, 33, 96, 0.28);
  backdrop-filter: blur(14px);
}

.hero-kicker {
  margin: 0 0 18px;
  color: rgba(255, 255, 255, 0.74);
  font-size: var(--login-text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-copy h1 {
  margin: 0;
  font-size: 38px;
  line-height: 1.16;
  font-weight: 800;
  letter-spacing: 0;
}

.hero-subtitle {
  width: min(420px, 100%);
  margin: 16px 0 0;
  color: rgba(255, 255, 255, 0.84);
  font-size: 17px;
  line-height: 1.7;
}

.hero-metrics {
  margin: 24px 0 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.hero-metrics div {
  min-width: 0;
  padding: 11px 13px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--login-radius-sm);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(8px);
}

.hero-metrics dt {
  margin: 0;
  color: #fff;
  font-size: var(--login-text-md);
  font-weight: 800;
  line-height: 1.2;
}

.hero-metrics dd {
  margin: 6px 0 0;
  color: rgba(255, 255, 255, 0.72);
  font-size: var(--login-text-xs);
  line-height: 1.4;
}

.account-card {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 68px clamp(38px, 4vw, 64px) 44px;
  overflow-x: hidden;
  overflow-y: auto;
  background:
    linear-gradient(180deg, rgba(247, 249, 252, 0.85) 0%, rgba(255, 255, 255, 0) 35%),
    var(--login-surface);
  border-radius: 0 34px 34px 0;
}

.account-card.is-custom-panel {
  align-items: center;
}

.account-card.is-custom-panel :deep(.scan-page) {
  align-items: center;
}

.language-corner {
  position: absolute;
  z-index: 3;
  top: 22px;
  right: clamp(22px, 2.4vw, 34px);
}

.account-form {
  width: min(432px, 100%);
  padding: 0;
}

.panel-heading {
  display: block;
  margin-bottom: 30px;
}

.panel-heading span {
  display: block;
  height: auto;
  padding: 0;
  color: var(--login-accent);
  font-size: var(--login-text-xs);
  font-weight: 700;
  letter-spacing: 0.04em;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.panel-heading h2 {
  margin: 8px 0 0;
  color: var(--login-ink);
  font-size: var(--login-title);
  line-height: 1.22;
  font-weight: 800;
  letter-spacing: 0;
}

.panel-heading p {
  margin: 10px 0 0;
  color: var(--login-muted);
  font-size: var(--login-text-md);
  line-height: 1.6;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-sm);
  font-weight: 700;
  line-height: 1.2;
}

@include auth.auth-form-controls('.account-form');

.input-icon {
  width: 18px;
  height: 18px;
  color: #7c8798;
}

.captcha-row {
  width: 100%;
  display: flex;
  gap: 10px;
}

.captcha-row .el-input {
  min-width: 0;
  flex: 1 1 auto;
}

.captcha-image-button {
  flex: 0 0 118px;
  height: var(--login-control-height);
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid var(--login-border);
  border-radius: var(--login-control-radius);
  background: var(--login-surface);
  transition:
    border-color var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease);
}

.captcha-image-button:hover {
  border-color: var(--login-border-strong);
}

.captcha-image-button:focus-visible {
  @include auth.focus-ring;
}

.captcha-image {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: -2px 0 22px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-md);
}

.forgot-link {
  padding: 0;
  color: var(--login-accent);
  font: inherit;
  line-height: 1.35;
  white-space: nowrap;
  cursor: pointer;
  border: 0;
  border-radius: 4px;
  background: transparent;
}

.forgot-link:hover,
.forgot-link:focus-visible {
  color: var(--login-accent-strong);
  text-decoration: underline;
}

.forgot-link:focus-visible {
  @include auth.focus-ring;
}

.submit-button {
  @include auth.primary-button;

  width: 100%;
  border-radius: 12px;
}

.other-login {
  margin-top: 26px;
  text-align: center;
}

.divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--login-muted);
  font-size: var(--login-text-sm);
}

.divider span {
  width: 64px;
  height: 1px;
  background: var(--login-border);
}

.dingtalk-entry {
  width: 100%;
  min-height: 46px;
  margin-top: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-md);
  font-weight: 700;
  border: 1px solid var(--login-border);
  border-radius: 12px;
  background: var(--login-surface);
  cursor: pointer;
  transition:
    border-color var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease),
    color var(--login-duration) var(--login-ease);
}

.dingtalk-entry:hover,
.dingtalk-entry:focus-visible {
  color: var(--login-accent);
  border-color: rgba(23, 109, 230, 0.42);
  box-shadow: 0 10px 24px rgba(23, 109, 230, 0.1);
  outline: 0;
}

.entry-icon {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.entry-icon img {
  width: 22px;
  height: 22px;
}

.agreement {
  margin: 24px 0 0;
  color: var(--login-muted);
  font-size: var(--login-text-sm);
  line-height: 1.7;
  text-align: center;
}

.agreement-link {
  color: var(--login-accent);
  text-decoration: none;
}

.agreement-link:hover,
.agreement-link:focus-visible {
  color: var(--login-accent-strong);
  text-decoration: underline;
  outline: 0;
}

@media (max-width: 1180px) {
  .account-shell {
    grid-template-columns: minmax(0, 52%) minmax(400px, 48%);
  }

  .account-hero {
    padding: 40px;
  }

  .hero-copy {
    width: min(460px, 92%);
  }

  .hero-copy h1 {
    font-size: 34px;
  }
}

@media (max-width: 1080px) {
  .login-page {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    overflow-y: auto;
  }

  .account-shell {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    grid-template-columns: 1fr;
    grid-template-rows: minmax(230px, 30svh) auto;
    overflow: visible;
  }

  .account-hero {
    min-height: 230px;
    padding: 24px;
    border-radius: 34px 34px 0 0;
  }

  .hero-background {
    object-position: center;
  }

  .hero-copy {
    width: min(620px, 100%);
    padding: 18px;
    border-radius: 22px;
  }

  .hero-copy h1 {
    font-size: 30px;
  }

  .hero-subtitle {
    width: min(520px, 100%);
    margin-top: 14px;
    font-size: var(--login-text-lg);
  }

  .hero-metrics {
    display: none;
  }

  .account-card {
    min-height: auto;
    padding: 70px 28px 34px;
    overflow: visible;
    border-radius: 0 0 34px 34px;
  }
}

@media (max-width: 640px) {
  .login-page {
    padding: 0;
    background: var(--login-surface);
  }

  .account-shell {
    display: block;
    min-height: 100vh;
    min-height: 100dvh;
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .account-hero {
    display: none;
  }

  .account-card {
    min-height: 100vh;
    min-height: 100dvh;
    align-items: flex-start;
    padding: 72px 18px 28px;
  }

  .language-corner {
    top: 18px;
    right: 18px;
  }

  .account-form {
    width: 100%;
  }

  .panel-heading {
    margin-bottom: 24px;
  }

  .panel-heading h2 {
    font-size: 28px;
  }

  .captcha-row {
    gap: 8px;
  }

  .captcha-image-button {
    flex-basis: 108px;
  }

  .form-meta {
    align-items: flex-start;
    margin-bottom: 20px;
  }

  .divider span {
    width: 48px;
  }
}

@media (max-height: 760px) and (min-width: 961px) {
  .account-card {
    align-items: flex-start;
    padding-top: 64px;
  }

  .panel-heading {
    margin-bottom: 22px;
  }

  .other-login {
    margin-top: 20px;
  }

  .agreement {
    margin-top: 18px;
  }
}

@include auth.reduced-motion;
</style>
