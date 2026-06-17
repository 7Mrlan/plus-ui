<template>
  <component :is="type" v-bind="linkProps()" @pointerdown="handleNavigationIntent" @click="handleNavigationIntent">
    <slot />
  </component>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import { markNavigationIntent } from '@/utils/navigationIntent';
import { isExternal } from '@/utils/validate';

const props = defineProps({
  to: {
    type: [String, Object],
    required: true
  }
});

const isExt = computed(() => {
  return isExternal(props.to as string);
});

const type = computed(() => {
  if (isExt.value) {
    return 'a';
  }
  return 'router-link';
});

function linkProps() {
  if (isExt.value) {
    return {
      href: props.to,
      target: '_blank',
      rel: 'noopener'
    };
  }
  return {
    to: props.to
  };
}

function handleNavigationIntent(event: PointerEvent | MouseEvent): void {
  if (isExt.value || event.button !== 0) {
    return;
  }
  markNavigationIntent(props.to as RouteLocationRaw);
}
</script>
