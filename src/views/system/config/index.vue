<template>
  <div class="p-2 app-container system-config-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemConfig.searchKicker') }}</span>
              <h3>{{ t('app.systemConfig.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemConfig.field.configName')" prop="configName">
            <el-input
              v-model="queryParams.configName"
              :placeholder="t('app.systemConfig.placeholder.configName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemConfig.field.configKey')" prop="configKey">
            <el-input
              v-model="queryParams.configKey"
              :placeholder="t('app.systemConfig.placeholder.configKey')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemConfig.field.configType')" prop="configType">
            <el-select v-model="queryParams.configType" :placeholder="t('app.systemConfig.field.configType')" clearable>
              <el-option v-for="dict in sys_yes_no" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.systemConfig.field.createTime')" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              range-separator="-"
              :start-placeholder="t('app.generator.startDate')"
              :end-placeholder="t('app.generator.endDate')"
              :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
            ></el-date-picker>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{ t('app.systemConfig.listKicker') }}</span>
            <h3>{{ t('app.systemConfig.listTitle') }}</h3>
            <p>{{ t('app.systemConfig.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:config:add']" type="primary" plain icon="Plus" @click="handleAdd">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:config:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:config:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['system:config:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <el-button
              v-hasPermi="['system:config:remove']"
              type="danger"
              plain
              icon="Refresh"
              @click="handleRefreshCache"
            >
              {{ t('app.systemConfig.refreshCache') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="configList"
        :columns="configTableColumns"
        :row-key="getConfigRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemConfig.emptyText')"
        @selection-change="handleConfigSelectionChange"
      >
        <template #configType="{ row }">
          <dict-tag :options="sys_yes_no" :value="row.configType" />
        </template>
      </hyn-table>
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <!-- 添加或修改参数配置对话框 -->
    <hyn-dialog
      ref="configDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="640px"
      :model="form"
      :fields="configFormFields"
      :rules="rules"
      label-width="92px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />
  </div>
</template>

<script setup name="Config" lang="ts">
import { Delete, Edit } from '@element-plus/icons-vue';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { listConfig, getConfig, delConfig, addConfig, updateConfig, refreshCache } from '@/api/system/config';
import { ConfigForm, ConfigQuery, ConfigVO } from '@/api/system/config/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { download as requestDownload } from '@/utils/request';

const { t } = useAppI18n();
const { sys_yes_no } = toRefs<any>(useDict('sys_yes_no'));

const configList = ref<ConfigVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, single, multiple, handleSelectionChange } = useTableSelection<ConfigVO>(item => item.configId);
const selectedRowKeys = ref<HynTableKey[]>([]);
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

const queryFormRef = ref<ElFormInstance>();
const configDialogRef = ref<HynDialogExpose>();
const initFormData: ConfigForm = {
  configId: undefined,
  configName: '',
  configKey: '',
  configValue: '',
  configType: 'Y',
  remark: ''
};
const data = reactive<PageData<ConfigForm, ConfigQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    configName: '',
    configKey: '',
    configType: ''
  },
  rules: {
    configName: [{ required: true, message: t('app.systemConfig.rule.configName'), trigger: 'blur' }],
    configKey: [{ required: true, message: t('app.systemConfig.rule.configKey'), trigger: 'blur' }],
    configValue: [{ required: true, message: t('app.systemConfig.rule.configValue'), trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);
const { dialog, dialogLoading, resetForm, openDialog, showDialog, closeDialog, withDialogLoading } = useFormDialog({
  form,
  formRef: configDialogRef,
  initialFormData: initFormData
});
const configFormFields = computed<HynDialogField<ConfigForm>[]>(() => [
  {
    key: 'configName',
    label: t('app.systemConfig.field.configName'),
    prop: 'configName',
    type: 'input',
    placeholder: t('app.systemConfig.placeholder.configName')
  },
  {
    key: 'configKey',
    label: t('app.systemConfig.field.configKey'),
    prop: 'configKey',
    type: 'input',
    placeholder: t('app.systemConfig.placeholder.configKey')
  },
  {
    key: 'configValue',
    label: t('app.systemConfig.field.configValue'),
    prop: 'configValue',
    type: 'textarea',
    placeholder: t('app.systemConfig.placeholder.configValue')
  },
  { key: 'configType', label: t('app.systemConfig.field.configType'), prop: 'configType', type: 'radio', options: sys_yes_no.value },
  {
    key: 'remark',
    label: t('app.systemConfig.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemConfig.placeholder.remark')
  }
]);
const configTableColumns = computed<HynTableColumn<ConfigVO>[]>(() => [
  { key: 'configName', label: t('app.systemConfig.field.configName'), prop: 'configName', minWidth: 180 },
  { key: 'configKey', label: t('app.systemConfig.field.configKey'), prop: 'configKey', minWidth: 180 },
  { key: 'configValue', label: t('app.systemConfig.field.configValue'), prop: 'configValue', minWidth: 180 },
  { key: 'configType', label: t('app.systemConfig.field.configType'), prop: 'configType', width: 110, slot: 'configType' },
  { key: 'remark', label: t('app.systemConfig.field.remark'), prop: 'remark', minWidth: 180 },
  { key: 'createTime', label: t('app.systemConfig.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:config:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:config:remove'],
        onClick: handleDelete
      }
    ]
  }
]);
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  resetExtras: () => {
    resetDateRange();
  },
  afterReset: () => {
    handleQuery();
  }
});

/** 查询参数列表 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listConfig(applyDateRange(queryParams.value));
    configList.value = res.data.rows;
    total.value = res.data.total;
  });
};
/** 取消按钮 */
const cancel = () => {
  closeDialog();
  resetForm();
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 新增按钮操作 */
const handleAdd = () => {
  openDialog(t('app.systemConfig.dialog.create'));
};
/** 修改按钮操作 */
const handleUpdate = async (row?: Partial<ConfigVO>) => {
  resetForm();
  const configId = row?.configId || ids.value[0];
  showDialog(t('app.systemConfig.dialog.edit'));
  await withDialogLoading(async () => {
    const res = await getConfig(configId);
    Object.assign(form.value, res.data);
  });
};
/** 提交按钮 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.configId ? await updateConfig(form.value) : await addConfig(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};
/** 删除按钮操作 */
const handleDelete = async (row?: Partial<ConfigVO>) => {
  const configIds = row?.configId || ids.value;
  await modal.confirm(t('app.systemConfig.deleteConfirm', { ids: configIds }));
  await delConfig(configIds);
  await getList();
  modal.msgSuccess(t('app.systemConfig.deleteSuccess'));
};
/** 导出按钮操作 */
const handleExport = () => {
  requestDownload(
    'system/config/export',
    {
      ...queryParams.value
    },
    `config_${new Date().getTime()}.xlsx`
  );
};
/** 刷新缓存按钮操作 */
const handleRefreshCache = async () => {
  await refreshCache();
  modal.msgSuccess(t('app.systemConfig.refreshCacheSuccess'));
};

/** 返回参数列表稳定主键，供 HynTable 维护选择和行复用。 */
const getConfigRowKey = (row: ConfigVO): HynTableKey => row.configId;

/** 同步 HynTable 选择结果到批量按钮状态。 */
const handleConfigSelectionChange = (payload: HynTableSelectionChange<ConfigVO>): void => {
  handleSelectionChange(payload.selectedRows);
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
