<template>
  <div class="success-page">
    <div class="success-shell">
      <section class="success-art" :aria-label="$t('app.auth.success.artAria')">
        <img :src="successArtwork" width="3180" height="4080" decoding="async" alt="" />
        <div class="success-art-copy">
          <span>{{ $t('app.auth.success.artKicker') }}</span>
          <h1>{{ $t('app.auth.success.artTitle') }}</h1>
          <p>{{ $t('app.auth.success.artSubtitle') }}</p>
        </div>
      </section>
      <section class="success-content" :aria-label="$t('app.auth.success.contentAria')">
        <div class="success-panel">
          <div class="success-check">
            <span></span>
          </div>
          <h2>{{ $t('app.auth.success.title') }}</h2>
          <p>{{ $t('app.auth.success.redirecting') }}</p>
          <!-- <p v-else>绑定流程已跑通，等待后端返回系统登录凭证后自动跳转</p> -->
          <el-button v-if="!hasSystemToken" class="back-button" type="primary" plain @click="$emit('back-account')">
            {{ $t('app.auth.success.backAccount') }}
          </el-button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import successArtwork from '@/assets/login/login-hero.webp';

defineProps<{
  /** 是否已经拿到系统登录凭证；没有 token 时显示返回账号登录的兜底按钮。 */
  hasSystemToken: boolean;
}>();

defineEmits<{
  (e: 'back-account'): void;
}>();
</script>

<style lang="scss" scoped>
@use '../styles/auth-layout' as auth;

.success-page {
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

.success-shell {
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

.success-art {
  position: relative;
  min-height: 0;
  overflow: hidden;
  border-radius: 34px 0 0 34px;
  background: #dcecff;
}

.success-art::after {
  position: absolute;
  inset: 0;
  content: '';
  background:
    linear-gradient(90deg, rgba(7, 39, 94, 0.56) 0%, rgba(23, 109, 230, 0.16) 48%, rgba(255, 255, 255, 0.06) 100%),
    linear-gradient(180deg, rgba(7, 23, 53, 0.2) 0%, rgba(7, 23, 53, 0.02) 48%, rgba(7, 23, 53, 0.22) 100%);
}

.success-art img {
  position: absolute;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: 58% 72%;
  transform: scale(1.07);
}

.success-art-copy {
  position: absolute;
  z-index: 1;
  left: clamp(36px, 4.8vw, 72px);
  bottom: clamp(36px, 5vw, 76px);
  width: min(440px, calc(100% - 72px));
  color: #fff;
}

.success-art-copy span {
  color: rgba(255, 255, 255, 0.74);
  font-size: var(--login-text-xs);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.success-art-copy h1 {
  margin: 16px 0 0;
  font-size: 40px;
  line-height: 1.18;
  font-weight: 800;
  letter-spacing: 0;
}

.success-art-copy p {
  margin: 18px 0 0;
  color: rgba(255, 255, 255, 0.82);
  font-size: var(--login-text-lg);
  line-height: 1.7;
}

.success-content {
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
  color: var(--login-ink);
  text-align: center;
}

.success-panel {
  width: min(420px, 100%);
}

.success-check {
  width: 76px;
  height: 76px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--login-success);
  box-shadow: 0 16px 34px rgba(21, 153, 71, 0.2);
}

.success-check span {
  width: 30px;
  height: 17px;
  border-left: 6px solid #fff;
  border-bottom: 6px solid #fff;
  transform: rotate(-45deg) translate(3px, -3px);
}

.success-content h2 {
  margin: 28px 0 12px;
  color: var(--login-ink);
  font-size: var(--login-title);
  line-height: 1.22;
  font-weight: 800;
}

.success-content p {
  margin: 0 auto;
  max-width: 380px;
  color: var(--login-muted);
  font-size: var(--login-text-lg);
  line-height: 1.7;
}

.back-button {
  min-width: 150px;
  height: 42px;
  margin-top: 28px;
  border-radius: var(--login-control-radius);
  font-weight: 700;
}

@media (max-width: 1180px) {
  .success-shell {
    grid-template-columns: minmax(0, 52%) minmax(400px, 48%);
  }
}

@media (max-width: 1080px) {
  .success-page {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    padding: clamp(18px, 2.2vw, 32px);
    overflow-y: auto;
  }

  .success-shell {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    display: block;
    overflow: visible;
  }

  .success-art {
    min-height: 230px;
    border-radius: 34px 34px 0 0;
  }

  .success-art img {
    width: 100%;
    object-position: center 68%;
  }

  .success-art-copy {
    left: 34px;
    bottom: 30px;
    width: min(520px, calc(100% - 68px));
  }

  .success-art-copy h1 {
    font-size: 30px;
  }

  .success-art-copy p {
    margin-top: 12px;
    font-size: var(--login-text-md);
  }

  .success-content {
    min-height: calc(100vh - 230px);
    min-height: calc(100dvh - 230px);
    padding: 42px 18px;
    border-radius: 0 0 34px 34px;
  }
}

@media (max-width: 640px) {
  .success-page {
    padding: 0;
    background: var(--login-surface);
  }

  .success-shell {
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .success-art {
    display: none;
  }

  .success-content {
    min-height: 100vh;
    min-height: 100dvh;
    padding: 42px 18px;
  }
}

@include auth.reduced-motion;
</style>
