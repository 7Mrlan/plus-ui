<template>
  <div class="login-page account-login-page">
    <div class="account-shell">
      <section class="account-hero" aria-label="统一身份认证介绍">
        <img class="hero-background" :src="loginHeroArtwork" alt="" />
        <div class="hero-copy">
          <h1>恒翼能全域统一身份认证中心</h1>
          <p class="hero-slogan">安全 · 高效 · 便捷</p>
          <p class="hero-subtitle">一站式身份认证与访问平台</p>
          <div class="hero-tags">
            <span>OAuth2.0</span>
            <span>SSO</span>
            <span>安全认证</span>
          </div>
        </div>
      </section>

      <section class="account-card" :class="{ 'is-custom-panel': rightPanelMode === 'custom' }" aria-label="域账户登录">
        <div class="language-corner">
          <LoginLanguageSelect />
        </div>

        <slot v-if="rightPanelMode === 'custom'" name="right-panel"></slot>

        <el-form v-else ref="formRef" :model="modelValue" :rules="rules" class="account-form">
          <h2 class="account-title">域账户登录</h2>

          <el-form-item prop="username">
            <el-input
              v-model="username"
              type="text"
              size="large"
              autocomplete="off"
              name="domainLoginUsername"
              placeholder="请输入工号/邮箱/手机号"
              @keyup.enter="submit"
            >
              <template #prefix><svg-icon icon-class="user" class="input-icon" /></template>
            </el-input>
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="password"
              type="password"
              size="large"
              autocomplete="new-password"
              name="domainLoginPassword"
              placeholder="请输入密码"
              show-password
              @keyup.enter="submit"
            >
              <template #prefix><svg-icon icon-class="password" class="input-icon" /></template>
            </el-input>
          </el-form-item>

          <el-form-item v-if="captchaEnabled" prop="code" class="captcha-item">
            <div class="captcha-row">
              <el-input
                v-model="code"
                type="text"
                size="large"
                autocomplete="off"
                name="domainLoginCaptcha"
                :placeholder="$t('login.code')"
                @keyup.enter="submit"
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
            <el-checkbox v-model="rememberMe">记住我</el-checkbox>
            <span class="forgot-link">忘记密码?</span>
          </div>

          <el-button :loading="loading" size="large" type="primary" class="submit-button" @click.prevent="submit">
            <span v-if="!loading">登录</span>
            <span v-else>{{ $t('login.logging') }}</span>
          </el-button>

          <div class="other-login">
            <div class="divider">
              <span></span>
              <strong>其他登录方式</strong>
              <span></span>
            </div>
            <button type="button" class="dingtalk-entry" @click="$emit('dingtalk-click')">
              <span class="entry-icon"><img :src="dingtalkIcon" alt="" /></span>
              <span>钉钉</span>
            </button>
          </div>

          <p class="agreement">
            登录即代表同意
            <a href="#" class="agreement-link" @click.prevent>《用户协议》</a>
            和
            <a href="#" class="agreement-link" @click.prevent>《隐私政策》</a>
          </p>
        </el-form>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LoginData } from '@/api/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import loginHeroArtwork from '@/assets/login/image.png@3x.png';
import LoginLanguageSelect from './LoginLanguageSelect.vue';

const props = defineProps<{
  modelValue: LoginData;
  rules: ElFormRules;
  loading: boolean;
  codeUrl: string;
  captchaEnabled: boolean;
  rightPanelMode?: 'account' | 'custom';
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: LoginData): void;
  (e: 'submit'): void;
  (e: 'refresh-code'): void;
  (e: 'dingtalk-click'): void;
}>();

const formRef = ref<ElFormInstance>();

const username = computed<string>({
  get: () => props.modelValue.username ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, username: value })
});

const password = computed<string>({
  get: () => props.modelValue.password ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, password: value })
});

const code = computed<string>({
  get: () => props.modelValue.code ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, code: value })
});

const rememberMe = computed<boolean>({
  get: () => Boolean(props.modelValue.rememberMe),
  set: value => emit('update:modelValue', { ...props.modelValue, rememberMe: value })
});

const submit = (): void => {
  void formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit('submit');
      return;
    }
    ElMessage.warning('请先完成必填项');
  });
};
</script>

<style lang="scss" scoped>
.login-page {
  --hero-background-offset-y: clamp(46px, 3.65vw, 78px);

  width: 100%;
  min-height: 100vh;
  height: 100vh;
  display: flex;
  align-items: stretch;
  justify-content: center;
  overflow: hidden;
  background: #fff;
}

.account-shell {
  width: 100%;
  height: 100vh;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 52.083333%) minmax(0, 47.916667%);
  align-items: stretch;
  overflow: hidden;
  background: #fff;
}

.account-hero {
  position: relative;
  min-height: 0;
  padding: clamp(80px, 5.94vw, 134px) clamp(70px, 5.21vw, 116px);
  overflow: hidden;
  color: #fff;
  background: #006ce8;
}

.hero-background {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center calc(100% + var(--hero-background-offset-y));
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.hero-copy h1 {
  margin: 0 0 clamp(36px, 2.6vw, 58px);
  font-size: clamp(34px, 2.4vw, 54px);
  line-height: 1.18;
  font-weight: 700;
  letter-spacing: 0;
}

.hero-slogan {
  margin: 0;
  font-size: clamp(20px, 1.46vw, 32px);
  line-height: 1.45;
}

.hero-subtitle {
  margin: 0;
  font-size: clamp(19px, 1.35vw, 30px);
  line-height: 1.45;
}

.hero-tags {
  margin-top: clamp(34px, 2.92vw, 65px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(12px, 2vh, 20px);
}

.hero-tags span {
  min-width: clamp(92px, 7vw, 120px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: clamp(8px, 1.2vh, 12px) clamp(16px, 1.8vw, 24px);
  border-radius: 999px;
  font-size: clamp(16px, 1.4vw, 24px);
  background: rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}

.account-card {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: clamp(34px, 6.5vh, 78px) clamp(38px, 4vw, 72px);
  border-radius: 22px 0 0 22px;
  background: #fff;
}

.account-card.is-custom-panel {
  align-items: flex-start;
}

.account-card.is-custom-panel :deep(.scan-page) {
  align-items: flex-start;
}

.language-corner {
  position: absolute;
  top: clamp(18px, 2.2vh, 28px);
  right: clamp(20px, 2.4vw, 34px);
}

.account-form {
  width: min(680px, 100%);
  margin-top: clamp(0px, 1.4vh, 16px);
}

.account-title {
  width: fit-content;
  margin: 0 auto clamp(26px, 5vh, 58px);
  padding-bottom: clamp(10px, 1.5vh, 16px);
  color: #176de6;
  font-size: clamp(30px, 2.3vw, 40px);
  line-height: 1.2;
  font-weight: 700;
  border-bottom: 4px solid #176de6;
}

.account-form :deep(.el-form-item) {
  margin-bottom: clamp(18px, 2.25vh, 24px);
}

.account-form :deep(.el-input__wrapper) {
  min-height: clamp(50px, 8.15vh, 88px);
  border-radius: 8px;
  box-shadow: 0 0 0 1px #d8dce4 inset;
}

.account-form :deep(.el-input__inner) {
  font-size: clamp(16px, 1.2vw, 22px);
}

.account-form :deep(.el-input__inner:-webkit-autofill),
.account-form :deep(.el-input__inner:-webkit-autofill:hover),
.account-form :deep(.el-input__inner:-webkit-autofill:focus) {
  box-shadow: 0 0 0 1000px #fff inset;
  -webkit-text-fill-color: #303133;
  transition: background-color 9999s ease-out;
}

.input-icon {
  width: clamp(18px, 1.4vw, 24px);
  height: clamp(18px, 1.4vw, 24px);
  color: #7b7f86;
}

.captcha-item {
  margin-top: clamp(-14px, -1.2vh, -6px);
}

.captcha-row {
  width: 100%;
  display: flex;
  gap: clamp(10px, 1vw, 14px);
}

.captcha-row .el-input {
  flex: 1 1 auto;
}

.captcha-image-button {
  flex: 0 0 clamp(122px, 9vw, 148px);
  height: clamp(50px, 8.15vh, 88px);
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid #d8dce4;
  border-radius: 8px;
  background: #fff;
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
  margin: clamp(-8px, -0.7vh, -4px) 0 clamp(22px, 3.6vh, 40px);
  color: #2d2f33;
  font-size: clamp(16px, 1.2vw, 22px);
}

.forgot-link {
  color: #176de6;
}

.account-form :deep(.el-checkbox__label) {
  font-size: clamp(16px, 1.2vw, 22px);
}

.submit-button {
  width: 100%;
  height: clamp(58px, 8.15vh, 88px);
  border-radius: 8px;
  font-size: clamp(22px, 1.9vw, 32px);
  font-weight: 700;
  background: #176de6;
  border-color: #176de6;
}

.other-login {
  margin-top: clamp(22px, 4vh, 42px);
  text-align: center;
}

.divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(16px, 2vw, 28px);
  color: #333840;
  font-size: clamp(16px, 1.3vw, 24px);
}

.divider span {
  width: clamp(70px, 7vw, 96px);
  height: 1px;
  background: #d9dde6;
}

.dingtalk-entry {
  margin-top: clamp(18px, 3vh, 32px);
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(8px, 1.4vh, 12px);
  color: #333840;
  font-size: clamp(16px, 1.2vw, 22px);
  border: 0;
  background: transparent;
  cursor: pointer;
}

.entry-icon {
  width: clamp(58px, 6.5vh, 82px);
  height: clamp(58px, 6.5vh, 82px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid #d8dce4;
  background: #fff;
}

.entry-icon img {
  width: clamp(30px, 3.6vh, 42px);
  height: clamp(30px, 3.6vh, 42px);
}

.agreement {
  margin: clamp(24px, 5vh, 70px) 0 0;
  color: #2d2f33;
  font-size: clamp(15px, 1.15vw, 22px);
  text-align: center;
}

.agreement-link {
  color: #176de6;
  text-decoration: none;
}

.agreement-link:hover {
  color: #0f5fd2;
  text-decoration: underline;
}

@media (max-width: 960px) {
  .login-page {
    height: 100vh;
    overflow: hidden;
    background: #fff;
  }

  .login-page {
    padding: 0;
  }

  .account-shell {
    height: 100vh;
    grid-template-columns: 1fr;
    grid-template-rows: clamp(220px, 36vh, 320px) minmax(0, 1fr);
    overflow: hidden;
    background: #fff;
  }

  .account-hero {
    --hero-background-offset-y: clamp(300px, 52vw, 380px);

    min-height: 0;
    padding: 34px 36px;
  }

  .hero-copy h1 {
    max-width: 100%;
    font-size: clamp(28px, 5.4vw, 36px);
    white-space: nowrap;
  }

  .hero-slogan {
    font-size: clamp(18px, 4vw, 24px);
  }

  .hero-subtitle {
    font-size: clamp(17px, 3.8vw, 22px);
  }

  .hero-tags {
    margin-top: clamp(26px, 5vw, 36px);
    flex-direction: row;
    flex-wrap: wrap;
    gap: 12px;
  }

  .hero-tags span {
    min-width: auto;
    padding: 7px 14px;
    font-size: 15px;
  }

  .account-card {
    align-items: flex-start;
    width: 100%;
    min-width: 0;
    min-height: 0;
    padding: 28px 28px 32px;
    overflow-x: hidden;
    overflow-y: auto;
    border-radius: 0;
    background: #fff;
  }

  .account-form {
    width: min(680px, 100%);
    margin: 0 auto;
  }

  .account-title {
    margin-bottom: 28px;
    font-size: 30px;
  }

  .account-form :deep(.el-form-item) {
    margin-bottom: 20px;
  }

  .captcha-row {
    min-width: 0;
  }

  .captcha-image-button {
    flex-basis: clamp(120px, 19vw, 132px);
  }

  .other-login {
    margin-top: 24px;
  }

  .agreement {
    margin-top: 28px;
  }
}

@media (max-width: 640px) {
  .login-page,
  .account-shell {
    height: auto;
    min-height: 100vh;
    overflow-y: auto;
    background: #fff;
  }

  .account-hero {
    display: none;
  }

  .account-card {
    align-items: flex-start;
    min-height: 100vh;
    padding: 68px 18px 24px;
    overflow-y: auto;
    border-radius: 0;
    background: #fff;
  }

  .account-title {
    font-size: 30px;
  }

  .account-form :deep(.el-input__inner),
  .form-meta,
  .divider,
  .agreement {
    font-size: 16px;
  }

  .submit-button {
    height: 58px;
    font-size: 22px;
  }

  .captcha-row {
    gap: 8px;
  }

  .captcha-image-button {
    flex-basis: 112px;
  }
}
</style>
