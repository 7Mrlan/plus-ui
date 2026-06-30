<template>
  <HynOverflowText :content="content" mode="ellipsis" tag="div" class="hyn-table__cell-text">
    <slot />
  </HynOverflowText>
</template>

<script setup lang="ts">
import HynOverflowText from '../../internal/HynOverflowText.vue';

defineProps<{
  content: string;
}>();
</script>
