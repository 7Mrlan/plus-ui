<template>
  <hyn-crud-page :schema="schema" @action="handleAction">
    <!-- 单元格：schema 列写 slot: 'status' -->
    <!--
    <template #cell:status="{ row, value }">
      <el-tag>{{ value }}</el-tag>
    </template>
    -->

    <!-- 表单字段：schema 字段写 type: 'slot' -->
    <!--
    <template #field:avatar="{ model }">
      <el-input v-model="model.avatar" />
    </template>
    -->

    <!-- 查看：整体替换内容，作用域 { row, data, loading } -->
    <!--
    <template #detail="{ data }">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="名称">{{ data?.name }}</el-descriptions-item>
      </el-descriptions>
    </template>
    -->
  </hyn-crud-page>
</template>

<script setup lang="ts">
import type { HynCrudActionPayload } from '@/components/Hyn/types';
import schema from './schema';

/** 只处理没有写进 schema.handlers 的自定义动作；异步错误请在这里自行 catch。 */
function handleAction(payload: HynCrudActionPayload): void {
  console.warn('[crud] 未处理的动作', payload.key);
}
</script>
