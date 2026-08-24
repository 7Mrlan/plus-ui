<template>
  <article class="workspace-app-card" :class="`workspace-app-card--${variant}`" :style="cardDelayStyle">
    <a
      class="workspace-app-card__main"
      :href="launchHref || undefined"
      :target="launchHref ? '_blank' : undefined"
      :rel="launchHref ? 'noopener noreferrer' : undefined"
      :aria-disabled="!launchHref"
      @click="handleMainClick"
    >
      <span class="workspace-app-card__logo" :style="logoStyle">
        <img v-if="iconUrl" :src="iconUrl" alt="" />
        <span v-else>{{ logoText }}</span>
      </span>
      <span class="workspace-app-card__content">
        <span class="workspace-app-card__name">{{ app.appName || t('app.workspace.unnamedApp') }}</span>
        <span class="workspace-app-card__meta">{{ metaText }}</span>
      </span>
      <el-icon v-if="variant === 'recent'" class="workspace-app-card__arrow" aria-hidden="true"><ArrowRight /></el-icon>
    </a>
    <button
      v-if="variant !== 'recent'"
      type="button"
      class="workspace-app-card__favorite"
      :class="{ 'is-active': favorite, 'is-visible': showFavoriteAction }"
      :disabled="favoriteChanging"
      :aria-label="favoriteAriaLabel"
      @click="$emit('toggle-favorite', app)"
    >
      <el-icon>
        <StarFilled v-if="favorite" />
        <Star v-else />
      </el-icon>
    </button>
  </article>
</template>

<script setup lang="ts">
import { ArrowRight, Star, StarFilled } from '@element-plus/icons-vue';
import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import {
  formatVisitTime,
  getApplicationLogoStyle,
  getApplicationLogoText,
  getCardDelayStyle,
  getCategoryLabel,
  toApplicationIconDisplayUrl,
  tryResolveApplicationLaunchHref
} from '../utils/applicationPresentation';
import type { WorkspaceAppCardVariant } from '../types';
import { useAppI18n } from '@/utils/i18n';

const props = defineProps<{
  /** 工作台应用数据，来自当前用户可访问应用列表。 */
  app: UserOAuthAppVO;
  /** 卡片展示场景，recent 会隐藏收藏按钮并展示最近访问时间。 */
  variant: WorkspaceAppCardVariant;
  /** 当前卡片序号，用于生成轻量入场延迟。 */
  index: number;
  /** 应用图标资源基础地址，组件只负责拼接展示 URL，不发起业务请求。 */
  iconBaseUrl: string;
  /** 应用分类字典选项，用于把后端分类值转成当前语言标签。 */
  dictOptions: DictDataOption[];
  /** 当前应用是否已收藏，父级持有最终状态。 */
  favorite: boolean;
  /** 收藏请求进行中标记，防止同一应用被重复点击提交。 */
  favoriteChanging: boolean;
  /** 是否展示收藏按钮；键盘聚焦仍会保留可访问入口。 */
  showFavoriteAction: boolean;
}>();
const { t } = useAppI18n();

const emit = defineEmits<{
  /** 应用授权地址缺失时触发，父级负责给出兜底错误提示。 */
  launch: [app: UserOAuthAppVO];
  /** 点击收藏按钮时触发，父级负责调用收藏接口并更新状态。 */
  'toggle-favorite': [app: UserOAuthAppVO];
}>();

// 工作台卡片延迟只用于入场动效错峰，不能影响应用真实排序。
const cardDelayStyle = computed(() => getCardDelayStyle(props.index));
// 应用 Logo 背景色由应用配置推导，缺失时提供稳定占位色避免视觉跳变。
const logoStyle = computed(() => getApplicationLogoStyle(props.app));
const iconUrl = computed(() => toApplicationIconDisplayUrl(props.iconBaseUrl, props.app.appIcon));
const logoText = computed(() => getApplicationLogoText(props.app));
// 分类文案在卡片边界归一化，避免父级列表同时处理空分类和默认分类。
const categoryLabel = computed(() =>
  getCategoryLabel(props.app.appCategory, props.dictOptions, t('app.workspace.uncategorized'))
);
const metaText = computed(() =>
  props.variant === 'recent' ? formatVisitTime(props.app.lastVisitTime, t('app.workspace.noVisitRecord')) : categoryLabel.value
);
// 收藏按钮的可访问名称随状态变化，屏幕阅读器才能区分添加和取消收藏。
const favoriteAriaLabel = computed(() => {
  const appName = props.app.appName || t('app.workspace.unnamedApp');
  return t(props.favorite ? 'app.applicationCenter.unfavorite' : 'app.applicationCenter.favorite', {
    name: appName
  });
});
// 跳转 href：包含 authorizeUrl 校验与前端 SSO 路由转换。
const launchHref = computed(() => tryResolveApplicationLaunchHref(props.app));

/**
 * 卡片主体点击处理：
 * - 存在合法 href 时，交由浏览器原生 a 标签行为（新标签页打开、支持复制链接等）；
 * - authorizeUrl 缺失时，阻止默认跳转并通知父级兜底报错。
 */
function handleMainClick(event: MouseEvent): void {
  if (!launchHref.value) {
    event.preventDefault();
    emit('launch', props.app);
  }
}
</script>

<style scoped lang="scss">
.workspace-app-card {
  position: relative;
  overflow: hidden;
  min-height: 74px;
  border: 1px solid rgb(16 24 40 / 8%);
  border-radius: 16px;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 92%), rgb(255 255 255 / 72%)),
    linear-gradient(135deg, var(--app-logo-soft), transparent 48%);
  box-shadow:
    0 10px 24px rgb(28 39 64 / 7%),
    inset 0 1px 0 rgb(255 255 255 / 92%);
  opacity: 0;
  transform: translateY(6px);
  animation: app-card-rise 0.24s cubic-bezier(0.23, 1, 0.32, 1) forwards;
  animation-delay: var(--card-delay);
  transition: transform 0.18s cubic-bezier(0.23, 1, 0.32, 1);

  &::before {
    position: absolute;
    inset: 0;
    content: '';
    background: linear-gradient(110deg, transparent 0%, transparent 28%, rgb(255 255 255 / 74%) 45%, transparent 62%);
    opacity: 0;
    transform: translateX(-28%);
    transition:
      opacity 0.18s cubic-bezier(0.23, 1, 0.32, 1),
      transform 0.22s cubic-bezier(0.23, 1, 0.32, 1);
    pointer-events: none;
  }

  &::after {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    content: '';
    pointer-events: none;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 58%);
  }

  &:focus-within {
    border-color: var(--app-logo-ring);
    background:
      linear-gradient(180deg, rgb(255 255 255 / 98%), rgb(255 255 255 / 84%)),
      linear-gradient(135deg, var(--app-logo-soft), transparent 52%);
    box-shadow:
      0 22px 46px rgb(28 39 64 / 14%),
      0 0 0 4px var(--app-logo-soft),
      inset 0 1px 0 rgb(255 255 255 / 96%);

    &::before {
      opacity: 1;
      transform: translateX(0);
    }
  }
}

.workspace-app-card__main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 74px;
  gap: 12px;
  padding: 13px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
  text-decoration: none;

  &:link,
  &:visited,
  &:hover,
  &:active {
    color: inherit;
    text-decoration: none;
  }

  &:focus-visible {
    outline: 2px solid rgb(10 132 255 / 32%);
    outline-offset: -4px;
  }
}

.workspace-app-card--favorite,
.workspace-app-card--catalog {
  min-height: 88px;

  .workspace-app-card__main {
    min-height: 88px;
    padding-right: 48px;
  }
}

.workspace-app-card__logo {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  overflow: hidden;
  border-radius: 12px;
  background:
    linear-gradient(135deg, rgb(255 255 255 / 18%), transparent),
    var(--app-logo-color);
  color: #fff;
  font-size: 13px;
  font-weight: 760;
  box-shadow:
    0 10px 22px var(--app-logo-shadow),
    inset 0 1px 0 rgb(255 255 255 / 28%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.workspace-app-card__content {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.workspace-app-card__name {
  overflow: hidden;
  color: #101828;
  font-size: 14px;
  font-weight: 720;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-app-card__meta {
  overflow: hidden;
  color: #667085;
  font-size: 12px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-app-card__arrow {
  margin-left: auto;
  color: #98a2b3;
  font-size: 16px;
  transition: transform 0.18s cubic-bezier(0.23, 1, 0.32, 1);
}

.workspace-app-card__favorite {
  position: absolute;
  z-index: 2;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: rgb(255 255 255 / 74%);
  color: #98a2b3;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 0.16s cubic-bezier(0.23, 1, 0.32, 1),
    transform 0.16s cubic-bezier(0.23, 1, 0.32, 1);

  .el-icon {
    font-size: 18px;
  }

  &:focus-visible {
    background: rgb(10 132 255 / 10%);
    color: #0a84ff;
    box-shadow: 0 8px 18px rgb(10 132 255 / 12%);
    outline: none;
    opacity: 1;
    pointer-events: auto;
  }

  &.is-active {
    color: #0a84ff;
  }

  &:focus-visible {
    transform: scale(1.05);
  }

  &.is-visible {
    opacity: 1;
    pointer-events: auto;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.58;
  }
}

.workspace-app-card:focus-within .workspace-app-card__favorite {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: hover) and (pointer: fine) {
  .workspace-app-card:hover .workspace-app-card__favorite {
    opacity: 1;
    pointer-events: auto;
  }

  .workspace-app-card:hover {
    border-color: var(--app-accent-strong);
    background:
      linear-gradient(180deg, rgb(255 255 255 / 98%), rgb(255 255 255 / 84%)),
      linear-gradient(135deg, var(--app-logo-soft), transparent 52%);
    box-shadow:
      0 22px 46px rgb(28 39 64 / 14%),
      0 0 0 4px var(--app-logo-soft),
      inset 0 1px 0 rgb(255 255 255 / 96%);
    transform: translateY(-3px);

    &::before {
      opacity: 1;
      transform: translateX(0);
    }

    .workspace-app-card__arrow {
      transform: translateX(2px);
    }
  }

  .workspace-app-card__favorite:hover {
    background: rgb(10 132 255 / 10%);
    color: #0a84ff;
    box-shadow: 0 8px 18px rgb(10 132 255 / 12%);
    opacity: 1;
    pointer-events: auto;
    transform: scale(1.04);
  }
}

@keyframes app-card-rise {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

:global(html.dark) .workspace-app-card {
  border-color: rgb(255 255 255 / 10%);
  background:
    linear-gradient(180deg, rgb(30 41 59 / 82%), rgb(15 23 42 / 72%)),
    linear-gradient(135deg, var(--app-logo-soft), transparent 52%);
  box-shadow:
    0 16px 36px rgb(0 0 0 / 22%),
    inset 0 1px 0 rgb(255 255 255 / 8%);
}

:global(html.dark) .workspace-app-card:focus-within {
  background: rgb(30 41 59 / 88%);
}

@media (hover: hover) and (pointer: fine) {
  :global(html.dark) .workspace-app-card:hover {
    background: rgb(30 41 59 / 88%);
  }
}

:global(html.dark) .workspace-app-card__name {
  color: #f8fafc;
}

:global(html.dark) .workspace-app-card__meta {
  color: #a6b1c2;
}

:global(html.dark) .workspace-app-card__favorite {
  background: rgb(15 23 42 / 64%);
}
</style>
