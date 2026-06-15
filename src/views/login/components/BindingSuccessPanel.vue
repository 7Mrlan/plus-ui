<template>
  <div class="success-page">
    <div class="success-shell">
      <section class="success-art" aria-label="绑定成功插画">
        <img :src="lockArtwork" alt="" />
      </section>
      <section class="success-content" aria-label="绑定成功">
        <div class="success-check">
          <span></span>
        </div>
        <h2>绑定成功</h2>
        <p v-if="hasSystemToken">将为您自动跳转系统页面</p>
        <p v-else>绑定流程已跑通，等待后端返回系统登录凭证后自动跳转</p>
        <el-button v-if="!hasSystemToken" class="back-button" type="primary" plain @click="$emit('back-account')">
          返回账号登录
        </el-button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import lockArtwork from '@/assets/login/lock.png';

defineProps<{
  hasSystemToken: boolean;
}>();

defineEmits<{
  (e: 'back-account'): void;
}>();
</script>

<style lang="scss" scoped>
.success-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px 88px;
  background: #fff;
}

.success-shell {
  width: min(1780px, 100%);
  min-height: min(860px, calc(100vh - 128px));
  display: grid;
  grid-template-columns: minmax(360px, 0.82fr) minmax(520px, 1.18fr);
  overflow: hidden;
  border-radius: 22px;
  background: #fff;
}

.success-art {
  min-height: 760px;
  overflow: hidden;
  background: #eaf3ff;
}

.success-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.78;
}

.success-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #303133;
  text-align: center;
}

.success-check {
  width: 110px;
  height: 110px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #17c964;
}

.success-check span {
  width: 46px;
  height: 24px;
  border-left: 8px solid #fff;
  border-bottom: 8px solid #fff;
  transform: rotate(-45deg) translate(4px, -4px);
}

.success-content h2 {
  margin: 78px 0 24px;
  font-size: 38px;
  line-height: 1.2;
}

.success-content p {
  margin: 0;
  max-width: 420px;
  font-size: 24px;
  line-height: 1.6;
}

.back-button {
  margin-top: 34px;
}

@media (max-width: 960px) {
  .success-page {
    padding: 24px 14px 80px;
  }

  .success-shell {
    grid-template-columns: 1fr;
  }

  .success-art {
    min-height: 320px;
  }
}

@media (max-width: 640px) {
  .success-art {
    display: none;
  }

  .success-content {
    min-height: 520px;
    padding: 42px 18px;
  }
}
</style>
