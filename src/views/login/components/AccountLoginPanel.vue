<template>
  <div class="login-page account-login-page">
    <div class="account-shell">
      <section class="account-hero" :aria-label="$t('app.auth.accountHeroAria')">
        <button
          type="button"
          class="back-home-btn"
          @click="handleBackHome"
        >
          <el-icon class="back-home-icon"><ArrowLeft /></el-icon>
          <el-icon class="back-home-icon"><House /></el-icon>
          <span>{{ $t('app.auth.ssoAuthorize.backHome') }}</span>
        </button>
        <picture>
          <source :srcset="loginHeroArtworkWebp" type="image/webp" />
          <img
            class="hero-background"
            :src="loginHeroArtworkPng"
            width="1326"
            height="1187"
            fetchpriority="high"
            decoding="async"
            alt=""
          />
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
            <h2>{{ $t('app.auth.accountPanelTitle') }}</h2>
            <p>{{ $t('app.auth.accountPanelDescription') }}</p>
          </div>

          <el-form-item prop="username">
            <label class="field-label" for="domain-login-username">
              <span>{{ $t('app.auth.accountLabel') }}</span>
              <span class="field-label__hint">{{ $t('app.auth.accountLabelHint') }}</span>
            </label>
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

          <el-form-item prop="password" class="password-field">
            <label class="field-label" for="domain-login-password">
              <span>{{ $t('app.auth.passwordLabel') }}</span>
              <span class="field-label__hint">{{ $t('app.auth.passwordLabelHint') }}</span>
            </label>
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

          <section
            ref="puzzleContainerRef"
            class="puzzle-verification"
            :class="{ 'is-verified': puzzleVerified }"
            :aria-label="$t('app.auth.puzzleVerify.aria')"
          >
            <Vcode
              v-if="credentialsReady"
              :key="puzzleVerifyKey"
              type="inside"
              :show="true"
              :canvas-width="puzzleCanvasWidth"
              :canvas-height="puzzleCanvasHeight"
              :puzzle-scale="0.86"
              :slider-size="44"
              :range="8"
              :imgs="puzzleImages"
              :success-text="$t('app.auth.puzzleVerify.successText')"
              :fail-text="$t('app.auth.puzzleVerify.failText')"
              :slider-text="$t('app.auth.puzzleVerify.sliderText')"
              class-name="login-puzzle-vcode"
              @fail="handlePuzzleFail"
              @reset="handlePuzzleReset"
              @success="handlePuzzleSuccess"
            />
            <button
              v-else
              type="button"
              class="puzzle-disabled"
              :aria-label="$t('app.auth.puzzleVerify.disabledWarning')"
              @click="promptCredentialsBeforePuzzle"
            >
              <span class="puzzle-disabled-hint">{{ $t('app.auth.puzzleVerify.disabledHint') }}</span>
              <span class="puzzle-disabled-bar">
                <span class="puzzle-disabled-thumb" aria-hidden="true">
                  <svg-icon icon-class="lock" />
                </span>
                <span class="puzzle-disabled-text">{{ $t('app.auth.puzzleVerify.disabledSliderText') }}</span>
              </span>
            </button>
          </section>

          <div class="form-meta">
            <el-checkbox v-model="rememberMe">{{ $t('app.auth.rememberMe') }}</el-checkbox>
            <button type="button" class="forgot-link" @click="openPasswordGuideDialog">
              {{ $t('app.auth.forgotPassword') }}
            </button>
          </div>

          <el-button
            :disabled="loading"
            :loading="loading"
            size="large"
            type="primary"
            native-type="submit"
            class="submit-button"
          >
            <span v-if="!loading">{{ $t('app.auth.login') }}</span>
            <span v-else>{{ $t('login.logging') }}</span>
          </el-button>

          <button
            v-if="showDingTalkLogin"
            type="button"
            class="switch-login-button"
            @click="$emit('dingtalk-click')"
          >
            <span class="entry-icon"><img :src="dingtalkIcon" alt="" /></span>
            <span>{{ $t('app.auth.accountPanelSwitchToScan') }}</span>
          </button>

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
import Vcode from 'vue3-puzzle-vcode';
import { ArrowLeft, House } from '@element-plus/icons-vue';
import type { LoginData } from '@/api/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import loginHeroArtworkPng from '@/assets/login/login.png';
import loginHeroArtworkWebp from '@/assets/login/login.webp';
import verifyImage1 from '@/assets/verify/v1.png';
import verifyImage2 from '@/assets/verify/v2.png';
import verifyImage3 from '@/assets/verify/v3.png';
import verifyImage4 from '@/assets/verify/v4.png';
import verifyImage5 from '@/assets/verify/v5.png';
import verifyImage6 from '@/assets/verify/v6.png';
import verifyImage7 from '@/assets/verify/v7.png';
import verifyImage8 from '@/assets/verify/v8.png';
import verifyImage9 from '@/assets/verify/v9.png';
import verifyImage10 from '@/assets/verify/v10.png';
import { useRouter } from 'vue-router';
import { useAppI18n } from '@/utils/i18n';
import LoginLanguageSelect from './LoginLanguageSelect.vue';
import PasswordResetGuideDialog from './PasswordResetGuideDialog.vue';

const router = useRouter();

const props = defineProps<{
  /** 账号登录表单值，由父级持有，组件只通过 update:modelValue 回写输入变化。 */
  modelValue: LoginData;
  /** Element Plus 表单校验规则，父级负责按当前登录模式和 i18n 构造。 */
  rules: ElFormRules;
  /** 登录提交加载态，防止重复点击并切换按钮文案。 */
  loading: boolean;
  /** 右侧面板模式，custom 用于钉钉扫码或授权确认接管默认账号表单区域。 */
  rightPanelMode?: 'account' | 'custom';
  /** 是否展示钉钉扫码登录入口；SSO 授权页只承载账号密码与短信验证。 */
  showDingTalkLogin: boolean;
}>();

const emit = defineEmits<{
  /** 表单字段变化时回写完整 LoginData，避免拆分字段导致 rememberMe 丢失。 */
  (e: 'update:modelValue', value: LoginData): void;
  /** 表单校验通过后触发真实登录请求。 */
  (e: 'submit'): void;
  /** 用户选择钉钉登录入口时触发，父级切换到扫码流程。 */
  (e: 'dingtalk-click'): void;
}>();

// 表单实例只用于校验、重置和滚动到错误项，不承载业务表单数据。
const formRef = ref<ElFormInstance>();
// 账号输入框引用，用于自动聚焦引导用户补全凭据。
const usernameInputRef = ref<ElInputInstance>();
// 密码输入框引用，用于自动聚焦引导用户补全凭据。
const passwordInputRef = ref<ElInputInstance>();
const { t } = useAppI18n();
const { width: viewportWidth } = useWindowSize();
// 忘记密码弹窗只承载本地图文指引，不影响账号登录表单数据。
const passwordGuideVisible = ref<boolean>(false);
// 验证区域元素尺寸用于让拼图图片和表单输入框保持同宽。
const puzzleContainerRef = ref<HTMLElement>();
const { width: puzzleContainerWidth } = useElementSize(puzzleContainerRef);
const puzzleVerified = ref<boolean>(false);
const puzzleResetVersion = ref<number>(0);
const puzzleImages: string[] = [
  verifyImage1,
  verifyImage2,
  verifyImage3,
  verifyImage4,
  verifyImage5,
  verifyImage6,
  verifyImage7,
  verifyImage8,
  verifyImage9,
  verifyImage10
];
/** 使用验证区域的实际内容宽度绘制拼图，确保与账号和密码输入框左右边界一致。 */
const puzzleCanvasWidth = computed<number>(() => {
  const viewportFallback = Math.min(432, Math.max(270, viewportWidth.value - 42));
  return Math.round(puzzleContainerWidth.value || viewportFallback);
});
/** 桌面端限制画布高度，移动端按组件默认比例缩放。 */
const puzzleCanvasHeight = computed<number>(() => Math.min(180, Math.round(puzzleCanvasWidth.value * 0.46)));
const puzzleVerifyKey = computed<string>(() =>
  [puzzleCanvasWidth.value, puzzleCanvasHeight.value, puzzleResetVersion.value].join('-')
);

const username = computed<string>({
  get: () => props.modelValue.username ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, username: value })
});

const password = computed<string>({
  get: () => props.modelValue.password ?? '',
  set: value => emit('update:modelValue', { ...props.modelValue, password: value })
});

const rememberMe = computed<boolean>({
  get: () => Boolean(props.modelValue.rememberMe),
  set: value => emit('update:modelValue', { ...props.modelValue, rememberMe: value })
});

/**
 * 当且仅当账号与密码都已填写时开放滑块验证，避免空凭据先完成拼图。
 * 仅依赖响应式 modelValue：浏览器自动填充在用户交互前不会触发 Vue 的 input 事件，
 * 因此刷新后自动填入的凭据不会自动解锁滑块（需用户点一下输入框），这是已确认可接受的取舍，
 * 换取零轮询、零 DOM 读取、零伪类检测的最简实现。
 */
const credentialsReady = computed<boolean>(() => {
  return Boolean(username.value.trim() && password.value);
});

/** 打开 ITAD 自助重置密码指引弹窗。 */
const openPasswordGuideDialog = (): void => {
  passwordGuideVisible.value = true;
};

/** 返回系统首页。 */
const handleBackHome = (): void => {
  router.push('/index');
};

/** 聚焦第一个未填写的凭据输入框，让用户能立即补全账号或密码。 */
const focusFirstEmptyCredentialField = (): void => {
  if (!username.value.trim()) {
    usernameInputRef.value?.focus();
    return;
  }
  if (!password.value) {
    passwordInputRef.value?.focus();
  }
};

/**
 * 点击禁用占位条时引导用户补全账号密码；
 * 响应式凭据已就绪（例如用户刚手动输入）时无需重复提示，占位条会随状态切换为真实滑块。
 */
const promptCredentialsBeforePuzzle = async (): Promise<void> => {
  if (credentialsReady.value) {
    return;
  }
  // 先触发表单校验以显示缺失字段，再把焦点落到首个空输入框，提示后用户可以直接修正。
  await formRef.value?.validate().catch(() => false);
  focusFirstEmptyCredentialField();
  ElMessage.warning(t('app.auth.puzzleVerify.disabledWarning'));
};

/**
 * 拼图吻合后先校验账号密码；凭据未填时撤销通过状态并刷新拼图，避免停留在“验证通过但无法登录”的卡住态。
 */
const handlePuzzleSuccess = async (): Promise<void> => {
  if (!credentialsReady.value) {
    // 拼图先于账号校验完成时不能保留通过态，否则界面会显示已验证但登录仍无法提交。
    resetPuzzleVerification();
    await promptCredentialsBeforePuzzle();
    return;
  }
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) {
    resetPuzzleVerification();
    ElMessage.warning(t('app.auth.requiredWarning'));
    return;
  }
  puzzleVerified.value = true;
  emit('submit');
};

/** 拼图位置不匹配时保持登录按钮不可用，等待组件自动刷新。 */
const handlePuzzleFail = (): void => {
  puzzleVerified.value = false;
};

/** 用户刷新拼图时撤销已经通过的本地交互状态。 */
const handlePuzzleReset = (): void => {
  puzzleVerified.value = false;
};

/** 结束当前登录尝试并重新创建拼图，确保下次预登录必须完成新的安全验证。 */
const resetPuzzleVerification = (): void => {
  puzzleVerified.value = false;
  puzzleResetVersion.value += 1;
};

defineExpose({ resetPuzzleVerification });

// 组件按挂载尺寸绘制 Canvas，视口宽度变化后重新创建拼图并撤销通过状态。
watch([puzzleCanvasWidth, puzzleCanvasHeight], () => {
  puzzleVerified.value = false;
  puzzleResetVersion.value += 1;
});

// 账号或密码变化后刷新拼图，防止旧的通过状态继续解锁新凭据。
watch([username, password], () => {
  if (!puzzleVerified.value) {
    return;
  }
  resetPuzzleVerification();
});

/** 提交账号表单；先校验凭据再检查拼图，避免空表单与已通过拼图状态互相冲突。 */
const submit = async (): Promise<void> => {
  // v-model 同步发生在 nextTick 后，表单校验必须等待父级 modelValue 更新完成。
  await nextTick();
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) {
    if (puzzleVerified.value) {
      resetPuzzleVerification();
    }
    ElMessage.warning(t('app.auth.requiredWarning'));
    return;
  }
  if (!puzzleVerified.value) {
    ElMessage.warning(t('app.auth.puzzleVerify.requiredWarning'));
    return;
  }
  emit('submit');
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

.back-home-btn {
  position: absolute;
  top: clamp(20px, 2.5vw, 32px);
  left: clamp(20px, 2.5vw, 32px);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(10px);
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.back-home-btn:hover,
.back-home-btn:focus-visible {
  background: rgba(255, 255, 255, 0.22);
  border-color: rgba(255, 255, 255, 0.6);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
  outline: 0;
}

.back-home-btn:active {
  transform: scale(0.97);
}

.back-home-icon {
  width: 16px;
  height: 16px;
  color: #fff;
  font-size: 16px;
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
  background: linear-gradient(180deg, rgba(247, 249, 252, 0.85) 0%, rgba(255, 255, 255, 0) 35%), var(--login-surface);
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

.panel-heading h2 {
  margin: 0;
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

.field-label__hint {
  margin-left: 2px;
  color: #9aa5b5;
  font-weight: 400;
}

@include auth.auth-form-controls('.account-form');

.puzzle-verification {
  position: relative;
  z-index: 0;
  margin: 10px 0 24px;
}

.puzzle-disabled {
  display: block;
  width: 100%;
  padding: 0;
  cursor: not-allowed;
  text-align: left;
  border: 0;
  background: transparent;
}

.puzzle-disabled:focus-visible {
  outline: 0;
}

.puzzle-disabled-hint {
  display: block;
  margin: 0 0 10px;
  color: var(--login-muted);
  font-size: var(--login-text-xs);
  line-height: 1.6;
}

.puzzle-disabled-bar {
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  padding: 4px 14px 4px 4px;
  color: #9aa5b5;
  font-size: var(--login-text-sm);
  line-height: 1;
  border: 1px dashed var(--login-border-strong);
  border-radius: 10px;
  background: linear-gradient(180deg, #fbfdff 0%, var(--login-surface-soft) 100%);
  box-shadow: inset 0 1px 3px rgba(15, 36, 68, 0.04);
  transition:
    border-color var(--login-duration) var(--login-ease),
    background var(--login-duration) var(--login-ease);
}

.puzzle-disabled:hover .puzzle-disabled-bar,
.puzzle-disabled:focus-visible .puzzle-disabled-bar {
  border-color: var(--login-accent);
  background: linear-gradient(180deg, #f7faff 0%, #eef4fc 100%);
}

.puzzle-disabled:focus-visible .puzzle-disabled-bar {
  outline: 0;
  box-shadow:
    inset 0 1px 3px rgba(15, 36, 68, 0.04),
    0 0 0 1px var(--login-accent),
    0 0 0 4px var(--login-focus);
}

.puzzle-disabled-thumb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-right: 12px;
  flex: none;
  color: #94a3b8;
  font-size: 15px;
  border: 1px solid var(--login-border);
  border-radius: 9px;
  background: linear-gradient(180deg, #ffffff 0%, #eef3fa 100%);
  box-shadow:
    0 1px 4px rgba(15, 36, 68, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.puzzle-disabled-text {
  flex: 1;
  min-width: 0;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.account-form :deep(.password-field) {
  margin-bottom: 22px;
}

.puzzle-verification :deep(.login-puzzle-vcode) {
  width: 100%;
  height: 44px;
}

.puzzle-verification :deep(.vue-auth-box_) {
  position: relative;
  width: 100%;
  max-width: 100%;
}

.puzzle-verification :deep(.auth-body_) {
  position: absolute;
  z-index: 2;
  bottom: calc(100% + 10px);
  left: 0;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transform: translateY(8px);
  transition:
    visibility 0s linear var(--login-duration),
    opacity var(--login-duration) var(--login-ease),
    transform var(--login-duration) var(--login-ease);
  border: 1px solid rgba(23, 109, 230, 0.12);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(25, 66, 122, 0.08);
}

.puzzle-verification :deep(.vue-auth-box_:hover .auth-body_),
.puzzle-verification :deep(.vue-auth-box_:focus-within .auth-body_),
.puzzle-verification :deep(.vue-auth-box_:has(.range-btn.isDown) .auth-body_),
.puzzle-verification :deep(.vue-auth-box_:has(.info-box_.show) .auth-body_) {
  visibility: visible;
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
  transition-delay: 0s;
}

.puzzle-verification :deep(.auth-control_) {
  position: relative;
  z-index: 3;
}

.puzzle-verification :deep(.auth-control_ .range-box) {
  margin-top: 0;
  overflow: hidden;
  border: 1px solid var(--login-border);
  border-radius: 10px;
  background: #f8fbff;
  box-shadow: none;
}

.puzzle-verification :deep(.auth-control_ .range-box .range-text) {
  color: var(--login-muted);
}

.puzzle-verification :deep(.auth-control_ .range-box .range-slider) {
  border-radius: 9px;
  background: rgba(23, 109, 230, 0.16);
}

.puzzle-verification :deep(.auth-control_ .range-box .range-slider .range-btn) {
  border-radius: 9px;
  box-shadow: 0 3px 12px rgba(23, 109, 230, 0.18);
}

.puzzle-verification.is-verified :deep(.auth-control_ .range-box) {
  border-color: rgba(26, 156, 114, 0.42);
  background: #f2fbf7;
}

.puzzle-verification.is-verified :deep(.auth-control_ .range-box .range-slider) {
  background: rgba(26, 156, 114, 0.22);
}

@media (hover: none), (pointer: coarse) {
  .puzzle-verification :deep(.login-puzzle-vcode) {
    height: auto;
  }

  .puzzle-verification :deep(.auth-body_) {
    position: relative;
    z-index: auto;
    bottom: auto;
    left: auto;
    margin-bottom: 10px;
    visibility: visible;
    opacity: 1;
    pointer-events: auto;
    transform: none;
  }
}

.input-icon {
  width: 18px;
  height: 18px;
  color: #7c8798;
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

.submit-button:disabled,
.submit-button.is-disabled {
  color: rgba(255, 255, 255, 0.86);
  cursor: not-allowed;
  border-color: transparent;
  background: #b7c4d6;
  box-shadow: none;
}

.switch-login-button {
  width: 100%;
  min-height: 44px;
  margin-top: 22px;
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

.switch-login-button:hover,
.switch-login-button:focus-visible {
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

  .form-meta {
    align-items: flex-start;
    margin-bottom: 20px;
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

  .agreement {
    margin-top: 18px;
  }
}

@include auth.reduced-motion;
</style>
