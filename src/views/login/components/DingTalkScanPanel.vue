<template>
  <div class="scan-page">
    <section class="scan-card" aria-label="钉钉扫码登录">
      <div class="scan-card-top">
        <div class="scan-tabs">
          <button type="button" @click="$emit('account-click')">账号登录</button>
          <strong>扫码登录</strong>
        </div>
      </div>

      <div class="scan-main">
        <img class="scan-logo" :src="dingtalkIcon" alt="" />
        <h2>使用钉钉扫码或点击头像授权登录</h2>
        <p>继续使用钉钉文档</p>

        <div class="qr-shell" :class="`is-${status}`">
          <div :id="containerId" class="qr-container"></div>
          <div v-if="status === 'idle' || status === 'loading' || status === 'rendering'" class="qr-status qr-status-loading">
            <span class="qr-loading-mark">
              <img :src="dingtalkIcon" alt="" />
            </span>
            <strong>正在生成安全二维码</strong>
            <small>请稍候，完成后使用钉钉扫码</small>
          </div>
          <div v-else-if="status === 'authorizing'" class="qr-status qr-status-authorizing">
            <span class="qr-loading-mark">
              <img :src="dingtalkIcon" alt="" />
            </span>
            <strong>正在授权登录</strong>
            <small>已获取授权码，正在校验账号绑定</small>
          </div>
          <div v-else-if="status === 'error'" class="qr-status qr-status-error">
            <strong>二维码加载失败</strong>
            <small>请检查扫码配置接口、SDK 地址和控制台错误信息</small>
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

defineProps<{
  containerId: string;
  status: 'idle' | 'loading' | 'rendering' | 'waiting' | 'authorizing' | 'success' | 'error';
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
  min-height: 0;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #fff;
}

.scan-card {
  box-sizing: border-box;
  width: min(620px, 100%);
  height: min(775px, 100%);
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
  margin: clamp(42px, 6vh, 64px) auto 0;
  width: min(300px, calc(100vw - 48px));
  height: min(300px, calc(100vw - 48px));
  flex: 0 0 min(300px, calc(100vw - 48px));
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid #e4eaf2;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 10px 28px rgba(29, 78, 138, 0.08);
}

.qr-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.28s ease;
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
  padding: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #7d838d;
  border-radius: 16px;
  background: linear-gradient(180deg, #fbfdff 0%, #f7fbff 100%);
}

.qr-loading-mark {
  position: relative;
  width: 64px;
  height: 64px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #dfeaff;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 8px 22px rgba(23, 109, 230, 0.12);
}

.qr-loading-mark::before {
  position: absolute;
  inset: -5px;
  content: '';
  border: 2px solid transparent;
  border-top-color: #176de6;
  border-right-color: rgba(23, 109, 230, 0.24);
  border-radius: 50%;
  animation: qr-spin 0.82s linear infinite;
}

.qr-loading-mark img {
  width: 32px;
  height: 32px;
}

.qr-status strong {
  color: #1f2329;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
}

.qr-status small {
  color: #8c939d;
  font-size: 13px;
  line-height: 1.4;
}

.qr-status-error {
  border: 1px solid #ffe0e0;
  background: #fffafa;
}

.qr-status-authorizing {
  border: 1px solid #d8e8ff;
  background: linear-gradient(180deg, #f8fbff 0%, #eef6ff 100%);
}

.qr-shell.is-waiting,
.qr-shell.is-success {
  border-color: #e4eaf2;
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
    min-height: 100%;
    height: auto;
    overflow: visible;
  }

  .scan-card {
    width: 100%;
    min-height: calc(100vh - 92px);
    height: auto;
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

  .scan-main {
    padding-top: 18px;
  }

  .qr-shell {
    margin-top: 36px;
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
