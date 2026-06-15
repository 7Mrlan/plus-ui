<template>
  <div class="login-page account-login-page">
    <div class="account-shell">
      <section class="account-hero" aria-label="统一身份认证介绍">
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
        <img class="hero-illustration" :src="securityIllustration" alt="" />
      </section>

      <section class="account-card" aria-label="域账户登录">
        <div class="language-corner">
          <lang-select />
        </div>

        <el-form ref="formRef" :model="modelValue" :rules="rules" class="account-form">
          <h2 class="account-title">域账户登录</h2>

          <el-form-item prop="username">
            <el-input
              v-model="username"
              type="text"
              size="large"
              auto-complete="off"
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
              auto-complete="off"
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
                auto-complete="off"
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

          <p class="agreement">登录即代表同意《用户协议》和《隐私政策》</p>
        </el-form>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LoginData } from '@/api/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import securityIllustration from '@/assets/login/login-security-illustration.png';

const props = defineProps<{
  modelValue: LoginData;
  rules: ElFormRules;
  loading: boolean;
  codeUrl: string;
  captchaEnabled: boolean;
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
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px 88px;
  background: #f7fbff;
}

.account-shell {
  width: min(1720px, 100%);
  min-height: min(860px, calc(100vh - 128px));
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(520px, 720px);
  align-items: stretch;
  overflow: hidden;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 24px 70px rgba(34, 83, 148, 0.12);
}

.account-hero {
  position: relative;
  min-height: 720px;
  padding: 82px 72px;
  overflow: hidden;
  color: #fff;
  background:
    radial-gradient(circle at 72% 44%, rgba(79, 190, 255, 0.32), transparent 28%),
    linear-gradient(135deg, #0066e8 0%, #0785ff 48%, #0064da 100%);
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.hero-copy h1 {
  margin: 0 0 44px;
  font-size: clamp(38px, 4vw, 56px);
  line-height: 1.18;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.hero-slogan,
.hero-subtitle {
  margin: 0;
  font-size: clamp(24px, 2.2vw, 34px);
  line-height: 1.55;
}

.hero-tags {
  margin-top: 58px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
}

.hero-tags span {
  min-width: 120px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 24px;
  background: rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}

.hero-illustration {
  position: absolute;
  right: -8%;
  bottom: -10%;
  width: min(78%, 780px);
  max-height: 76%;
  object-fit: contain;
  filter: drop-shadow(0 28px 42px rgba(0, 61, 158, 0.28));
}

.account-card {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 78px 72px;
  background: #fff;
}

.language-corner {
  position: absolute;
  top: 22px;
  right: 28px;
  width: 104px;
  height: 34px;
  color: #303133;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.account-form {
  width: min(680px, 100%);
}

.account-title {
  width: fit-content;
  margin: 0 auto 58px;
  padding-bottom: 16px;
  color: #176de6;
  font-size: 40px;
  line-height: 1.2;
  font-weight: 700;
  border-bottom: 4px solid #176de6;
}

.account-form :deep(.el-form-item) {
  margin-bottom: 38px;
}

.account-form :deep(.el-input__wrapper) {
  min-height: 60px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px #d8dce4 inset;
}

.account-form :deep(.el-input__inner) {
  font-size: 22px;
}

.input-icon {
  width: 24px;
  height: 24px;
  color: #7b7f86;
}

.captcha-item {
  margin-top: -14px;
}

.captcha-row {
  width: 100%;
  display: flex;
  gap: 14px;
}

.captcha-row .el-input {
  flex: 1 1 auto;
}

.captcha-image-button {
  flex: 0 0 132px;
  height: 60px;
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
  object-fit: cover;
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -10px 0 34px;
  color: #2d2f33;
  font-size: 22px;
}

.forgot-link {
  color: #176de6;
}

.submit-button {
  width: 100%;
  height: 88px;
  border-radius: 8px;
  font-size: 32px;
  font-weight: 700;
  background: #176de6;
  border-color: #176de6;
}

.other-login {
  margin-top: 42px;
  text-align: center;
}

.divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 28px;
  color: #333840;
  font-size: 24px;
  font-weight: 400;
}

.divider span {
  width: 96px;
  height: 1px;
  background: #d9dde6;
}

.dingtalk-entry {
  margin-top: 32px;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #333840;
  font-size: 22px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.entry-icon {
  width: 82px;
  height: 82px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid #d8dce4;
  background: #fff;
}

.entry-icon img {
  width: 42px;
  height: 42px;
}

.agreement {
  margin: 70px 0 0;
  color: #2d2f33;
  font-size: 22px;
  text-align: center;
}

@media (max-width: 960px) {
  .login-page {
    padding: 24px 14px 80px;
  }

  .account-shell {
    grid-template-columns: 1fr;
  }

  .account-hero {
    min-height: 360px;
    padding: 42px 36px;
  }

  .hero-tags {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .hero-illustration {
    width: 50%;
  }

  .account-card {
    padding: 72px 28px 44px;
  }
}

@media (max-width: 640px) {
  .account-hero {
    display: none;
  }

  .account-card {
    padding: 72px 18px 30px;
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
}
</style>
