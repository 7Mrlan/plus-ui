<template>
  <article class="workspace-app-card" :class="`workspace-app-card--${variant}`" :style="cardDelayStyle">
    <button type="button" class="workspace-app-card__main" @click="$emit('launch', app)">
      <span class="workspace-app-card__logo" :style="logoStyle">
        <img v-if="iconUrl" :src="iconUrl" alt="" />
        <span v-else>{{ logoText }}</span>
      </span>
      <span class="workspace-app-card__content">
        <span class="workspace-app-card__name">{{ app.appName || t('app.workspace.unnamedApp') }}</span>
        <span class="workspace-app-card__meta">{{ metaText }}</span>
      </span>
      <el-icon v-if="variant === 'recent'" class="workspace-app-card__arrow" aria-hidden="true"><ArrowRight /></el-icon>
    </button>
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
  toApplicationIconDisplayUrl
} from '../utils/applicationPresentation';
import type { WorkspaceAppCardVariant } from '../types';
import { useAppI18n } from '@/utils/i18n';

const props = defineProps<{
  app: UserOAuthAppVO;
  variant: WorkspaceAppCardVariant;
  index: number;
  iconBaseUrl: string;
  dictOptions: DictDataOption[];
  favorite: boolean;
  favoriteChanging: boolean;
  showFavoriteAction: boolean;
}>();
const { t } = useAppI18n();

defineEmits<{
  launch: [app: UserOAuthAppVO];
  'toggle-favorite': [app: UserOAuthAppVO];
}>();

const cardDelayStyle = computed(() => getCardDelayStyle(props.index));
const logoStyle = computed(() => getApplicationLogoStyle(props.app));
const iconUrl = computed(() => toApplicationIconDisplayUrl(props.iconBaseUrl, props.app.appIcon));
const logoText = computed(() => getApplicationLogoText(props.app));
const categoryLabel = computed(() =>
  getCategoryLabel(props.app.appCategory, props.dictOptions, t('app.workspace.uncategorized'))
);
const metaText = computed(() =>
  props.variant === 'recent' ? formatVisitTime(props.app.lastVisitTime, t('app.workspace.noVisitRecord')) : categoryLabel.value
);
const favoriteAriaLabel = computed(() => {
  const appName = props.app.appName || t('app.workspace.unnamedApp');
  return t(props.favorite ? 'app.applicationCenter.unfavorite' : 'app.applicationCenter.favorite', {
    name: appName
  });
});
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
    border-color: var(--app-logo-ring);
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
