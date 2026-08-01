<template>
  <div class="authorization-page">
    <section class="authorization-card" :aria-label="$t('app.auth.authorization.aria')">
      <div class="authorization-heading">
        <h2>{{ $t('app.auth.authorization.title') }}</h2>
        <small>{{ $t('app.auth.authorization.subtitle') }}</small>
      </div>

      <button
        type="button"
        class="authorization-account"
        :disabled="actionDisabled"
        :aria-busy="loading"
        @click="$emit('confirm')"
      >
        <span class="authorization-account-head">
          <span class="authorization-avatar">
            <el-avatar :size="58" :src="avatar || undefined">
              {{ avatarText }}
            </el-avatar>
          </span>
          <span class="authorization-user">
            <strong>{{ displayName }}</strong>
          </span>
        </span>

        <span v-if="profileItems.length" class="authorization-profile">
          <span v-for="item in profileItems" :key="item.label" class="authorization-profile-item">
            <span class="authorization-profile-label">{{ item.label }}</span>
            <span class="authorization-profile-value">{{ item.value }}</span>
          </span>
        </span>

        <span class="authorization-action">
          <span>{{ loading ? $t('app.auth.authorization.authorizing') : $t('app.auth.authorization.continueWithAccount') }}</span>
          <el-icon><ArrowRight /></el-icon>
        </span>
      </button>

      <el-alert
        v-if="errorMessage"
        class="authorization-alert"
        type="warning"
        show-icon
        :closable="false"
        :title="errorMessage"
      />

      <button type="button" class="authorization-switch" :disabled="loading" @click="$emit('switch-account')">
        <el-icon><User /></el-icon>
        <span>{{ $t('app.auth.authorization.useOtherAccount') }}</span>
      </button>

      <p class="authorization-note">{{ $t('app.auth.authorization.privacyNote') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight, User } from '@element-plus/icons-vue';
import type { UserVO } from '@/api/system/user/types';
import { useAppI18n } from '@/utils/i18n';

/** 授权确认面板展示的当前用户资料项，来源于 `/getInfo` 返回的真实用户字段。 */
interface AuthorizationUserMeta {
  /** 授权确认页用户资料字段标签。 */
  readonly label: string;
  /** 授权确认页用户资料字段展示值。 */
  readonly value: string;
}

const props = defineProps<{
  /** 当前 token 解析出的系统用户；缺失时不允许继续授权。 */
  user?: UserVO;
  /** 用户头像地址，空值时使用姓名首字母兜底。 */
  avatar: string;
  /** 授权提交加载态，防止用户重复确认 consent。 */
  loading: boolean;
  /** 授权入口或换码失败文案；失败后保留当前账号，允许用户重试或切换账号。 */
  errorMessage: string;
}>();

defineEmits<{
  (e: 'confirm'): void;
  (e: 'switch-account'): void;
}>();

const { t } = useAppI18n();

/** 读取用户资料中的可展示文本，避免把空白字段渲染到授权确认面板。 */
const readProfileText = (value: string | null | undefined): string => {
  return value?.trim() || '';
};

// 授权确认展示名从应用信息推导，缺失时回落到应用标识避免空标题。
const displayName = computed<string>(() => {
  return readProfileText(props.user?.nickName) || readProfileText(props.user?.userName) || t('app.auth.authorization.unknownUser');
});

const accountName = computed<string>(() => readProfileText(props.user?.userName));
const nickname = computed<string>(() => readProfileText(props.user?.nickName));
const email = computed<string>(() => readProfileText(props.user?.email));
const avatarText = computed<string>(() => {
  const source = displayName.value || accountName.value || 'U';
  return source.slice(0, 1).toUpperCase();
});
const actionDisabled = computed<boolean>(() => props.loading || !props.user);
const profileItems = computed<AuthorizationUserMeta[]>(() => {
  const items: AuthorizationUserMeta[] = [];
  if (accountName.value) {
    items.push({
      label: t('app.auth.authorization.employeeNoLabel'),
      value: accountName.value
    });
  }
  if (nickname.value) {
    items.push({
      label: t('app.auth.authorization.nicknameLabel'),
      value: nickname.value
    });
  }
  if (email.value) {
    items.push({
      label: t('app.auth.authorization.emailLabel'),
      value: email.value
    });
  }
  return items;
});
</script>

<style lang="scss" scoped>
@use '../styles/auth-layout' as auth;

.authorization-page {
  @include auth.auth-tokens;

  width: min(520px, 100%);
  min-height: 0;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  background: transparent;
}

.authorization-card {
  width: 100%;
  display: grid;
  gap: 18px;
}

.authorization-heading {
  text-align: left;
}

.authorization-heading h2 {
  margin: 0;
  color: var(--login-ink);
  font-size: 31px;
  line-height: 1.22;
  font-weight: 800;
  letter-spacing: 0;
}

.authorization-heading small {
  display: block;
  width: min(410px, 100%);
  margin-top: 10px;
  color: var(--login-muted);
  font-size: var(--login-text-md);
  line-height: 1.6;
}

.authorization-account {
  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: 0;
  padding: 26px;
  display: grid;
  gap: 20px;
  color: inherit;
  font: inherit;
  text-align: left;
  appearance: none;
  cursor: pointer;
  overflow: hidden;
  border: 1px solid rgba(171, 190, 214, 0.48);
  border-radius: 24px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.98) 0%, rgba(249, 252, 255, 0.94) 52%, rgba(243, 248, 255, 0.96) 100%),
    var(--login-surface);
  box-shadow:
    0 28px 64px rgba(15, 36, 68, 0.11),
    0 8px 18px rgba(15, 36, 68, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  transition:
    border-color var(--login-duration) var(--login-ease),
    background var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease),
    transform var(--login-duration) var(--login-ease);
}

.authorization-account::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  content: '';
  background:
    linear-gradient(118deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0) 36%),
    radial-gradient(circle at 12% 0%, rgba(23, 109, 230, 0.16) 0, rgba(23, 109, 230, 0) 32%),
    radial-gradient(circle at 100% 100%, rgba(54, 163, 255, 0.1) 0, rgba(54, 163, 255, 0) 38%);
  opacity: 0.82;
  transition:
    opacity var(--login-duration) var(--login-ease),
    transform var(--login-duration) var(--login-ease);
}

.authorization-account::after {
  position: absolute;
  inset: 1px;
  z-index: 0;
  pointer-events: none;
  content: '';
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 23px;
}

.authorization-account > span {
  position: relative;
  z-index: 1;
}

.authorization-account:hover,
.authorization-account:focus-visible {
  border-color: rgba(23, 109, 230, 0.34);
  box-shadow:
    0 36px 82px rgba(15, 36, 68, 0.16),
    0 18px 42px rgba(23, 109, 230, 0.16),
    0 0 0 5px rgba(23, 109, 230, 0.07),
    inset 0 1px 0 rgba(255, 255, 255, 0.98);
  outline: 0;
  transform: translate3d(0, -4px, 0);
}

.authorization-account:hover::before,
.authorization-account:focus-visible::before {
  opacity: 1;
  transform: scale(1.03);
}

.authorization-account:disabled {
  cursor: not-allowed;
  opacity: 1;
  transform: none;
}

.authorization-account:disabled:hover,
.authorization-account:disabled:focus-visible {
  border-color: rgba(23, 109, 230, 0.16);
  box-shadow:
    0 28px 64px rgba(15, 36, 68, 0.11),
    0 8px 18px rgba(15, 36, 68, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.authorization-account:disabled:hover::before,
.authorization-account:disabled:focus-visible::before {
  opacity: 0.82;
  transform: none;
}

.authorization-account-head {
  display: flex;
  align-items: center;
  gap: 18px;
}

.authorization-avatar {
  position: relative;
  width: 64px;
  height: 64px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.authorization-avatar::after {
  position: absolute;
  inset: -4px;
  content: '';
  border: 1px solid rgba(23, 109, 230, 0.14);
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0.08));
  box-shadow: 0 12px 26px rgba(23, 109, 230, 0.1);
}

.authorization-avatar :deep(.el-avatar) {
  position: relative;
  z-index: 1;
  color: #fff;
  font-weight: 800;
  background: linear-gradient(135deg, #176de6 0%, #36a3ff 48%, #5e5ce6 100%);
  box-shadow:
    0 16px 28px rgba(23, 109, 230, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.34);
}

.authorization-user {
  min-width: 0;
  display: grid;
  gap: 5px;
}

.authorization-user strong {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.authorization-user strong {
  color: var(--login-ink);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.25;
}

.authorization-profile {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0;
  padding: 0;
}

.authorization-profile-item {
  min-width: 0;
  min-height: 28px;
  padding: 0;
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
}

.authorization-profile-item + .authorization-profile-item {
  margin-left: 22px;
  padding-left: 22px;
  border-left: 1px solid rgba(184, 199, 218, 0.58);
}

.authorization-profile-label,
.authorization-profile-value {
  min-width: 0;
  font-size: var(--login-text-sm);
  line-height: 1.6;
}

.authorization-profile-label {
  flex: 0 0 auto;
  color: #8a95a6;
  font-weight: 700;
}

.authorization-profile-value {
  flex: 1 1 auto;
  overflow: hidden;
  color: var(--login-ink-soft);
  font-weight: 700;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.authorization-action {
  width: 100%;
  max-width: 100%;
  min-height: 48px;
  margin-top: 0;
  padding: 0 14px 0 15px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow: hidden;
  color: #fff;
  font-size: var(--login-text-md);
  font-weight: 800;
  line-height: 1.3;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--login-accent) 0%, #2f8cff 58%, #5e5ce6 100%);
  box-shadow:
    0 15px 30px rgba(23, 109, 230, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  transition:
    background var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease),
    color var(--login-duration) var(--login-ease);
}

.authorization-action span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.authorization-action :deep(.el-icon) {
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  transition: transform var(--login-duration) var(--login-ease);
}

.authorization-account:hover .authorization-action,
.authorization-account:focus-visible .authorization-action {
  color: #fff;
  background: linear-gradient(135deg, #0f5fd2 0%, #257efa 56%, #5551dc 100%);
  box-shadow:
    0 18px 36px rgba(23, 109, 230, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.authorization-account:hover .authorization-action :deep(.el-icon),
.authorization-account:focus-visible .authorization-action :deep(.el-icon) {
  transform: translateX(2px);
}

.authorization-account:disabled .authorization-action {
  color: #7d8796;
  background: linear-gradient(135deg, rgba(230, 235, 243, 0.94), rgba(241, 245, 249, 0.94));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.82),
    0 10px 22px rgba(15, 36, 68, 0.06);
}

.authorization-account:disabled .authorization-action :deep(.el-icon) {
  background: rgba(125, 135, 150, 0.1);
}

.authorization-alert {
  border: 1px solid rgba(245, 158, 11, 0.16);
  border-radius: var(--login-radius-sm);
  background: rgba(255, 247, 237, 0.82);
  box-shadow: 0 10px 24px rgba(180, 83, 9, 0.06);
}

.authorization-switch {
  width: 100%;
  min-height: 46px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-md);
  font-weight: 700;
  cursor: pointer;
  border: 1px solid rgba(184, 199, 218, 0.72);
  border-radius: 15px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(248, 251, 255, 0.88)),
    var(--login-surface);
  box-shadow:
    0 12px 26px rgba(15, 36, 68, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.84);
  transition:
    border-color var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease),
    color var(--login-duration) var(--login-ease),
    transform var(--login-duration) var(--login-ease);
}

.authorization-switch:hover,
.authorization-switch:focus-visible {
  color: var(--login-accent);
  border-color: rgba(23, 109, 230, 0.32);
  box-shadow:
    0 18px 34px rgba(23, 109, 230, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  outline: 0;
  transform: translateY(-2px);
}

.authorization-switch:disabled {
  cursor: not-allowed;
  opacity: 0.62;
  transform: none;
}

.authorization-switch:disabled:hover,
.authorization-switch:disabled:focus-visible {
  color: var(--login-ink-soft);
  border-color: rgba(184, 199, 218, 0.72);
  box-shadow:
    0 12px 26px rgba(15, 36, 68, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.84);
  transform: none;
}

.authorization-note {
  margin: 0;
  color: var(--login-muted);
  font-size: var(--login-text-sm);
  line-height: 1.7;
  text-align: center;
}

@media (max-width: 640px) {
  .authorization-page {
    width: 100%;
    min-height: auto;
    height: auto;
    align-items: flex-start;
  }

  .authorization-heading h2 {
    font-size: 28px;
  }

  .authorization-account {
    padding: 16px;
  }

  .authorization-profile {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .authorization-profile-item {
    min-height: auto;
  }

  .authorization-profile-item + .authorization-profile-item {
    margin-left: 0;
    padding-left: 0;
    border-left: 0;
  }
}

@include auth.reduced-motion;
</style>
