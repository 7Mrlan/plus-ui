<template>
  <el-scrollbar ref="scrollContainerRef" :vertical="false" class="scroll-container" @wheel.prevent="handleScroll">
    <slot />
  </el-scrollbar>
</template>

<script setup lang="ts">
import type { RouteLocationNormalized } from 'vue-router';

const tagAndTagSpacing = 4;
type LegacyWheelEvent = WheelEvent & {
  wheelDelta?: number;
};

const emits = defineEmits(['scroll', 'updateArrows']);
const scrollContainerRef = ref<ElScrollbarInstance>();

const getScrollWrapper = (): HTMLElement | null => {
  return scrollContainerRef.value?.wrapRef ?? null;
};

const emitScroll = () => {
  emits('scroll');
  emits('updateArrows');
};

onMounted(() => {
  getScrollWrapper()?.addEventListener('scroll', emitScroll, true);
});

onBeforeUnmount(() => {
  getScrollWrapper()?.removeEventListener('scroll', emitScroll, true);
});

const clampScrollTarget = (scrollWrapper: HTMLElement, target: number): number => {
  const maxScrollLeft = Math.max(0, scrollWrapper.scrollWidth - scrollWrapper.clientWidth);
  return Math.min(Math.max(target, 0), maxScrollLeft);
};

const scrollToPosition = (target: number, behavior: ScrollBehavior) => {
  const scrollWrapper = getScrollWrapper();
  if (!scrollWrapper) {
    return;
  }
  scrollWrapper.scrollTo({ left: clampScrollTarget(scrollWrapper, target), behavior });
  if (behavior === 'smooth') {
    setTimeout(() => {
      emits('updateArrows');
    }, 350);
    return;
  }
  requestAnimationFrame(() => {
    emits('updateArrows');
  });
};

const smoothScrollTo = (target: number) => {
  scrollToPosition(target, 'smooth');
};

const immediateScrollTo = (target: number) => {
  scrollToPosition(target, 'auto');
};

/**
 * 判断目标标签是否完整处于可视区域，避免路由快速切换时重复触发滚动。
 */
const isTagFullyVisible = (element: HTMLElement, scrollWrapper: HTMLElement): boolean => {
  const left = element.offsetLeft - tagAndTagSpacing;
  const right = element.offsetLeft + element.offsetWidth + tagAndTagSpacing;
  const visibleLeft = scrollWrapper.scrollLeft;
  const visibleRight = scrollWrapper.scrollLeft + scrollWrapper.clientWidth;
  return left >= visibleLeft && right <= visibleRight;
};

const handleScroll = (e: WheelEvent) => {
  const eventDelta = (e as LegacyWheelEvent).wheelDelta ?? -e.deltaY * 40;
  const scrollWrapper = getScrollWrapper();
  if (!scrollWrapper) {
    return;
  }

  scrollWrapper.scrollLeft += eventDelta / 4;
  emits('updateArrows');
};

const moveToTarget = (currentTag: RouteLocationNormalized) => {
  const scrollWrapper = getScrollWrapper();
  if (!scrollWrapper) {
    return;
  }

  const tagKey = currentTag.fullPath || currentTag.path;
  const tagListDom = Array.from(scrollWrapper.querySelectorAll<HTMLElement>('.tags-view-item'));
  const currentIndex = tagListDom.findIndex(item => item.dataset.tagKey === tagKey);
  if (currentIndex === -1) {
    return;
  }

  const currentElement = tagListDom[currentIndex];
  const firstTag = tagListDom[0];
  const lastTag = tagListDom[tagListDom.length - 1];
  const containerWidth = scrollWrapper.clientWidth;

  if (isTagFullyVisible(currentElement, scrollWrapper)) {
    return;
  }

  if (currentElement === firstTag) {
    immediateScrollTo(0);
    return;
  }

  if (currentElement === lastTag) {
    immediateScrollTo(scrollWrapper.scrollWidth - containerWidth);
    return;
  }

  const prevTag = tagListDom[currentIndex - 1];
  const nextTag = tagListDom[currentIndex + 1];
  if (!prevTag || !nextTag) {
    return;
  }

  const afterNextTagOffsetLeft = nextTag.offsetLeft + nextTag.offsetWidth + tagAndTagSpacing;
  const beforePrevTagOffsetLeft = prevTag.offsetLeft - tagAndTagSpacing;

  if (afterNextTagOffsetLeft > scrollWrapper.scrollLeft + containerWidth) {
    immediateScrollTo(afterNextTagOffsetLeft - containerWidth);
  } else if (beforePrevTagOffsetLeft < scrollWrapper.scrollLeft) {
    immediateScrollTo(beforePrevTagOffsetLeft);
  }
};

const scrollToStart = () => {
  smoothScrollTo(0);
};

const scrollToEnd = () => {
  const scrollWrapper = getScrollWrapper();
  if (!scrollWrapper) {
    return;
  }
  smoothScrollTo(scrollWrapper.scrollWidth - scrollWrapper.clientWidth);
};

const getScrollState = () => {
  const scrollWrapper = getScrollWrapper();
  if (!scrollWrapper) {
    return { canLeft: false, canRight: false };
  }

  return {
    canLeft: scrollWrapper.scrollLeft > 0,
    canRight: scrollWrapper.scrollLeft < scrollWrapper.scrollWidth - scrollWrapper.clientWidth - 1
  };
};

defineExpose({
  moveToTarget,
  scrollToStart,
  scrollToEnd,
  getScrollState
});
</script>

<style lang="scss" scoped>
.scroll-container {
  white-space: nowrap;
  position: relative;
  overflow: hidden;
  width: 100%;

  :deep(.el-scrollbar__bar) {
    bottom: 0;
  }

  :deep(.el-scrollbar__wrap) {
    height: 34px;
  }

  :deep(.el-scrollbar__view) {
    display: flex;
    align-items: center;
    min-width: 100%;
    width: max-content;
  }
}
</style>
