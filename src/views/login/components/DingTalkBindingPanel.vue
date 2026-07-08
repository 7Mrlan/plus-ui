<template>
  <div class="binding-page">
    <div class="binding-shell">
      <section class="binding-art" :aria-label="$t('app.auth.binding.artAria')">
        <picture>
          <source :srcset="bindingArtworkWebp" type="image/webp" />
          <img :src="bindingArtworkPng" width="1326" height="1187" decoding="async" alt="" />
        </picture>
        <div class="binding-art-copy">
          <span>{{ $t('app.auth.binding.artKicker') }}</span>
          <h1>{{ $t('app.auth.binding.artTitle') }}</h1>
          <p>{{ $t('app.auth.binding.artSubtitle') }}</p>
        </div>
      </section>

      <section class="binding-content" :aria-label="$t('app.auth.binding.contentAria')">
        <div class="language-corner">
          <LoginLanguageSelect />
        </div>

        <div class="binding-panel">
          <div class="panel-heading">
            <span>{{ $t('app.auth.binding.panelKicker') }}</span>
            <h2>{{ $t('app.auth.binding.panelTitle') }}</h2>
            <p>{{ $t('app.auth.binding.panelDescription') }}</p>
          </div>

          <article class="identity-card">
            <div class="avatar-wrap">
              <img v-if="identity.avatar" :src="identity.avatar" alt="" />
              <span v-else>{{ identity.dingTalkUsername.slice(0, 1) }}</span>
              <i><img :src="dingtalkIcon" alt="" /></i>
            </div>
            <div class="identity-main">
              <strong>{{ identity.dingTalkUsername }}</strong>
              <p>{{ primaryIdentityText }}</p>
              <small v-if="secondaryIdentityText">{{ secondaryIdentityText }}</small>
            </div>
            <span class="identity-status">{{ $t('app.auth.binding.pending') }}</span>
          </article>

          <el-form ref="formRef" :model="modelValue" :rules="rules" class="binding-form" hide-required-asterisk>
            <el-form-item prop="username">
              <label class="field-label" for="domain-binding-username">{{ $t('app.auth.binding.domainAccountLabel') }}</label>
              <el-input
                id="domain-binding-username"
                v-model="username"
                size="large"
                type="text"
                autocomplete="username"
                name="domainBindingUsername"
                :placeholder="$t('app.auth.accountPlaceholder')"
                @keyup.enter="submit"
              >
                <template #prefix><svg-icon icon-class="user" class="input-icon" /></template>
              </el-input>
            </el-form-item>

            <el-form-item prop="password">
              <label class="field-label" for="domain-binding-password">{{ $t('app.auth.passwordLabel') }}</label>
              <el-input
                id="domain-binding-password"
                v-model="password"
                size="large"
                type="password"
                autocomplete="current-password"
                name="domainBindingPassword"
                :placeholder="$t('app.auth.passwordPlaceholder')"
                show-password
                @keyup.enter="submit"
              >
                <template #prefix><svg-icon icon-class="password" class="input-icon" /></template>
              </el-input>
            </el-form-item>

            <div class="form-meta">
              <el-checkbox v-model="rememberMe">{{ $t('app.auth.rememberMe') }}</el-checkbox>
              <button type="button" class="forgot-link" @click="openPasswordGuideDialog">
                {{ $t('app.auth.forgotPassword') }}
              </button>
            </div>

            <el-button type="primary" size="large" class="bind-button" :loading="loading" @click.prevent="submit">
              {{ $t('app.auth.binding.bind') }}
            </el-button>

            <el-alert
              class="bind-tip"
              type="info"
              show-icon
              :closable="false"
              :title="$t('app.auth.binding.successTip')"
            />
            <el-alert v-if="errorMessage" class="bind-tip" type="error" show-icon :closable="false" :title="errorMessage" />
          </el-form>
        </div>
      </section>
    </div>
    <PasswordResetGuideDialog v-model="passwordGuideVisible" />
  </div>
</template>

<script setup lang="ts">
import type { DingTalkIdentity } from '@/api/oauth/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import bindingArtworkPng from '@/assets/login/login.png';
import bindingArtworkWebp from '@/assets/login/login.webp';
import { useAppI18n } from '@/utils/i18n';
import type { DomainBindingForm } from '../types';
import LoginLanguageSelect from './LoginLanguageSelect.vue';
import PasswordResetGuideDialog from './PasswordResetGuideDialog.vue';

const props = defineProps<{
  /** 钉钉扫码返回的身份资料，用于展示待绑定账号和提交绑定关系。 */
  identity: DingTalkIdentity;
  /** 域账号绑定表单值，由父级持有，组件只回写账号、密码和记住我。 */
  modelValue: DomainBindingForm;
  /** Element Plus 表单校验规则，父级按当前语言和后端约束生成。 */
  rules: ElFormRules;
  /** 绑定提交加载态，防止重复提交同一钉钉身份。 */
  loading: boolean;
  /** 绑定接口或身份校验错误文案，直接展示在表单下方。 */
  errorMessage: string;
}>();

/** 钉钉身份卡片的附加资料项，只展示后端实际返回的非空字段。 */
interface IdentityMetaItem {
  label: string;
  value: string;
}

const emit = defineEmits<{
  (e: 'update:modelValue', value: DomainBindingForm): void;
  (e: 'submit'): void;
}>();

// 表单实例只用于校验、重置和滚动到错误项，不承载业务表单数据。
const formRef = ref<ElFormInstance>();
const { t } = useAppI18n();
// 忘记密码弹窗只承载本地图文指引，不影响钉钉绑定表单数据。
const passwordGuideVisible = ref<boolean>(false);

/** 归一化可选身份文本，空白字段不会进入绑定确认卡片。 */
const resolveOptionalText = (value: string | null | undefined): string | undefined => {
  const trimmedValue = value?.trim();
  return trimmedValue || undefined;
};

/** 构造单个身份资料项；没有真实值时返回 undefined，交给上层 filter 去掉。 */
const buildIdentityMetaItem = (label: string, value: string | null | undefined): IdentityMetaItem | undefined => {
  const normalizedValue = resolveOptionalText(value);
  if (!normalizedValue) {
    return undefined;
  }
  // label 来自 i18n，value 来自后端身份字段，二者在这里收敛成卡片展示协议。
  return {
    label,
    value: normalizedValue
  };
};

/**
 * 绑定卡片只展示后端真实返回的字段，避免把设计稿占位内容误认为用户资料。
 */
const primaryIdentityText = computed<string>(() => {
  const email = resolveOptionalText(props.identity.email);
  if (email) {
    return t('app.auth.binding.metaText', {
      label: t('app.auth.binding.email'),
      value: email
    });
  }
  return t('app.auth.binding.metaText', {
    label: t('app.auth.binding.dingTalkUserId'),
    value: props.identity.dingTalkUserId
  });
});

const secondaryIdentityText = computed<string>(() => {
  const items = [
    buildIdentityMetaItem(
      t('app.auth.binding.dingTalkUserId'),
      resolveOptionalText(props.identity.email) ? props.identity.dingTalkUserId : undefined
    ),
    buildIdentityMetaItem(t('app.auth.binding.openId'), props.identity.openId),
    buildIdentityMetaItem(t('app.auth.binding.department'), props.identity.department),
    buildIdentityMetaItem(t('app.auth.binding.title'), props.identity.title)
  ].filter((item): item is IdentityMetaItem => Boolean(item));
  return items
    .map(item =>
      t('app.auth.binding.metaText', {
        label: item.label,
        value: item.value
      })
    )
    .join(' / ');
});

const username = computed<string>({
  get: () => props.modelValue.username,
  set: value => emit('update:modelValue', { ...props.modelValue, username: value })
});

const password = computed<string>({
  get: () => props.modelValue.password,
  set: value => emit('update:modelValue', { ...props.modelValue, password: value })
});

const rememberMe = computed<boolean>({
  get: () => props.modelValue.rememberMe,
  set: value => emit('update:modelValue', { ...props.modelValue, rememberMe: value })
});

/** 打开 ITAD 自助重置密码指引弹窗。 */
const openPasswordGuideDialog = (): void => {
  passwordGuideVisible.value = true;
};

/** 提交绑定表单；只在 Element Plus 表单校验通过后通知父级调用真实绑定接口。 */
const submit = (): void => {
  void formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit('submit');
      return;
    }
    ElMessage.warning(t('app.auth.binding.validationWarning'));
  });
};
</script>

<style lang="scss" scoped>
@use '../styles/auth-layout' as auth;

.binding-page {
  @include auth.auth-tokens;

  box-sizing: border-box;
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  padding: clamp(18px, 2.2vw, 32px);
  overflow: hidden;
  background:
    radial-gradient(circle at 24% 18%, rgba(23, 109, 230, 0.1) 0, rgba(23, 109, 230, 0) 34%),
    linear-gradient(180deg, #f8fafc 0%, var(--login-bg) 100%);
}

.binding-shell {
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

.binding-art {
  position: relative;
  min-height: 0;
  overflow: hidden;
  border-radius: 34px 0 0 34px;
  @include auth.artwork-background;
}

.binding-art img {
  @include auth.artwork-image;
}

.binding-art-copy {
  position: absolute;
  z-index: 1;
  left: clamp(36px, 4.8vw, 72px);
  bottom: clamp(36px, 5vw, 76px);
  width: min(440px, calc(100% - 72px));
  color: #fff;
}

.binding-art-copy span {
  color: rgba(255, 255, 255, 0.74);
  font-size: var(--login-text-xs);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.binding-art-copy h1 {
  margin: 16px 0 0;
  font-size: 40px;
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: 0;
}

.binding-art-copy p {
  margin: 18px 0 0;
  color: rgba(255, 255, 255, 0.82);
  font-size: var(--login-text-lg);
  line-height: 1.7;
}

.binding-content {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 68px clamp(38px, 4vw, 64px) 44px;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--login-surface);
  border-radius: 0 34px 34px 0;
}

.language-corner {
  position: absolute;
  z-index: 3;
  top: 22px;
  right: clamp(22px, 2.4vw, 34px);
}

.binding-panel {
  width: min(760px, 100%);
}

.panel-heading {
  display: block;
  margin-bottom: 24px;
}

.panel-heading span {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 9px;
  color: var(--login-accent);
  font-size: var(--login-text-xs);
  font-weight: 800;
  border: 1px solid rgba(23, 109, 230, 0.18);
  border-radius: 999px;
  background: rgba(23, 109, 230, 0.08);
}

.panel-heading h2 {
  margin: 14px 0 0;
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

.identity-card {
  width: 100%;
  min-width: 0;
  margin-bottom: 22px;
  padding: 16px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  border: 1px solid var(--login-border);
  border-radius: var(--login-radius-md);
  background: linear-gradient(180deg, #fbfdff 0%, #f7faff 100%);
  box-shadow: 0 10px 28px rgba(15, 36, 68, 0.06);
}

.avatar-wrap {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: linear-gradient(135deg, #eef6ff, #d9e9ff);
}

.avatar-wrap > img,
.avatar-wrap > span {
  width: 58px;
  height: 58px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--login-accent);
  font-size: 24px;
  font-weight: 800;
  object-fit: cover;
}

.avatar-wrap i {
  position: absolute;
  right: -4px;
  bottom: -2px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--login-surface);
  border-radius: 50%;
  background: #1688ff;
}

.avatar-wrap i img {
  width: 15px;
  height: 15px;
}

.identity-main {
  min-width: 0;
}

.identity-main strong {
  display: block;
  color: var(--login-ink);
  font-size: var(--login-text-lg);
  line-height: 1.3;
  font-weight: 800;
}

.identity-main p,
.identity-main small {
  overflow: hidden;
  display: block;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.identity-main p {
  margin: 5px 0 0;
  color: var(--login-ink-soft);
  font-size: var(--login-text-md);
  line-height: 1.4;
}

.identity-main small {
  margin-top: 4px;
  color: var(--login-muted);
  font-size: var(--login-text-sm);
  line-height: 1.4;
}

.identity-status {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 10px;
  color: var(--login-accent);
  font-size: var(--login-text-xs);
  font-weight: 800;
  white-space: nowrap;
  border-radius: 999px;
  background: rgba(23, 109, 230, 0.08);
}

.field-label {
  display: block;
  margin-bottom: 8px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-sm);
  font-weight: 700;
  line-height: 1.2;
}

@include auth.auth-form-controls('.binding-form');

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
  color: var(--login-accent);
  font-size: var(--login-text-md);
  line-height: 1.35;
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

.bind-button {
  @include auth.primary-button;

  width: 100%;
}

.bind-tip {
  min-height: 40px;
  margin-top: 12px;
  align-items: center;
  border: 0;
  border-radius: var(--login-radius-xs);
}

.bind-tip.el-alert--info {
  color: var(--login-accent);
  background: var(--login-surface-blue);
}

.bind-tip.el-alert--info :deep(.el-alert__title),
.bind-tip.el-alert--info :deep(.el-alert__icon) {
  color: var(--login-accent);
  font-size: var(--login-text-sm);
}

.bind-tip.el-alert--error :deep(.el-alert__title) {
  font-size: var(--login-text-sm);
  line-height: 1.45;
}

@media (max-width: 1180px) {
  .binding-shell {
    grid-template-columns: minmax(0, 52%) minmax(400px, 48%);
  }

  .binding-content {
    padding-right: 40px;
    padding-left: 40px;
  }
}

@media (max-width: 1080px) {
  .binding-page {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    padding: clamp(18px, 2.2vw, 32px);
    overflow-y: auto;
  }

  .binding-shell {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    display: block;
    overflow: visible;
  }

  .binding-art {
    min-height: 230px;
    border-radius: 34px 34px 0 0;
  }

  .binding-art img {
    width: 100%;
    object-position: center;
  }

  .binding-art-copy {
    left: 34px;
    bottom: 30px;
    width: min(520px, calc(100% - 68px));
  }

  .binding-art-copy h1 {
    font-size: 30px;
  }

  .binding-art-copy p {
    margin-top: 12px;
    font-size: var(--login-text-md);
  }

  .binding-content {
    min-height: auto;
    align-items: flex-start;
    padding: 70px 28px 34px;
    overflow: visible;
    border-radius: 0 0 34px 34px;
  }

  .language-corner {
    top: 18px;
    right: clamp(16px, 4vw, 32px);
  }
}

@media (max-width: 640px) {
  .binding-page {
    padding: 0;
    background: var(--login-surface);
  }

  .binding-shell {
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .binding-art {
    display: none;
  }

  .binding-content {
    min-height: 100vh;
    min-height: 100dvh;
    padding: 72px 18px 28px;
  }

  .panel-heading {
    margin-bottom: 22px;
  }

  .panel-heading h2 {
    font-size: 28px;
  }

  .identity-card {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .identity-status {
    grid-column: 1 / -1;
    justify-self: flex-start;
  }

  .form-meta {
    align-items: flex-start;
    margin-bottom: 20px;
  }
}

@media (max-height: 760px) and (min-width: 961px) {
  .binding-content {
    align-items: flex-start;
    padding-top: 64px;
  }

  .identity-card {
    margin-bottom: 18px;
  }
}

@include auth.reduced-motion;
</style>
