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

        <div class="qr-shell">
          <div :id="containerId" class="qr-container">
            <div v-if="status === 'idle'" class="qr-placeholder">
              <div class="qr-preview-row">
                <div class="qr-dev-code" aria-hidden="true">
                  <span></span>
                </div>
                <div class="qr-dev-profile" aria-hidden="true">
                  <strong>钉钉</strong>
                  <small>开发联调占位</small>
                </div>
              </div>
              <strong>等待加载钉钉二维码</strong>
              <small>点击按钮后由钉钉 iframe 生成真实二维码</small>
            </div>
            <div v-else-if="status === 'loading'" class="qr-placeholder">
              <span>正在准备钉钉登录...</span>
            </div>
            <div v-else-if="status === 'waiting'" class="qr-placeholder">
              <span>已获取扫码结果，正在验证身份...</span>
            </div>
            <div v-else-if="status === 'error'" class="qr-placeholder">
              <strong>二维码加载失败</strong>
              <small>请检查钉钉 ClientId、SDK 地址和控制台错误信息</small>
            </div>
          </div>
        </div>

        <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" class="scan-alert" />

        <div class="scan-actions">
          <el-button type="primary" plain :loading="status === 'loading'" @click="$emit('start-real-scan')">
            加载真实钉钉二维码
          </el-button>
          <el-button v-if="showFixtureButton" type="warning" plain :loading="status === 'loading'" @click="$emit('simulate-scan')">
            开发联调：模拟扫码成功
          </el-button>
        </div>

        <div class="scan-options">
          <span>自动登录</span>
          <span>免密登录</span>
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
  errorMessage: string;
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
  width: min(620px, 100%);
  height: min(775px, calc(100vh - 32px));
  min-height: 0;
  padding: clamp(12px, 1.4vh, 14px) clamp(22px, 2vw, 32px) clamp(26px, 3.4vh, 38px);
  overflow: hidden;
  border: 1px solid #e4e7ed;
  border-radius: 10px;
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
  padding-top: clamp(36px, 6vh, 78px);
  text-align: center;
}

.scan-logo {
  width: clamp(54px, 5.8vh, 64px);
  height: clamp(54px, 5.8vh, 64px);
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
  margin: clamp(28px, 7vh, 76px) auto 0;
  width: min(454px, 100%);
  min-height: clamp(222px, 29vh, 300px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-container {
  width: min(454px, 100%);
  min-height: clamp(222px, 29vh, 300px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-placeholder {
  width: min(454px, 100%);
  min-height: clamp(222px, 29vh, 300px);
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

.qr-placeholder strong {
  color: #303133;
  font-size: clamp(15px, 1vw, 17px);
}

.qr-placeholder small {
  color: #8c939d;
  font-size: clamp(12px, 0.8vw, 13px);
}

.qr-preview-row {
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: clamp(10px, 1vw, 14px);
}

.qr-dev-code {
  width: clamp(132px, 13vw, 178px);
  height: clamp(132px, 13vw, 178px);
  position: relative;
  border: 8px solid #fff;
  border-radius: 8px;
  background:
    linear-gradient(90deg, #111 10px, transparent 10px) 0 0 / 24px 24px,
    linear-gradient(#111 10px, transparent 10px) 0 0 / 24px 24px,
    linear-gradient(90deg, transparent 12px, #111 12px 16px, transparent 16px) 0 0 / 28px 28px,
    #f7f9fc;
  box-shadow: 0 0 0 1px #e4e7ed;
}

.qr-dev-code::before,
.qr-dev-code::after,
.qr-dev-code span {
  content: '';
  position: absolute;
  width: 34px;
  height: 34px;
  border: 7px solid #111;
  border-radius: 6px;
  background: #fff;
}

.qr-dev-code::before {
  top: 8px;
  left: 8px;
}

.qr-dev-code::after {
  right: 8px;
  top: 8px;
}

.qr-dev-code span {
  left: 8px;
  bottom: 8px;
}

.qr-dev-profile {
  width: clamp(132px, 13vw, 178px);
  height: clamp(132px, 13vw, 178px);
  padding: clamp(18px, 2vh, 24px) 10px clamp(12px, 1.4vh, 16px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  border-radius: 20px;
  background: linear-gradient(180deg, #2d8cff 0%, #176de6 100%);
  overflow: hidden;
}

.qr-dev-profile strong {
  color: #fff;
  font-size: clamp(28px, 3vw, 42px);
  font-weight: 700;
}

.qr-dev-profile small {
  margin-top: auto;
  color: rgba(255, 255, 255, 0.86);
  font-size: clamp(12px, 0.9vw, 14px);
}

.scan-alert {
  margin: clamp(12px, 2vh, 22px) auto 0;
  width: min(454px, 100%);
  text-align: left;
}

.scan-actions {
  margin-top: clamp(16px, 2.6vh, 26px);
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.scan-options {
  margin-top: clamp(20px, 3.4vh, 36px);
  display: flex;
  justify-content: center;
  gap: clamp(42px, 5.2vw, 86px);
  color: #8c939d;
  font-size: clamp(13px, 0.9vw, 16px);
}

.scan-links {
  margin-top: clamp(32px, 6vh, 76px);
  display: flex;
  justify-content: center;
  gap: 34px;
  color: #8c939d;
  font-size: clamp(13px, 0.9vw, 16px);
}

.scan-links button {
  padding: 0;
  color: #8c939d;
  border: 0;
  background: transparent;
  cursor: pointer;
}

@media (max-width: 640px) {
  .scan-page {
    padding: 0;
  }

  .scan-card {
    width: 100%;
    height: 100vh;
    padding: 14px 16px 28px;
    border: 0;
    border-radius: 0;
  }

  .scan-card-top {
    padding-top: 42px;
  }

  .scan-language {
    left: 50%;
    right: auto;
    transform: translateX(-50%);
  }

  .scan-main {
    padding-top: 42px;
  }

  .qr-shell {
    margin-top: 42px;
  }

  .qr-preview-row {
    flex-direction: column;
  }
}
</style>
