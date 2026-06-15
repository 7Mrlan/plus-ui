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
import lockArtwork from '@/assets/login/5cae1c179cf64098b0ace9e7f661a0cf.png@2x.png';

defineProps<{
  hasSystemToken: boolean;
}>();

defineEmits<{
  (e: 'back-account'): void;
}>();
</script>

<style lang="scss" scoped>
.success-page {
  width: 100%;
  min-height: 100vh;
  height: 100vh;
  display: flex;
  align-items: stretch;
  justify-content: center;
  overflow: hidden;
  background: #fff;
}

.success-shell {
  width: 100%;
  height: 100vh;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(360px, 0.82fr) minmax(520px, 1.18fr);
  overflow: hidden;
  background: #fff;
}

.success-art {
  min-height: 0;
  overflow: hidden;
  background: #eaf3ff;
}

.success-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
}

.success-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: clamp(32px, 5vh, 64px);
  border-radius: 22px 0 0 22px;
  background: #fff;
  color: #303133;
  text-align: center;
}

.success-check {
  width: clamp(82px, 10vh, 110px);
  height: clamp(82px, 10vh, 110px);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #17c964;
}

.success-check span {
  width: clamp(34px, 4.2vh, 46px);
  height: clamp(18px, 2.3vh, 24px);
  border-left: clamp(6px, 0.8vh, 8px) solid #fff;
  border-bottom: clamp(6px, 0.8vh, 8px) solid #fff;
  transform: rotate(-45deg) translate(4px, -4px);
}

.success-content h2 {
  margin: clamp(38px, 7vh, 78px) 0 clamp(14px, 2.4vh, 24px);
  font-size: clamp(30px, 2.2vw, 38px);
  line-height: 1.2;
}

.success-content p {
  margin: 0;
  max-width: 420px;
  font-size: clamp(17px, 1.35vw, 24px);
  line-height: 1.6;
}

.back-button {
  margin-top: clamp(22px, 3.2vh, 34px);
}

@media (max-width: 960px) {
  .success-page {
    padding: 0;
  }

  .success-shell {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(220px, 32vh) minmax(0, 1fr);
  }

  .success-art {
    min-height: 0;
  }
}

@media (max-width: 640px) {
  .success-shell {
    grid-template-rows: 1fr;
  }

  .success-art {
    display: none;
  }

  .success-content {
    min-height: 520px;
    padding: 42px 18px;
    border-radius: 0;
  }
}
</style>
