<template>
  <div class="scan-page">
    <section class="scan-card" aria-label="钉钉扫码登录">
      <div class="scan-card-top">
        <div class="scan-tabs">
          <button type="button" @click="$emit('account-click')">账号登录</button>
          <strong>扫码登录</strong>
        </div>
        <div class="scan-language">
          <LoginLanguageSelect />
        </div>
      </div>

      <div class="scan-main">
        <img class="scan-logo" :src="dingtalkIcon" alt="" />
        <h2>使用钉钉扫码或点击头像授权登录</h2>
        <p>继续使用钉钉文档</p>

        <div class="qr-shell" :class="`is-${status}`">
          <div :id="containerId" class="qr-container"></div>
          <div v-if="status === 'idle' || status === 'loading'" class="qr-status">
            <span>正在加载钉钉二维码</span>
          </div>
          <div v-else-if="status === 'error'" class="qr-status qr-status-error">
            <strong>二维码加载失败</strong>
            <small>请检查钉钉 ClientId、SDK 地址和控制台错误信息</small>
          </div>
        </div>

        <div v-if="status === 'error'" class="scan-actions">
          <el-button type="primary" plain @click="$emit('start-real-scan')">
            重新加载二维码
          </el-button>
          <el-button v-if="showFixtureButton" type="warning" plain @click="$emit('simulate-scan')">
            开发联调：模拟扫码成功
          </el-button>
        </div>

        <div class="scan-links">
          <button type="button" @click="$emit('account-click')">企业账号</button>
          <span>注册账号</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import LoginLanguageSelect from './LoginLanguageSelect.vue';

defineProps<{
  containerId: string;
  status: 'idle' | 'loading' | 'waiting' | 'success' | 'error';
  showFixtureButton: boolean;
}>();

defineEmits<{
  (e: 'account-click'): void;
  (e: 'start-real-scan'): void;
  (e: 'simulate-scan'): void;
}>();
</script>

<style lang="scss" scoped>
.scan-page {
  width: 100%;
  min-height: 100vh;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #fff;
}

.scan-card {
  box-sizing: border-box;
  width: min(620px, 100%);
  height: min(775px, calc(100vh - 32px));
  min-height: 0;
  padding: 14px clamp(22px, 2vw, 32px) clamp(26px, 3.4vh, 38px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: #fff;
}

.scan-card-top {
  position: relative;
  min-height: clamp(36px, 4vh, 42px);
}

.scan-tabs {
  position: absolute;
  left: 50%;
  top: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px;
  border-radius: 999px;
  background: #f1f3f6;
  transform: translateX(-50%);
}

.scan-tabs button,
.scan-tabs strong {
  min-width: 96px;
  height: clamp(30px, 3.2vh, 32px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  color: #4e5661;
  font-size: clamp(14px, 0.95vw, 16px);
  background: transparent;
}

.scan-tabs strong {
  color: #1f2329;
  background: #fff;
  box-shadow: 0 2px 8px rgba(31, 35, 41, 0.12);
}

.scan-language {
  position: absolute;
  right: 0;
  top: 2px;
  color: #8c939d;
}

.scan-main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: clamp(50px, 7.5vh, 76px);
  text-align: center;
}

.scan-logo {
  width: clamp(54px, 5.8vh, 62px);
  height: clamp(54px, 5.8vh, 62px);
  border-radius: 14px;
}

.scan-main h2 {
  margin: clamp(14px, 2vh, 20px) 0 8px;
  color: #1f2329;
  font-size: clamp(20px, 1.55vw, 26px);
  line-height: 1.3;
}

.scan-main p {
  margin: 0;
  color: #303133;
  font-size: clamp(15px, 1vw, 18px);
}

.qr-shell {
  position: relative;
  margin: clamp(48px, 7vh, 76px) auto 0;
  width: min(454px, 100%);
  flex: 0 0 clamp(204px, 20vh, 220px);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
  background: #fff;
}

.qr-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-container :deep(iframe) {
  width: 100% !important;
  height: 100% !important;
  border: 0;
}

.qr-status {
  position: absolute;
  inset: 0;
  padding: clamp(14px, 2vh, 22px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(10px, 1.4vh, 14px);
  color: #7d838d;
  border: 1px dashed #d5d9e2;
  border-radius: 12px;
  background: #fafcff;
}

.qr-status strong {
  color: #303133;
  font-size: clamp(15px, 1vw, 17px);
}

.qr-status small {
  color: #8c939d;
  font-size: clamp(12px, 0.8vw, 13px);
}

.qr-shell.is-waiting,
.qr-shell.is-success {
  border: 0;
}

.scan-actions {
  margin-top: 12px;
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.scan-links {
  margin-top: auto;
  padding-top: clamp(28px, 5vh, 64px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 34px;
  color: #8c939d;
  font-size: clamp(13px, 0.9vw, 16px);
}

.scan-links button {
  padding: 0;
  color: #8c939d;
  font: inherit;
  line-height: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.scan-links span {
  color: #8c939d;
  font: inherit;
  line-height: inherit;
}

@media (max-width: 640px) {
  .scan-page {
    padding: 0;
    align-items: stretch;
    overflow: hidden;
  }

  .scan-card {
    width: 100%;
    height: 100vh;
    padding: 14px 16px 28px;
    overflow-x: hidden;
    overflow-y: auto;
    border: 0;
    border-radius: 0;
  }

  .scan-card-top {
    min-height: 82px;
  }

  .scan-tabs {
    top: 0;
  }

  .scan-language {
    top: 44px;
    left: 50%;
    right: auto;
    transform: translateX(-50%);
  }

  .scan-main {
    padding-top: 18px;
  }

  .qr-shell {
    margin-top: 36px;
    flex-basis: 220px;
  }

  .scan-links {
    padding-top: 48px;
  }
}

@media (max-height: 760px) and (min-width: 641px) {
  .scan-card {
    height: calc(100vh - 28px);
    padding-top: 12px;
    padding-bottom: 22px;
  }

  .scan-main {
    padding-top: 28px;
  }

  .scan-logo {
    width: 52px;
    height: 52px;
  }

  .scan-main h2 {
    margin-top: 12px;
    margin-bottom: 6px;
    font-size: 21px;
  }

  .scan-main p {
    font-size: 15px;
  }

  .qr-shell {
    margin-top: 30px;
    flex-basis: 188px;
  }

  .scan-actions {
    margin-top: 8px;
  }

  .scan-actions :deep(.el-button) {
    height: 32px;
    padding: 0 12px;
  }

  .scan-links {
    padding-top: 18px;
  }
}
</style>
