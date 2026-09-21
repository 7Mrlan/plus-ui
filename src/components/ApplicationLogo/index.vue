<template>
  <span
    class="application-logo"
    :class="[`application-logo--${size}`, { 'is-fallback': !shouldRenderImage, 'is-image': shouldRenderImage }]"
    :style="logoStyle"
    aria-hidden="true"
  >
    <img
      v-if="iconUrl"
      :class="{ 'is-loaded': shouldRenderImage }"
      :src="iconUrl"
      alt=""
      loading="lazy"
      decoding="async"
      @load="handleIconLoad"
      @error="handleIconLoadError"
    />
    <span v-if="!shouldRenderImage" class="application-logo__fallback">{{ logoText }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  getApplicationIconDisplayUrl,
  getApplicationLogoStyle,
  getApplicationLogoText,
  type ApplicationLogoSize,
  type ApplicationLogoSource
} from '@/utils/applicationLogo';

/** 应用身份数据和当前布局密度，所有应用入口共享同一渲染协议。 */
const props = defineProps<{
  /** 应用的跨接口身份字段和后端图标路径。 */
  app: ApplicationLogoSource;
  /** 当前容器使用的受控尺寸规格。 */
  size: ApplicationLogoSize;
}>();

/** 图片请求失败时显示占位文字，避免保留破损图片状态。 */
const iconLoadFailed = ref(false);
/** 图片加载完成后才允许真实图标覆盖占位文字。 */
const iconLoaded = ref(false);
/** 应用图标地址由公共解析函数统一处理，确保不同页面共享同一套空值和协议规则。 */
const iconUrl = computed(() => getApplicationIconDisplayUrl(props.app.appIcon));
// Logo 颜色由公共身份函数生成，外层卡片也可继承这些变量保持悬浮态一致。
const logoStyle = computed(() => getApplicationLogoStyle(props.app));
/** 应用标题由公共文案函数统一处理，保证图标失败时仍使用一致的名称占位。 */
const logoText = computed(() => getApplicationLogoText(props.app));
// 只有图片完成 load 才覆盖文字占位，避免 appIcon 非空但网络尚未返回时出现空白。
const shouldRenderImage = computed(() => Boolean(iconUrl.value) && iconLoaded.value && !iconLoadFailed.value);

// 组件复用到另一条应用记录时，允许新的图标地址重新尝试加载，不沿用旧图片的失败状态。
watch(iconUrl, () => {
  iconLoaded.value = false;
  iconLoadFailed.value = false;
});

/** 图片成功加载后再覆盖文字占位，避免网络延迟造成应用入口空白。 */
function handleIconLoad(): void {
  iconLoaded.value = true;
  iconLoadFailed.value = false;
}

/** 图片地址失效时回到同一套占位规则，避免不同页面出现破损图片。 */
function handleIconLoadError(): void {
  iconLoadFailed.value = true;
}
</script>

<style scoped lang="scss">
.application-logo {
  --application-logo-size: 40px;
  --application-logo-radius: 10px;
  --application-logo-font-size: 13px;

  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--application-logo-size);
  height: var(--application-logo-size);
  overflow: hidden;
  border: 0;
  border-radius: var(--application-logo-radius);
  background: linear-gradient(
    145deg,
    var(--app-logo-highlight) 0%,
    var(--app-logo-color) 54%,
    var(--app-logo-deep) 100%
  );
  color: var(--app-logo-ink);
  font-size: var(--application-logo-font-size);
  font-weight: 720;
  letter-spacing: -0.01em;
  line-height: 1;
  box-shadow:
    0 10px 16px -11px var(--app-logo-shadow),
    0 3px 7px -5px rgb(15 23 42 / 34%),
    inset 0 1px 0 rgb(255 255 255 / 42%),
    inset 0 -2px 0 rgb(0 0 0 / 12%);

  &.is-fallback::before {
    position: absolute;
    inset: 1px 1px auto;
    z-index: 1;
    height: 44%;
    border-radius: inherit;
    background: linear-gradient(180deg, rgb(255 255 255 / 30%), rgb(255 255 255 / 0%));
    content: '';
    pointer-events: none;
  }

  &.is-image {
    background: transparent;
    box-shadow: none;
  }

  img {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 0;
    background: transparent;
    object-fit: contain;
    position: absolute;
    inset: 0;
    z-index: 1;
    opacity: 0;
    transition: opacity 0.18s cubic-bezier(0.23, 1, 0.32, 1);

    &.is-loaded {
      opacity: 1;
    }
  }
}

.application-logo--compact {
  --application-logo-size: 32px;
  --application-logo-radius: 8px;
  --application-logo-font-size: 12px;
}

.application-logo--search {
  --application-logo-size: 36px;
  --application-logo-radius: 10px;
  --application-logo-font-size: 12px;
}

.application-logo--standard {
  --application-logo-size: 40px;
  --application-logo-radius: 10px;
  --application-logo-font-size: 13px;
}

.application-logo--switch {
  --application-logo-size: 44px;
  --application-logo-radius: 14px;
  --application-logo-font-size: 13px;
}

.application-logo__fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 2;
  color: var(--app-logo-ink);
  text-shadow:
    0 1px 1px rgb(0 0 0 / 18%),
    0 2px 4px var(--app-logo-shadow),
    0 -1px 0 rgb(255 255 255 / 14%);
}

:global(html.dark) .application-logo {
  box-shadow:
    0 10px 16px -11px var(--app-logo-shadow),
    0 3px 7px -5px rgb(0 0 0 / 44%),
    inset 0 1px 0 rgb(255 255 255 / 42%),
    inset 0 -2px 0 rgb(0 0 0 / 18%);
}

:global(html.dark) .application-logo.is-image {
  box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
  .application-logo img {
    transition-duration: 0.001ms;
  }
}
</style>
