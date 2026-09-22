<template>
  <!-- 角色分配用户弹窗的页面级薄壳：真实弹窗已封装为 RoleSelectUserDialog，便于其他页面复用。 -->
  <role-select-user-dialog ref="dialogRef" :role-id="roleId" @ok="emit('ok')" />
</template>

<script setup name="SelectUser" lang="ts">
import RoleSelectUserDialog from './RoleSelectUserDialog.vue';

const props = defineProps<{
  /** 当前要分配用户的角色主键，透传给弹窗组件用于查询和授权提交。 */
  roleId: string | number;
}>();

const emit = defineEmits<{
  /** 授权成功后通知父页刷新已授权用户列表。 */
  ok: [];
}>();

/** 弹窗组件实例，show() 调用直接转发，保持与原 selectUser 完全一致的外部协议。 */
const dialogRef = ref<InstanceType<typeof RoleSelectUserDialog>>();

/** 打开授权用户选择弹窗。 */
function show(): void {
  dialogRef.value?.show();
}

defineExpose({
  show
});
</script>
