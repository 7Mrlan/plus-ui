<template>
  <div ref="codeBlockRef" class="hyn-doc-code" :class="`is-${resolvedHeightMode}`">
    <div class="hyn-doc-code__bar">
      <span class="hyn-doc-code__title">{{ title }}</span>
      <span class="hyn-doc-code__meta">
        <span class="hyn-doc-code__language">{{ resolvedLanguage }}</span>
        <button type="button" class="hyn-doc-code__copy" @click="copyCode">{{ copyText }}</button>
      </span>
    </div>
    <div class="hyn-doc-code__body">
      <highlightjs v-if="isVisible" :language="resolvedLanguage" :code="code" />
      <pre v-else aria-hidden="true"><code>{{ code }}</code></pre>
    </div>
  </div>
</template>

<script setup name="HynDocCodeBlock" lang="ts">
interface Props {
  title: string;
  code: string;
  language?: string;
  heightMode?: 'compact' | 'normal' | 'expanded';
}

const props = defineProps<Props>();
const copyText = ref('Copy');
const codeBlockRef = ref<HTMLElement | null>(null);
const isVisible = ref(false);
let observer: IntersectionObserver | undefined;
let copyResetTimer: number | undefined;

const resolvedLanguage = computed(() => props.language ?? 'typescript');
const resolvedHeightMode = computed(() => props.heightMode ?? 'normal');

/**
 * 代码块进入视口前先渲染轻量文本，避免大型文档页一次性执行全部高亮。
 */
const startLazyHighlight = (): void => {
  if (typeof IntersectionObserver === 'undefined') {
    isVisible.value = true;
    return;
  }

  observer = new IntersectionObserver(
    entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        isVisible.value = true;
        observer?.disconnect();
        observer = undefined;
      }
    },
    { rootMargin: '240px 0px' }
  );

  if (codeBlockRef.value) {
    observer.observe(codeBlockRef.value);
  }
};

/**
 * 复制当前代码块的原始内容，视觉自动换行不会影响复制结果。
 */
const copyCode = async (): Promise<void> => {
  await navigator.clipboard.writeText(props.code);
  copyText.value = 'Copied';
  if (copyResetTimer) {
    window.clearTimeout(copyResetTimer);
  }
  copyResetTimer = window.setTimeout(() => {
    copyText.value = 'Copy';
  }, 1200);
};

onMounted(() => {
  startLazyHighlight();
});

onBeforeUnmount(() => {
  observer?.disconnect();
  if (copyResetTimer) {
    window.clearTimeout(copyResetTimer);
  }
});
</script>
