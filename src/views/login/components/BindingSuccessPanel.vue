<template>
  <div class="success-page">
    <div class="success-shell">
      <section class="success-art" aria-label="绑定成功插画">
        <img :src="successArtwork" alt="" />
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
import successArtwork from '@/assets/login/design-bind-sucess.png';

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
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  overflow: hidden;
  background: #fff;
}

.success-shell {
  --success-y: min(calc(100vw / 1920), calc(100vh / 1177));
  --success-y: min(calc(100vw / 1920), calc(100dvh / 1177));

  width: 100%;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 41.666667%) minmax(0, 58.333333%);
  overflow: hidden;
  background: #fff;
}

.success-art {
  position: relative;
  min-height: 0;
  height: calc(var(--success-y) * 1080);
  align-self: start;
  overflow: hidden;
  background: #fff;
}

.success-art img {
  position: absolute;
  top: 0;
  left: 0;
  width: 240%;
  max-width: none;
  height: calc(var(--success-y) * 1177);
  transform: none;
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
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: #fff;
  }

  .success-shell {
    width: 100%;
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    display: block;
    overflow: visible;
    background: #fff;
  }

  .success-art {
    display: none;
  }

  .success-content {
    min-height: 100vh;
    min-height: 100dvh;
    padding: 42px 18px;
    border-radius: 0;
  }
}

@media (max-width: 640px) {
  .success-page,
  .success-shell {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    overflow: hidden;
    background: #fff;
  }

  .success-content {
    min-height: 100vh;
    min-height: 100dvh;
    padding: 42px 18px;
    border-radius: 0;
  }
}
</style>
