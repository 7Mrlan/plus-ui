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

// 参数配置列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const configList = ref<ConfigVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, single, multiple, handleSelectionChange } = useTableSelection<ConfigVO>(item => item.configId);
/** HynTable 的受控选中键，批量删除和工具栏编辑依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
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
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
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
// 参数配置表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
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
// 参数配置表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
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

/**
 * 查询系统参数列表。
 *
 * @remarks
 * 参数查询包含日期范围；修改参数后仍需显式刷新缓存，列表刷新不会自动刷新后端参数缓存。
 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listConfig(applyDateRange(queryParams.value));
    configList.value = res.data.rows;
    total.value = res.data.total;
  });
};
const cancel = () => {
  closeDialog();
  resetForm();
};
/** 提交参数筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 打开新增参数弹窗，默认参数类型使用可缓存配置项。 */
const handleAdd = () => {
  openDialog(t('app.systemConfig.dialog.create'));
};
/**
 * 打开编辑参数弹窗。
 *
 * @remarks
 * 行内编辑和工具栏单选共用该入口，必须读取详情接口，避免列表展示值截断后被写回表单。
 */
const handleUpdate = async (row?: Partial<ConfigVO>) => {
  resetForm();
  const configId = row?.configId || ids.value[0];
  showDialog(t('app.systemConfig.dialog.edit'));
  await withDialogLoading(async () => {
    const res = await getConfig(configId);
    Object.assign(form.value, res.data);
  });
};
/** 保存系统参数；新增和修改共用表单，后端根据 `configId` 区分操作。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.configId ? await updateConfig(form.value) : await addConfig(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};
/**
 * 删除系统参数。
 *
 * @remarks
 * 单行和批量删除共用该入口；删除成功只刷新列表，是否刷新参数缓存由用户单独触发。
 */
const handleDelete = async (row?: Partial<ConfigVO>) => {
  const configIds = row?.configId || ids.value;
  await modal.confirm(t('app.systemConfig.deleteConfirm', { ids: configIds }));
  await delConfig(configIds);
  await getList();
  modal.msgSuccess(t('app.systemConfig.deleteSuccess'));
};
/** 按当前筛选条件导出系统参数，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'system/config/export',
    {
      ...queryParams.value
    },
    `config_${new Date().getTime()}.xlsx`
  );
};
/** 主动刷新后端参数缓存，和列表新增/编辑保持分离，避免无意中扩大副作用。 */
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
