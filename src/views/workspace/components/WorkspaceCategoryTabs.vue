<template>
  <div class="workspace-category-tabs" :aria-label="$t('app.applicationCenter.categoryFilterAria')">
    <button
      v-for="category in categories"
      :key="category.value"
      type="button"
      class="workspace-category-tab"
      :class="{ 'is-active': activeCategory === category.value }"
      @click="$emit('select', category.value)"
    >
      {{ category.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { WorkspaceCategoryOption } from '../types';

defineProps<{
  /** 可选应用分类列表，父级已包含“全部”等聚合项。 */
  categories: WorkspaceCategoryOption[];
  /** 当前选中的分类值，用于高亮对应 tab。 */
  activeCategory: string;
}>();

defineEmits<{
  /** 用户切换分类时触发，父级负责过滤应用列表。 */
  select: [category: string];
}>();
</script>

<style scoped lang="scss">
.workspace-category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: -2px;
}

.workspace-category-tab {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: rgb(255 255 255 / 68%);
  color: var(--workspace-muted);
  cursor: pointer;
  font-size: 13px;
  backdrop-filter: blur(18px);
  transition:
    background 0.18s var(--workspace-ease),
    border-color 0.18s var(--workspace-ease),
    color 0.18s var(--workspace-ease),
    box-shadow 0.18s var(--workspace-ease),
    transform 0.18s var(--workspace-ease);
  &:hover,
  &:focus-visible {
    border-color: rgb(0 122 255 / 18%);
    background: rgb(255 255 255 / 88%);
    color: var(--workspace-accent);
    outline: none;
    transform: translateY(-2px);
  }

  &.is-active {
    border-color: rgb(0 122 255 / 24%);
    background: rgb(0 122 255 / 12%);
    color: var(--workspace-accent);
    box-shadow: 0 8px 20px rgb(0 122 255 / 10%);
  }
}
</style>
