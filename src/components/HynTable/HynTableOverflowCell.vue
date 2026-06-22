<template>
  <el-tooltip
    v-if="shouldShowTooltip"
    :content="content"
    effect="dark"
    placement="top"
    :persistent="false"
    :show-after="300"
    teleported
  >
    <div
      :key="content"
      ref="cellTextRef"
      class="hyn-table__cell-text"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    >
      <slot />
    </div>
  </el-tooltip>
  <div
    v-else
    :key="content"
    ref="cellTextRef"
    class="hyn-table__cell-text"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    content: string;
    disabled?: boolean;
  }>(),
  {
    disabled: false
  }
);

const cellTextRef = ref<HTMLDivElement>();
const overflowing = ref(false);
const hovering = ref(false);
const shouldShowTooltip = computed(() => !props.disabled && props.content !== '' && hovering.value && overflowing.value);

/** 鼠标进入时按真实 DOM 尺寸判断是否溢出，避免非截断内容也弹出 tooltip。 */
function refreshOverflowState(): void {
  const element = cellTextRef.value;
  if (!element) {
    overflowing.value = false;
    return;
  }
  overflowing.value = element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
}

function handleMouseEnter(): void {
  hovering.value = true;
  void nextTick(refreshOverflowState);
}

function handleMouseLeave(): void {
  hovering.value = false;
  overflowing.value = false;
}

watch(
  () => props.content,
  () => {
    hovering.value = false;
    overflowing.value = false;
  },
  { flush: 'sync' }
);
</script>

<style lang="scss" scoped>
.hyn-table__cell-text {
  display: block;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
