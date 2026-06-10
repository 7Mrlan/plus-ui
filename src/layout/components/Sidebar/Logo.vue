<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition :enter-active-class="animateConfig.logoAnimate.enter" mode="out-in">
      <router-link v-if="collapse" key="collapse" class="sidebar-logo-link" to="/">
        <span class="sidebar-logo-mark">S</span>
      </router-link>
      <router-link v-else key="expand" class="sidebar-logo-link" to="/">
        <span class="sidebar-logo-mark">S</span>
        <h1 class="sidebar-title">
          {{ title }}
        </h1>
      </router-link>
    </transition>
  </div>
</template>

<script setup lang="ts">
import animateConfig from '@/animate';

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
});

const title = 'SSO统一认证';
</script>

<style lang="scss" scoped>
.sidebarLogoFade-enter-active {
  transition: opacity 1.5s;
}

.sidebarLogoFade-enter,
.sidebarLogoFade-leave-to {
  opacity: 0;
}

.sidebar-logo-container {
  position: relative;
  flex-shrink: 0;
  height: var(--app-sidebar-logo-height);
  line-height: var(--app-sidebar-logo-height);
  padding: 0;
  margin-top: 0;
  background: transparent;
  overflow: hidden;
  margin-bottom: 0;

  & .sidebar-logo-link {
    height: 100%;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    padding: 0 20px;
    border-radius: 0;
    background: transparent;
    border: 0;
    box-sizing: border-box;

    & .sidebar-logo-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
      border-radius: var(--app-radius-md);
      background: var(--app-accent-strong);
      color: #ffffff;
      font-size: 22px;
      font-weight: 700;
      line-height: 1;
    }

    & .sidebar-title {
      display: inline-block;
      margin: 0;
      color: var(--app-text-title);
      font-weight: 600;
      line-height: 1;
      font-size: 16px;
      letter-spacing: 0;
      font-family:
        'Source Han Sans CN',
        'Microsoft YaHei',
        'PingFang SC',
        sans-serif;
      vertical-align: middle;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  &.collapse {
    .sidebar-logo-link {
      padding: 0;
      justify-content: center;
    }

    .sidebar-logo-mark {
      margin-right: 0;
    }

    .sidebar-title {
      display: none;
    }
  }
}
</style>
