<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    :width="width"
    :top="top"
    :destroy-on-close="destroyOnClose"
    :close-on-click-modal="closeOnClickModal"
    append-to-body
    class="hyn-dialog"
    @update:model-value="value => emit('update:modelValue', value)"
    @close="handleClose"
    @closed="emit('closed')"
  >
    <slot />
    <template v-if="showFooter" #footer>
      <slot name="footer">
        <div class="dialog-footer">
          <el-button type="primary" :loading="confirmLoading" @click="handleConfirm">{{ confirmText }}</el-button>
          <el-button @click="handleCancel">{{ cancelText }}</el-button>
        </div>
      </slot>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { HynDialogEmits, HynDialogProps } from './types';

const props = withDefaults(
  defineProps<HynDialogProps>(),
  {
    width: '560px',
    top: undefined,
    confirmText: '确 定',
    cancelText: '取 消',
    confirmLoading: false,
    showFooter: true,
    destroyOnClose: false,
    closeOnClickModal: true
  }
);

const emit = defineEmits<HynDialogEmits>();

/** 触发确认动作，提交 loading 由调用方通过 confirmLoading 控制。 */
function handleConfirm(): void {
  emit('confirm');
}

/** 取消按钮统一关闭弹窗并通知调用方。 */
function handleCancel(): void {
  emit('cancel');
  emit('update:modelValue', false);
}

/** 透出关闭事件，保持调用方清理表单或路由参数的能力。 */
function handleClose(): void {
  emit('close');
}
</script>

<style lang="scss" scoped>
.hyn-dialog {
  :deep(.dialog-form) {
    width: 100%;
  }
}
</style>
