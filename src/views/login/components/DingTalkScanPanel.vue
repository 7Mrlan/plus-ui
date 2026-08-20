<template>
  <div class="scan-page">
    <section class="scan-card" :aria-label="$t('app.auth.scan.aria')">
      <div class="scan-main">
        <div class="scan-heading">
          <span class="scan-logo"><img :src="dingtalkIcon" alt="" /></span>
          <p>{{ $t('app.auth.scan.kicker') }}</p>
          <h2>{{ $t('app.auth.scan.title') }}</h2>
          <small>{{ $t('app.auth.scan.subtitle') }}</small>
        </div>

        <div class="qr-shell" :class="`is-${status}`">
          <div :id="containerId" class="qr-container"></div>
          <div v-if="status === 'idle' || status === 'loading' || status === 'rendering'" class="qr-status qr-status-loading">
            <span class="qr-loading-mark">
              <img :src="dingtalkIcon" alt="" />
            </span>
            <strong>{{ $t('app.auth.scan.generatingTitle') }}</strong>
            <small>{{ $t('app.auth.scan.generatingTip') }}</small>
          </div>
          <div v-else-if="status === 'authorizing'" class="qr-status qr-status-authorizing">
            <span class="qr-loading-mark">
              <img :src="dingtalkIcon" alt="" />
            </span>
            <strong>{{ $t('app.auth.scan.authorizingTitle') }}</strong>
            <small>{{ $t('app.auth.scan.authorizingTip') }}</small>
          </div>
          <div v-else-if="status === 'error'" class="qr-status qr-status-error">
            <strong>{{ $t('app.auth.scan.errorTitle') }}</strong>
            <small>{{ $t('app.auth.scan.errorTip') }}</small>
          </div>
        </div>

        <div v-if="status === 'error'" class="scan-actions">
          <el-button type="primary" plain @click="$emit('start-real-scan')">
            {{ $t('app.auth.scan.reload') }}
          </el-button>
        </div>

        <button type="button" class="scan-back-button" @click="$emit('account-click')">
          {{ $t('app.auth.scan.switchToAccount') }}
        </button>

        <div class="scan-links">
          <span>{{ $t('app.auth.scan.registerAccount') }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import dingtalkIcon from '@/assets/login/dingtalk.svg';

defineProps<{
  /** 钉钉扫码 SDK 挂载容器 id，父级生成后传入，避免多个登录入口 DOM id 冲突。 */
  containerId: string;
  /** 扫码流程状态，用于切换二维码、加载、授权中和错误视图。 */
  status: 'idle' | 'loading' | 'rendering' | 'waiting' | 'authorizing' | 'success' | 'error';
}>();

defineEmits<{
  (e: 'account-click'): void;
  (e: 'start-real-scan'): void;
}>();
</script>

<style lang="scss" scoped>
@use '../styles/auth-layout' as auth;

.scan-page {
  @include auth.auth-tokens;

  width: min(432px, 100%);
  min-height: 0;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  background: transparent;
}

.scan-card {
  width: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.scan-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.scan-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.scan-logo {
  width: 48px;
  height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(23, 109, 230, 0.16);
  border-radius: var(--login-radius-md);
  background: rgba(23, 109, 230, 0.08);
}

.scan-logo img {
  width: 28px;
  height: 28px;
}

.scan-heading p {
  margin: 16px 0 0;
  color: var(--login-accent);
  font-size: var(--login-text-xs);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.scan-heading h2 {
  margin: 10px 0 0;
  color: var(--login-ink);
  font-size: var(--login-title);
  line-height: 1.22;
  font-weight: 800;
  letter-spacing: 0;
}

.scan-heading small {
  width: min(340px, 100%);
  margin-top: 10px;
  color: var(--login-muted);
  font-size: var(--login-text-md);
  line-height: 1.6;
}

.qr-shell {
  position: relative;
  margin: 28px auto 0;
  width: min(300px, calc(100vw - 48px));
  height: min(300px, calc(100vw - 48px));
  flex: 0 0 min(300px, calc(100vw - 48px));
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--login-border);
  border-radius: var(--login-radius-md);
  background: var(--login-surface);
  box-shadow: var(--login-shadow-soft);
}

.qr-shell.is-waiting,
.qr-shell.is-success,
.qr-shell.is-authorizing {
  border: none;
  background: transparent;
  box-shadow: none;
  border-radius: 0;
}

.qr-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity var(--login-duration) var(--login-ease);
}

.qr-container :deep(iframe) {
  width: 100% !important;
  height: 100% !important;
  display: block;
  border: 0;
}

.qr-status {
  position: absolute;
  inset: 0;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--login-muted);
  border-radius: var(--login-radius-md);
  background: linear-gradient(180deg, #fbfdff 0%, #f4f8fd 100%);
}

.qr-loading-mark {
  position: relative;
  width: 58px;
  height: 58px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(23, 109, 230, 0.16);
  border-radius: 50%;
  background: var(--login-surface);
  box-shadow: 0 10px 24px rgba(23, 109, 230, 0.12);
}

.qr-loading-mark::before {
  position: absolute;
  inset: -5px;
  content: '';
  border: 2px solid transparent;
  border-top-color: var(--login-accent);
  border-right-color: rgba(23, 109, 230, 0.24);
  border-radius: 50%;
  animation: qr-spin 0.82s linear infinite;
}

.qr-loading-mark img {
  width: 30px;
  height: 30px;
}

.qr-status strong {
  color: var(--login-ink);
  font-size: var(--login-text-lg);
  font-weight: 800;
  line-height: 1.4;
}

.qr-status small {
  color: var(--login-muted);
  font-size: var(--login-text-sm);
  line-height: 1.5;
}

.qr-status-error {
  border: 1px solid rgba(217, 45, 32, 0.22);
  background: #fff7f7;
}

.qr-status-error strong {
  color: var(--login-danger);
}

.qr-status-authorizing {
  border: 1px solid rgba(23, 109, 230, 0.18);
  background: linear-gradient(180deg, #f8fbff 0%, #eef6ff 100%);
}

.qr-shell.is-waiting .qr-container,
.qr-shell.is-success .qr-container {
  opacity: 1;
}

@keyframes qr-spin {
  to {
    transform: rotate(360deg);
  }
}

.scan-actions {
  margin-top: 14px;
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.scan-actions :deep(.el-button) {
  height: 40px;
  padding: 0 16px;
  border-radius: var(--login-control-radius);
  font-weight: 700;
}

.scan-back-button {
  width: min(220px, 100%);
  height: 42px;
  margin-top: 22px;
  color: var(--login-ink-soft);
  font-size: var(--login-text-md);
  font-weight: 700;
  border: 1px solid var(--login-border);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  transition:
    border-color var(--login-duration) var(--login-ease),
    box-shadow var(--login-duration) var(--login-ease),
    color var(--login-duration) var(--login-ease),
    transform var(--login-duration) var(--login-ease);
}

.scan-back-button:hover,
.scan-back-button:focus-visible {
  color: var(--login-accent);
  border-color: rgba(23, 109, 230, 0.38);
  box-shadow: 0 10px 26px rgba(23, 109, 230, 0.12);
  outline: 0;
  transform: translateY(-1px);
}

.scan-links {
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 28px;
  color: var(--login-muted);
  font-size: var(--login-text-sm);
}

.scan-links span {
  color: var(--login-muted);
  font: inherit;
  line-height: inherit;
}

@media (max-width: 640px) {
  .scan-page {
    width: 100%;
    min-height: auto;
    height: auto;
    align-items: flex-start;
  }

  .scan-heading h2 {
    font-size: 28px;
  }

  .qr-shell {
    margin-top: 24px;
  }
}

@media (max-height: 760px) and (min-width: 641px) {
  .scan-logo {
    width: 42px;
    height: 42px;
  }

  .scan-logo img {
    width: 24px;
    height: 24px;
  }

  .scan-heading p {
    margin-top: 12px;
  }

  .scan-heading h2 {
    font-size: 26px;
  }

  .qr-shell {
    margin-top: 20px;
    width: 260px;
    height: 260px;
    flex-basis: 260px;
  }

  .scan-links {
    margin-top: 12px;
  }
}

@include auth.reduced-motion;
</style>
