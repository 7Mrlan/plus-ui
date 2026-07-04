<template>
  <div class="p-2 app-container system-dict-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemDict.searchKicker') }}</span>
              <h3>{{ t('app.systemDict.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemDict.field.dictName')" prop="dictName">
            <el-input
              v-model="queryParams.dictName"
              :placeholder="t('app.systemDict.placeholder.dictName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemDict.field.dictType')" prop="dictType">
            <el-input
              v-model="queryParams.dictType"
              :placeholder="t('app.systemDict.placeholder.dictType')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemDict.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemDict.placeholder.status')" clearable>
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
            <span class="panel-kicker">{{ t('app.systemDict.listKicker') }}</span>
            <h3>{{ t('app.systemDict.listTitle') }}</h3>
            <p>{{ t('app.systemDict.listSummary', { total }) }}</p>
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
            <el-button
              v-hasPermi="['system:dict:remove']"
              type="danger"
              plain
              icon="Refresh"
              @click="handleRefreshCache"
            >
              {{ t('app.systemDict.refreshCache') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList" />
          </div>
        </div>
      </template>

      <hyn-virtual-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="typeList"
        :columns="tableColumns"
        :row-key="getRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemDict.emptyText')"
        @selection-change="handleHynSelectionChange"
        @select-all-change="handleHynSelectAllChange"
      >
        <template #dictType="{ row }">
          <router-link class="dict-table-link" :to="`/system/dict-data/index/${row.dictId}`">
            {{ row.dictType }}
          </router-link>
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
      ref="dictDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="640px"
      :model="form"
      :fields="dictFormFields"
      :rules="rules"
      label-width="92px"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />
  </div>
</template>

<script setup name="Dict" lang="ts">
import type { FormRules } from 'element-plus';
import { Delete, Edit, Tickets } from '@element-plus/icons-vue';
import type { DictTypeForm, DictTypeQuery, DictTypeVO } from '@/api/system/dict/type/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/Hyn/types';
import { listType, getType, delType, addType, updateType, refreshCache } from '@/api/system/dict/type';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDictStore } from '@/store/modules/dict';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';

const router = useRouter();
const { t } = useAppI18n();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

// 类型列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const typeList = ref<DictTypeVO[]>([]);
const loading = ref(true);
const total = ref(0);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
/** 虚拟表的受控选中键，列表刷新后清空，避免跨筛选条件批量操作旧字典类型。 */
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const { showSearch } = useSearchToggle();

const dictDialogRef = ref<HynDialogExpose>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();

// 字典类型弹窗只维护类型编辑状态，查看字典数据时不能复用这份表单状态。
const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

// 字典类型列协议集中维护类型标识、状态和操作权限，详情跳转依赖这里的行级动作。
const tableColumns = computed<HynVirtualTableColumn<DictTypeVO>[]>(() => [
  { key: 'dictId', title: t('app.systemDict.field.dictId'), field: 'dictId', width: 100, align: 'center' },
  { key: 'dictName', title: t('app.systemDict.field.dictName'), field: 'dictName', minWidth: 150, align: 'center' },
  { key: 'dictType', title: t('app.systemDict.field.dictType'), field: 'dictType', minWidth: 180, align: 'center', slot: 'dictType' },
  { key: 'status', title: t('app.systemDict.field.status'), field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'remark', title: t('app.systemDict.field.remark'), field: 'remark', minWidth: 180, align: 'center' },
  { key: 'createTime', title: t('app.systemDict.field.createTime'), field: 'createTime', width: 180, align: 'center', slot: 'createTime' },
  {
    key: 'action',
    title: t('app.common.action'),
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'data',
        label: t('app.systemDict.action.data'),
        icon: Tickets,
        permissions: ['system:dict:list'],
        onClick: openDataPage
      },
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

const initFormData: DictTypeForm = {
  dictId: undefined,
  dictName: '',
  dictType: '',
  status: '0',
  remark: ''
};

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<DictTypeForm, DictTypeQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: '',
    dictType: '',
    status: ''
  },
  rules: {}
});

const { queryParams, form } = toRefs(data);
// 字典类型编码会被字典数据页和缓存共同引用，提交前必须保证名称和类型完整。
const rules = computed<FormRules>(() => ({
  dictName: [{ required: true, message: t('app.systemDict.rule.dictName'), trigger: 'blur' }],
  dictType: [{ required: true, message: t('app.systemDict.rule.dictType'), trigger: 'blur' }]
}));
// 字典表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const dictFormFields = computed<HynDialogField<DictTypeForm>[]>(() => [
  {
    key: 'dictName',
    label: t('app.systemDict.field.dictName'),
    prop: 'dictName',
    type: 'input',
    placeholder: t('app.systemDict.placeholder.dictName')
  },
  {
    key: 'dictType',
    label: t('app.systemDict.field.dictType'),
    prop: 'dictType',
    type: 'input',
    placeholder: t('app.systemDict.placeholder.dictType'),
    maxlength: 100
  },
  { key: 'status', label: t('app.systemDict.field.status'), prop: 'status', type: 'radio', options: sys_normal_disable.value },
  {
    key: 'remark',
    label: t('app.systemDict.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemDict.placeholder.remark')
  }
]);
const { resetQuery } = useSearchReset<DictTypeQuery>({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => {
    handleQuery();
  }
});

/** 同步 HYN 表格选择状态，用于顶部按钮禁用态和批量操作。 */
const syncSelection = (nextKeys: HynVirtualTableKey[]): void => {
  ids.value = nextKeys;
  single.value = nextKeys.length !== 1;
  multiple.value = nextKeys.length === 0;
};

/** 查询字典类型列表，并在刷新后清理旧选择，避免批量按钮误操作。 */
const getList = async (): Promise<void> => {
  loading.value = true;
  try {
    const res = await listType(queryParams.value);
    typeList.value = res.data.rows;
    total.value = res.data.total;
    // 刷新字典类型后旧主键可能已经不在当前页，必须同步清空批量按钮状态。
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
const getRowKey = (row: DictTypeVO): HynVirtualTableKey => {
  return row.dictId;
};

/** 处理单行勾选变化。 */
const handleHynSelectionChange = (payload: HynVirtualTableSelectionChange<DictTypeVO>): void => {
  syncSelection(payload.selectedRowKeys);
};

/** 处理当前页全选变化。 */
const handleHynSelectAllChange = (payload: HynVirtualTableSelectAllChange<DictTypeVO>): void => {
  syncSelection(payload.selectedRowKeys);
};

/** 打开字典数据页，保持字典管理菜单高亮。 */
const openDataPage = (row: DictTypeVO): void => {
  void router.push({ path: `/system/dict-data/index/${row.dictId}` });
};

/** 重置字典类型表单。 */
const resetForm = (): void => {
  form.value = { ...initFormData };
  dictDialogRef.value?.resetFields();
};

/** 取消字典类型编辑。 */
const cancel = (): void => {
  resetForm();
  dialog.visible = false;
};

/** 打开新增字典类型弹窗。 */
const handleAdd = (): void => {
  resetForm();
  dialog.visible = true;
  dialog.title = t('app.systemDict.dialog.create');
};

/** 打开修改字典类型弹窗。 */
const handleUpdate = async (row?: Partial<DictTypeVO>): Promise<void> => {
  resetForm();
  const dictId = row?.dictId ?? ids.value[0];
  const res = await getType(dictId);
  Object.assign(form.value, res.data);
  form.value.status = res.data.status ?? '0';
  dialog.visible = true;
  dialog.title = t('app.systemDict.dialog.edit');
};

/** 保存字典类型，成功后刷新当前列表。 */
const submitForm = async (): Promise<void> => {
  form.value.dictId ? await updateType(form.value) : await addType(form.value);
  modal.msgSuccess(t('app.common.success'));
  dialog.visible = false;
  await getList();
};

/** 删除字典类型，支持单行和批量删除。 */
const handleDelete = async (row?: Partial<DictTypeVO>): Promise<void> => {
  const dictIds = row?.dictId ?? ids.value;
  await modal.confirm(t('app.systemDict.deleteConfirm', { ids: String(dictIds) }));
  await delType(dictIds);
  await getList();
  modal.msgSuccess(t('app.systemDict.deleteSuccess'));
};

/** 导出当前筛选条件下的字典类型。 */
const handleExport = (): void => {
  requestDownload('system/dict/type/export', { ...queryParams.value }, `dict_${new Date().getTime()}.xlsx`);
};

/** 刷新后端和前端字典缓存。 */
const handleRefreshCache = async (): Promise<void> => {
  await refreshCache();
  useDictStore().cleanDict();
  modal.msgSuccess(t('app.systemDict.refreshSuccess'));
};

onMounted(() => {
  void getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.system-dict-page {
  min-width: 0;
}

.system-dict-page .toolbar-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  overflow: visible;
  white-space: normal;
}

.system-dict-page :deep(.query-form .el-form-item:last-child) {
  margin-left: 0;
}

.dict-table-link {
  color: var(--el-color-primary);
  font-weight: 500;
  text-decoration: none;
}

.dict-table-link:hover {
  color: var(--el-color-primary-light-3);
  text-decoration: underline;
}

.dict-empty-cell {
  color: var(--el-text-color-placeholder);
}
</style>
