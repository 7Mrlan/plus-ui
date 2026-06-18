<template>
  <component
    :is="type"
    v-bind="linkProps()"
    @pointerdown="handlePointerNavigation"
    @click.capture="handleClickNavigation"
  >
    <slot />
  </component>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import { markNavigationIntent, navigateAfterVisualFeedback } from '@/utils/navigationIntent';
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

function shouldHandlePrimaryNavigation(event: PointerEvent | MouseEvent): boolean {
  return !isExt.value && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function handlePointerNavigation(event: PointerEvent): void {
  if (!shouldHandlePrimaryNavigation(event)) {
    return;
  }
  markNavigationIntent(props.to as RouteLocationRaw);
}

function handleClickNavigation(event: MouseEvent): void {
  if (!shouldHandlePrimaryNavigation(event)) {
    return;
  }
  event.preventDefault();
  navigateAfterVisualFeedback(props.to as RouteLocationRaw, false);
}
</script>
