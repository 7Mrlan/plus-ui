<template>
  <section class="workspace-section" :aria-labelledby="titleId">
    <div class="workspace-section__head">
      <h2 :id="titleId">{{ title }}</h2>
      <slot name="action" />
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  /** 标题元素 id，用于 section 的 aria-labelledby 可访问性关联。 */
  titleId: string;
  /** 分区标题，由父级按当前语言传入。 */
  title: string;
}>();
</script>

<style scoped lang="scss">
.workspace-section {
  display: grid;
  gap: 12px;
}

.workspace-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  h2 {
    margin: 0;
    color: #101828;
    font-size: 16px;
    font-weight: 760;
    line-height: 1.25;
  }
}

:global(html.dark) .workspace-section__head h2 {
  color: #f8fafc;
}

@media (max-width: 760px) {
  .workspace-section__head {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
