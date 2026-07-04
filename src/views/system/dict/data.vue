<template>
  <div class="p-2 app-container system-dict-data-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemDictData.searchKicker') }}</span>
              <h3>{{ t('app.systemDictData.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemDictData.field.dictLabel')" prop="dictLabel">
            <el-input
              v-model="queryParams.dictLabel"
              :placeholder="t('app.systemDictData.placeholder.dictLabel')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemDictData.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemDictData.placeholder.status')" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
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
            <span class="panel-kicker">{{ t('app.systemDictData.listKicker') }}</span>
            <h3>{{ t('app.systemDictData.listTitle') }}</h3>
            <p>{{ t('app.systemDictData.listSummary', { summary: dictSummary, total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:dict:add']" type="primary" plain icon="Plus" @click="handleAdd">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:dict:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:dict:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['system:dict:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <el-button type="warning" plain icon="Close" @click="handleClose">{{ t('app.common.close') }}</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList" />
          </div>
        </div>
      </template>

      <hyn-virtual-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="dataList"
        :columns="tableColumns"
        :row-key="getRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemDictData.emptyText')"
        @selection-change="handleHynSelectionChange"
        @select-all-change="handleHynSelectAllChange"
      >
        <template #dictLabel="{ row }">
          <span v-if="isPlainDictLabel(row)">{{ row.dictLabel }}</span>
          <el-tag v-else :type="resolveDictTagType(row)" :class="row.cssClass">
            {{ row.dictLabel }}
          </el-tag>
        </template>
        <template #status="{ row }">
          <dict-tag v-if="row.status" :options="sys_normal_disable" :value="row.status" />
          <span v-else class="dict-empty-cell">--</span>
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
      </hyn-virtual-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <hyn-dialog
      ref="dictDataDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="640px"
      :model="form"
      :fields="dictDataFormFields"
      :rules="rules"
      label-width="92px"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />
  </div>
</template>

<script setup name="DictData" lang="ts">
import type { FormRules } from 'element-plus';
import { Delete, Edit } from '@element-plus/icons-vue';
import type { DictDataForm, DictDataQuery, DictDataVO } from '@/api/system/dict/data/types';
import type { DictTypeVO } from '@/api/system/dict/type/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/Hyn/types';
import { listData, getData, delData, addData, updateData } from '@/api/system/dict/data';
import { getType } from '@/api/system/dict/type';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useDictStore } from '@/store/modules/dict';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';

/** 字典标签样式下拉选项，取值必须与后端 `listClass` 枚举保持一致。 */
type ListClassOption = {
  value: DictDataForm['listClass'];
  label: string;
};

const route = useRoute();
const currentViewPath = route.path;
const { t } = useAppI18n();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

// 数据列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const dataList = ref<DictDataVO[]>([]);
const dictTypeInfo = ref<DictTypeVO | null>(null);
const loading = ref(true);
const total = ref(0);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
/** 虚拟表的受控选中键，刷新字典数据后会清空，避免跨字典类型误删。 */
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const { showSearch } = useSearchToggle();

const dictDataDialogRef = ref<HynDialogExpose>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();

// 字典数据弹窗只维护当前字典项编辑状态，关闭后不能影响字典类型筛选。
const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

// 字典样式选项对应 dict-tag 的渲染协议，表单保存值必须和展示组件可识别的样式名一致。
const listClassOptions = computed<ListClassOption[]>(() => [
  { value: 'default', label: t('app.systemDictData.listClass.default') },
  { value: 'primary', label: t('app.systemDictData.listClass.primary') },
  { value: 'success', label: t('app.systemDictData.listClass.success') },
  { value: 'info', label: t('app.systemDictData.listClass.info') },
  { value: 'warning', label: t('app.systemDictData.listClass.warning') },
  { value: 'danger', label: t('app.systemDictData.listClass.danger') }
]);

// 字典数据列协议集中维护标签、键值、排序和样式，避免新增编辑与列表展示口径分裂。
const tableColumns = computed<HynVirtualTableColumn<DictDataVO>[]>(() => [
  { key: 'dictCode', title: t('app.systemDictData.field.dictCode'), field: 'dictCode', width: 110, align: 'center' },
  {
    key: 'dictLabel',
    title: t('app.systemDictData.field.dictLabel'),
    field: 'dictLabel',
    minWidth: 150,
    align: 'center',
    slot: 'dictLabel'
  },
  { key: 'dictValue', title: t('app.systemDictData.field.dictValue'), field: 'dictValue', minWidth: 140, align: 'center' },
  { key: 'dictSort', title: t('app.systemDictData.field.dictSort'), field: 'dictSort', width: 100, align: 'center' },
  { key: 'status', title: t('app.systemDictData.field.status'), field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'remark', title: t('app.systemDictData.field.remark'), field: 'remark', minWidth: 160, align: 'center' },
  { key: 'createTime', title: t('app.systemDictData.field.createTime'), field: 'createTime', width: 180, align: 'center', slot: 'createTime' },
  {
    key: 'action',
    title: t('app.common.action'),
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:dict:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:dict:remove'],
        onClick: handleDelete
      }
    ]
  }
]);

const initFormData: DictDataForm = {
  dictType: '',
  dictCode: undefined,
  dictLabel: '',
  dictValue: '',
  cssClass: '',
  listClass: 'primary',
  dictSort: 0,
  status: '0',
  remark: ''
};

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<DictDataForm, DictDataQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: '',
    dictType: '',
    dictLabel: '',
    status: ''
  },
  rules: {}
});

const { queryParams, form } = toRefs(data);
// 字典数据提交必须保留标签、键值和排序，缺失会影响全系统字典展示。
const rules = computed<FormRules>(() => ({
  dictLabel: [{ required: true, message: t('app.systemDictData.rule.dictLabel'), trigger: 'blur' }],
  dictValue: [{ required: true, message: t('app.systemDictData.rule.dictValue'), trigger: 'blur' }],
  dictSort: [{ required: true, message: t('app.systemDictData.rule.dictSort'), trigger: 'blur' }]
}));
// 字典数据表单集中维护键值、样式和回显类型，确保保存值能被 dict-tag 正确消费。
const dictDataFormFields = computed<HynDialogField<DictDataForm>[]>(() => [
  { key: 'dictType', label: t('app.systemDictData.field.dictType'), prop: 'dictType', type: 'input', disabled: true },
  {
    key: 'dictLabel',
    label: t('app.systemDictData.field.dictLabel'),
    prop: 'dictLabel',
    type: 'input',
    placeholder: t('app.systemDictData.placeholder.dataLabel')
  },
  {
    key: 'dictValue',
    label: t('app.systemDictData.field.dictValue'),
    prop: 'dictValue',
    type: 'input',
    placeholder: t('app.systemDictData.placeholder.dataValue')
  },
  {
    key: 'cssClass',
    label: t('app.systemDictData.field.cssClass'),
    prop: 'cssClass',
    type: 'input',
    placeholder: t('app.systemDictData.placeholder.cssClass')
  },
  { key: 'dictSort', label: t('app.systemDictData.field.displayOrder'), prop: 'dictSort', type: 'number', min: 0 },
  { key: 'listClass', label: t('app.systemDictData.field.listClass'), prop: 'listClass', type: 'select', options: listClassOptions.value },
  { key: 'status', label: t('app.systemDictData.field.status'), prop: 'status', type: 'radio', options: sys_normal_disable.value },
  {
    key: 'remark',
    label: t('app.systemDictData.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemDictData.placeholder.remark')
  }
]);
const dictSummary = computed(() => {
  if (!dictTypeInfo.value) {
    return t('app.systemDictData.loadingSummary');
  }
  return `${dictTypeInfo.value.dictName} / ${dictTypeInfo.value.dictType}`;
});
const { resetQuery } = useSearchReset<DictDataQuery>({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => {
    queryParams.value.dictType = dictTypeInfo.value?.dictType ?? '';
    handleQuery();
  }
});

/** 从当前路由中读取字典编号，兼容 Vue Router 数组参数形态。 */
const resolveRouteDictId = (): string => {
  const rawDictId = route.params.dictId;
  if (Array.isArray(rawDictId)) {
    return rawDictId[0] ?? '';
  }
  return rawDictId ? String(rawDictId) : '';
};

/** 判断当前全局路由是否仍对应本字典数据缓存实例。 */
const isCurrentDictDataView = (): boolean => {
  return route.name === 'DictData' && route.path === currentViewPath;
};

/** 同步 HYN 表格选择状态，用于顶部按钮禁用态和批量操作。 */
const syncSelection = (nextKeys: HynVirtualTableKey[]): void => {
  ids.value = nextKeys;
  single.value = nextKeys.length !== 1;
  multiple.value = nextKeys.length === 0;
};

/** 根据路由字典编号加载字典类型上下文，再查询数据列表。 */
const loadDictContext = async (): Promise<void> => {
  if (!isCurrentDictDataView()) {
    return;
  }
  loading.value = true;
  try {
    const dictId = resolveRouteDictId();
    if (!dictId) {
      dataList.value = [];
      total.value = 0;
      modal.msgError(t('app.systemDictData.missingDictId'));
      return;
    }
    // 先加载字典类型上下文，再把 dictType 写入查询条件，否则数据列表接口无法限定字典范围。
    const res = await getType(dictId);
    dictTypeInfo.value = res.data;
    queryParams.value.dictName = res.data.dictName;
    queryParams.value.dictType = res.data.dictType;
    await getList();
  } finally {
    if (!queryParams.value.dictType) {
      loading.value = false;
    }
  }
};

/** 查询当前字典类型下的数据列表。 */
const getList = async (): Promise<void> => {
  if (!queryParams.value.dictType) {
    dataList.value = [];
    total.value = 0;
    selectedRowKeys.value = [];
    syncSelection([]);
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const res = await listData(queryParams.value);
    dataList.value = res.data.rows;
    total.value = res.data.total;
    // 字典类型或筛选变化后清空旧选择，避免批量删除误作用到上一组字典数据。
    selectedRowKeys.value = [];
    syncSelection([]);
  } finally {
    loading.value = false;
  }
};

/** 提交筛选条件并回到第一页。 */
const handleQuery = (): void => {
  queryParams.value.pageNum = 1;
  void getList();
};

/** 读取 HYN 表格行主键。 */
const getRowKey = (row: DictDataVO): HynVirtualTableKey => {
  return row.dictCode;
};

/** 判断字典标签是否直接渲染文本。 */
const isPlainDictLabel = (row: DictDataVO): boolean => {
  const listClass = row.listClass ?? '';
  return (!listClass || listClass === 'default') && !row.cssClass;
};

/** 将后端回显样式映射到 Element Plus Tag 支持的类型。 */
const resolveDictTagType = (row: DictDataVO): ElTagType => {
  const listClass = row.listClass ?? '';
  if (!listClass || listClass === 'default' || listClass === 'primary') {
    return 'primary';
  }
  return listClass;
};

/** 处理单行勾选变化。 */
const handleHynSelectionChange = (payload: HynVirtualTableSelectionChange<DictDataVO>): void => {
  syncSelection(payload.selectedRowKeys);
};

/** 处理当前页全选变化。 */
const handleHynSelectAllChange = (payload: HynVirtualTableSelectAllChange<DictDataVO>): void => {
  syncSelection(payload.selectedRowKeys);
};

/** 重置字典数据表单，并写入当前字典类型。 */
const resetForm = (): void => {
  form.value = {
    ...initFormData,
    dictType: dictTypeInfo.value?.dictType ?? queryParams.value.dictType
  };
  dictDataDialogRef.value?.resetFields();
};

/** 取消字典数据编辑。 */
const cancel = (): void => {
  dialog.visible = false;
  resetForm();
};

/** 打开新增字典数据弹窗。 */
const handleAdd = (): void => {
  if (!queryParams.value.dictType) {
    modal.msgWarning(t('app.systemDictData.selectDictTypeFirst'));
    return;
  }
  resetForm();
  dialog.visible = true;
  dialog.title = t('app.systemDictData.dialog.create');
};

/** 打开修改字典数据弹窗。 */
const handleUpdate = async (row?: Partial<DictDataVO>): Promise<void> => {
  resetForm();
  const dictCode = row?.dictCode ?? ids.value[0];
  const res = await getData(dictCode);
  Object.assign(form.value, res.data);
  form.value.status = res.data.status ?? '0';
  dialog.visible = true;
  dialog.title = t('app.systemDictData.dialog.edit');
};

/** 保存字典数据，成功后刷新列表和前端字典缓存。 */
const submitForm = async (): Promise<void> => {
  form.value.dictCode ? await updateData(form.value) : await addData(form.value);
  useDictStore().removeDict(queryParams.value.dictType);
  modal.msgSuccess(t('app.common.success'));
  dialog.visible = false;
  await getList();
};

/** 删除字典数据，支持单行和批量删除。 */
const handleDelete = async (row?: Partial<DictDataVO>): Promise<void> => {
  const dictCodes = row?.dictCode ?? ids.value;
  await modal.confirm(t('app.systemDictData.deleteConfirm', { ids: String(dictCodes) }));
  await delData(dictCodes);
  useDictStore().removeDict(queryParams.value.dictType);
  await getList();
  modal.msgSuccess(t('app.systemDictData.deleteSuccess'));
};

/** 导出当前筛选条件下的字典数据。 */
const handleExport = (): void => {
  requestDownload('system/dict/data/export', { ...queryParams.value }, `dict_data_${new Date().getTime()}.xlsx`);
};

/** 关闭当前标签页并回到字典管理。 */
const handleClose = (): void => {
  tab.closeOpenPage({ path: '/system/dict' });
};

watch(
  () => [route.path, route.params.dictId] as const,
  () => {
    void loadDictContext();
  }
);

onMounted(() => {
  void loadDictContext();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.system-dict-data-page {
  min-width: 0;
}

.system-dict-data-page .toolbar-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  overflow: visible;
  white-space: normal;
}

.system-dict-data-page :deep(.query-form .el-form-item:last-child) {
  margin-left: 0;
}

.dict-empty-cell {
  color: var(--el-text-color-placeholder);
}
</style>
