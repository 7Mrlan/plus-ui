<template>
  <div class="sidebar-logo-container" :class="{ collapse: collapse }">
    <transition name="sidebar-logo-fade" mode="out-in">
      <router-link v-if="collapse" key="collapse" class="sidebar-logo-link" to="/">
        <img :src="logoMark" class="sidebar-logo-mark" :alt="logoAlt" />
      </router-link>
      <router-link v-else key="expand" class="sidebar-logo-link" to="/">
        <img :src="logoMark" class="sidebar-logo-mark" :alt="logoAlt" />
        <h1 class="sidebar-title">
          {{ title }}
        </h1>
      </router-link>
    </transition>
  </div>
</template>

<script setup lang="ts">
import logoMark from '@/assets/logo/hynn-logo-mark.png';
import { useAppI18n } from '@/utils/i18n';

defineProps({
  collapse: {
    type: Boolean,
    required: true
  }
});

const { t } = useAppI18n();
const logoAlt = computed(() => t('app.brand.logoAlt'));
const title = computed(() => t('app.brand.title'));
</script>

<style lang="scss" scoped>
.sidebar-logo-fade-enter-active,
.sidebar-logo-fade-leave-active {
  transition: opacity 0.16s cubic-bezier(0.23, 1, 0.32, 1);
}

.sidebar-logo-fade-enter-from,
.sidebar-logo-fade-leave-to {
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
    padding: 0 12px;
    border-radius: 0;
    background: transparent;
    border: 0;
    box-sizing: border-box;
  }

  & .sidebar-logo-mark {
    display: block;
    width: 42px;
    height: 42px;
    flex-shrink: 0;
    object-fit: contain;
  }

  & .sidebar-title {
    display: inline-block;
    min-width: 0;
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
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &.collapse {
    .sidebar-logo-link {
      padding: 0;
      justify-content: center;
    }

    .sidebar-logo-mark {
      margin: 0;
    }

    .sidebar-title {
      display: none;
    }
  }
}
</style>
