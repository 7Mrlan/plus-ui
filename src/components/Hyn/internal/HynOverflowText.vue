<template>
  <el-tooltip
    v-if="shouldWrapTooltip"
    :content="content"
    :disabled="tooltipDisabled"
    effect="dark"
    placement="top"
    :persistent="false"
    :show-after="300"
    teleported
  >
    <component
      :is="tag"
      ref="textRef"
      class="hyn-overflow-text"
      :class="modeClass"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    >
      <slot>{{ content }}</slot>
    </component>
  </el-tooltip>
  <component
    :is="tag"
    v-else
    ref="textRef"
    class="hyn-overflow-text"
    :class="modeClass"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <slot>{{ content }}</slot>
  </component>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { HynTextOverflowMode } from '../shared/overflow';

const props = withDefaults(
  defineProps<{
    content: string;
    mode: HynTextOverflowMode;
    tag?: 'span' | 'div';
  }>(),
  {
    tag: 'span'
  }
);

const textRef = ref<HTMLElement>();
const overflowing = ref(false);
const modeClass = computed(() => `is-overflow-${props.mode}`);
const shouldWrapTooltip = computed(() => props.mode === 'ellipsis' && props.content !== '');
const tooltipDisabled = computed(() => !overflowing.value);

/** 鼠标进入时读取真实 DOM 尺寸，只对已经被省略的文本展示 tooltip。 */
function refreshOverflowState(): void {
  const element = textRef.value;
  if (!element || props.mode !== 'ellipsis') {
    overflowing.value = false;
    return;
  }
  overflowing.value = element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
}

function handleMouseEnter(): void {
  void nextTick(refreshOverflowState);
}

function handleMouseLeave(): void {
  overflowing.value = false;
}

watch(
  () => [props.content, props.mode] as const,
  () => {
    overflowing.value = false;
  },
  { flush: 'sync' }
);
</script>

<style lang="scss" scoped>
.hyn-overflow-text {
  display: block;
  width: 100%;
  min-width: 0;
  line-height: inherit;
}

.hyn-overflow-text.is-overflow-fit {
  overflow: visible;
  text-overflow: clip;
  white-space: nowrap;
}

.hyn-overflow-text.is-overflow-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hyn-overflow-text.is-overflow-wrap {
  overflow: visible;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
