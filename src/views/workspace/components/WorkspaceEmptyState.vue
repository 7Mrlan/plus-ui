<template>
  <div class="workspace-empty-state">
    <span class="workspace-empty-state__icon" aria-hidden="true">
      <el-icon><Box /></el-icon>
    </span>
    <div>
      <strong>{{ title }}</strong>
      <p>{{ description }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Box } from '@element-plus/icons-vue';

defineProps<{
  /** 空状态标题，通常描述当前筛选下没有可展示应用。 */
  title: string;
  /** 空状态说明文案，父级根据场景提供下一步提示。 */
  description: string;
}>();
</script>

<style scoped lang="scss">
.workspace-empty-state {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  min-height: 86px;
  gap: 14px;
  padding: 18px;
  border: 1px dashed rgb(16 24 40 / 10%);
  border-radius: 16px;
  background:
    linear-gradient(135deg, rgb(255 255 255 / 78%), rgb(255 255 255 / 48%)),
    linear-gradient(90deg, rgb(10 132 255 / 8%), transparent 54%);
  color: #667085;
}

.workspace-empty-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: rgb(10 132 255 / 10%);
  color: #0a84ff;

  .el-icon {
    font-size: 22px;
  }
}

strong {
  display: block;
  margin-bottom: 4px;
  color: #101828;
  font-size: 14px;
}

p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

:global(html.dark) .workspace-empty-state {
  border-color: rgb(255 255 255 / 10%);
  background:
    linear-gradient(135deg, rgb(30 41 59 / 70%), rgb(15 23 42 / 58%)),
    linear-gradient(90deg, rgb(10 132 255 / 12%), transparent 54%);
}

:global(html.dark) strong {
  color: #f8fafc;
}
</style>
