<template>
  <div class="scan-page">
    <section class="scan-card" aria-label="钉钉扫码登录">
      <div class="scan-card-top">
        <div class="scan-tabs">
          <button type="button" @click="$emit('account-click')">账号登录</button>
          <strong>扫码登录</strong>
        </div>
        <div class="scan-language">
          <lang-select />
        </div>
      </div>

      <div class="scan-main">
        <img class="scan-logo" :src="dingtalkIcon" alt="" />
        <h2>使用钉钉扫码或点击头像授权登录</h2>
        <p>继续使用钉钉文档</p>

        <div class="qr-shell">
          <div :id="containerId" class="qr-container">
            <div v-if="status === 'idle'" class="qr-placeholder">
              <span>等待加载钉钉二维码</span>
            </div>
            <div v-else-if="status === 'loading'" class="qr-placeholder">
              <span>正在准备钉钉登录...</span>
            </div>
            <div v-else-if="status === 'waiting'" class="qr-placeholder">
              <span>已获取扫码结果，正在验证身份...</span>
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
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px 88px;
  background: #fff;
}

.scan-card {
  width: min(620px, 100%);
  min-height: 775px;
  padding: 14px 32px 38px;
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  background: #fff;
}

.scan-card-top {
  position: relative;
  min-height: 42px;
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
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  color: #4e5661;
  font-size: 16px;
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
  width: 96px;
  height: 32px;
  color: #8c939d;
}

.scan-main {
  padding-top: 78px;
  text-align: center;
}

.scan-logo {
  width: 64px;
  height: 64px;
  border-radius: 14px;
}

.scan-main h2 {
  margin: 20px 0 8px;
  color: #1f2329;
  font-size: 26px;
  line-height: 1.3;
}

.scan-main p {
  margin: 0;
  color: #303133;
  font-size: 18px;
}

.qr-shell {
  margin: 76px auto 0;
  width: min(454px, 100%);
  min-height: 222px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-container {
  min-width: 300px;
  min-height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-placeholder {
  width: 300px;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7d838d;
  border: 1px dashed #d5d9e2;
  border-radius: 12px;
  background: #fafcff;
}

.scan-alert {
  margin: 22px auto 0;
  width: min(454px, 100%);
  text-align: left;
}

.scan-actions {
  margin-top: 26px;
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.scan-options {
  margin-top: 36px;
  display: flex;
  justify-content: center;
  gap: 86px;
  color: #8c939d;
  font-size: 16px;
}

.scan-links {
  margin-top: 76px;
  display: flex;
  justify-content: center;
  gap: 34px;
  color: #8c939d;
  font-size: 16px;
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
    padding: 18px 12px 56px;
  }

  .scan-card {
    min-height: auto;
    padding: 14px 16px 28px;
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
}
</style>
