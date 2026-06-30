<template>
  <hyn-dialog
    v-model="open"
    :title="t('app.monitorOperlog.detailTitle')"
    width="700px"
    :show-footer="false"
    close-on-click-modal
    @closed="info = null"
  >
    <el-descriptions v-if="info" :column="1" border>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.status')">
        <template #default>
          <el-tag v-if="info.status === 0" type="success">{{ t('app.monitorOperlog.status.normal') }}</el-tag>
          <el-tag v-else-if="info.status === 1" type="danger">{{ t('app.monitorOperlog.status.failed') }}</el-tag>
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.loginInfo')">
        <template #default>
          {{ info.operName }} / {{ info.deptName }} / {{ info.operIp }} / {{ info.operLocation }}
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.requestInfo')">
        <template #default>{{ info.requestMethod }} {{ info.operUrl }}</template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.operationModule')">
        <template #default>{{ info.title }} / {{ typeFormat(info) }}</template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.operationMethod')">
        <template #default>
          {{ info.method }}
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.requestParams')">
        <template #default>
          <div class="max-h-300px overflow-y-auto">
            <VueJsonPretty :data="formatToJsonObject(info.operParam)" />
          </div>
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.responseParams')">
        <template #default>
          <div class="max-h-300px overflow-y-auto">
            <VueJsonPretty :data="formatToJsonObject(info.jsonResult)" />
          </div>
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.costTime')">
        <template #default>
          <span>{{ info.costTime }}ms</span>
        </template>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.monitorOperlog.detail.operationTime')">
        <template #default>{{ parseTime(info.operTime) }}</template>
      </el-descriptions-item>
      <el-descriptions-item v-if="info.status === 1" :label="t('app.monitorOperlog.detail.errorInfo')">
        <template #default>
          <span class="text-danger">{{ info.errorMsg }}</span>
        </template>
      </el-descriptions-item>
    </el-descriptions>
  </hyn-dialog>
</template>

<script setup lang="ts">
import VueJsonPretty from 'vue-json-pretty';
import type { OperLogForm } from '@/api/monitor/operlog/types';
import 'vue-json-pretty/lib/styles.css';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime, selectDictLabel } from '@/utils/platform';

const open = ref(false);
const info = ref<OperLogForm | null>(null);
const { t } = useAppI18n();
function openDialog(row: OperLogForm) {
  info.value = row;
  open.value = true;
}

function closeDialog() {
  open.value = false;
}

defineExpose({
  openDialog,
  closeDialog
});

/**
 * json转为对象
 * @param data 原始数据
 */
function formatToJsonObject(data: string) {
  try {
    return JSON.parse(data);
  } catch (error) {
    return data;
  }
}

/**
 * 字典信息
 */
const { sys_oper_type } = toRefs<any>(useDict('sys_oper_type'));
const typeFormat = (row: OperLogForm) => {
  return selectDictLabel(sys_oper_type.value, row.businessType);
};
</script>

<style lang="scss" scoped>
/**
label宽度固定
*/
:deep(.el-descriptions__label) {
  min-width: 100px;
}
/**
文字超过 换行显示
*/
:deep(.el-descriptions__content) {
  max-width: 300px;
}
</style>
