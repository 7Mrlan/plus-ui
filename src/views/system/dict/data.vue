<template>
  <div class="p-2 app-container system-dict-data-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">Search Filters</span>
              <h3>筛选条件</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="字典标签" prop="dictLabel">
            <el-input v-model="queryParams.dictLabel" placeholder="请输入字典标签" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="数据状态" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Dictionary Data</span>
            <h3>字典数据</h3>
            <p>{{ dictSummary }}，共 {{ total }} 条记录。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:dict:add']" type="primary" plain icon="Plus" @click="handleAdd">
              新增
            </el-button>
            <el-button
              v-hasPermi="['system:dict:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['system:dict:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              删除
            </el-button>
            <el-button v-hasPermi="['system:dict:export']" type="warning" plain icon="Download" @click="handleExport">
              导出
            </el-button>
            <el-button type="warning" plain icon="Close" @click="handleClose">关闭</el-button>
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
        empty-text="暂无字典数据"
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

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="dictDataFormRef" :model="form" :rules="rules" label-width="80px" class="dialog-form">
        <el-form-item label="字典类型">
          <el-input v-model="form.dictType" disabled />
        </el-form-item>
        <el-form-item label="数据标签" prop="dictLabel">
          <el-input v-model="form.dictLabel" placeholder="请输入数据标签" />
        </el-form-item>
        <el-form-item label="数据键值" prop="dictValue">
          <el-input v-model="form.dictValue" placeholder="请输入数据键值" />
        </el-form-item>
        <el-form-item label="样式属性" prop="cssClass">
          <el-input v-model="form.cssClass" placeholder="请输入样式属性" />
        </el-form-item>
        <el-form-item label="显示排序" prop="dictSort">
          <el-input-number v-model="form.dictSort" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="回显样式" prop="listClass">
          <el-select v-model="form.listClass">
            <el-option v-for="item in listClassOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="DictData" lang="ts">
import { Delete, Edit } from '@element-plus/icons-vue';
import { listData, getData, delData, addData, updateData } from '@/api/system/dict/data';
import type { DictDataForm, DictDataQuery, DictDataVO } from '@/api/system/dict/data/types';
import { getType } from '@/api/system/dict/type';
import type { DictTypeVO } from '@/api/system/dict/type/types';
import HynVirtualTable from '@/components/HynVirtualTable/index.vue';
import type {
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/HynVirtualTable/types';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useDictStore } from '@/store/modules/dict';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';

type ListClassOption = {
  value: DictDataForm['listClass'];
  label: string;
};

const route = useRoute();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

const dataList = ref<DictDataVO[]>([]);
const dictTypeInfo = ref<DictTypeVO | null>(null);
const loading = ref(true);
const total = ref(0);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const { showSearch } = useSearchToggle();

const dictDataFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const listClassOptions: ListClassOption[] = [
  { value: 'default', label: '默认(default)' },
  { value: 'primary', label: '主要(primary)' },
  { value: 'success', label: '成功(success)' },
  { value: 'info', label: '信息(info)' },
  { value: 'warning', label: '警告(warning)' },
  { value: 'danger', label: '危险(danger)' }
];

const tableColumns = computed<HynVirtualTableColumn<DictDataVO>[]>(() => [
  { key: 'dictCode', title: '字典编码', field: 'dictCode', width: 110, align: 'center' },
  { key: 'dictLabel', title: '字典标签', field: 'dictLabel', minWidth: 150, align: 'center', slot: 'dictLabel' },
  { key: 'dictValue', title: '字典键值', field: 'dictValue', minWidth: 140, align: 'center' },
  { key: 'dictSort', title: '字典排序', field: 'dictSort', width: 100, align: 'center' },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'remark', title: '备注', field: 'remark', minWidth: 160, align: 'center' },
  { key: 'createTime', title: '创建时间', field: 'createTime', width: 180, align: 'center', slot: 'createTime' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'edit',
        label: '修改',
        icon: Edit,
        permissions: ['system:dict:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: '删除',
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
  rules: {
    dictLabel: [{ required: true, message: '数据标签不能为空', trigger: 'blur' }],
    dictValue: [{ required: true, message: '数据键值不能为空', trigger: 'blur' }],
    dictSort: [{ required: true, message: '数据顺序不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);
const dictSummary = computed(() => {
  if (!dictTypeInfo.value) {
    return '正在读取字典类型';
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

/** 同步 HYN 表格选择状态，用于顶部按钮禁用态和批量操作。 */
const syncSelection = (nextKeys: HynVirtualTableKey[]): void => {
  ids.value = nextKeys;
  single.value = nextKeys.length !== 1;
  multiple.value = nextKeys.length === 0;
};

/** 根据路由字典编号加载字典类型上下文，再查询数据列表。 */
const loadDictContext = async (): Promise<void> => {
  loading.value = true;
  try {
    const dictId = resolveRouteDictId();
    if (!dictId) {
      dataList.value = [];
      total.value = 0;
      modal.msgError('缺少字典编号，无法加载字典数据');
      return;
    }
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
    dataList.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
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
  dictDataFormRef.value?.resetFields();
};

/** 取消字典数据编辑。 */
const cancel = (): void => {
  dialog.visible = false;
  resetForm();
};

/** 打开新增字典数据弹窗。 */
const handleAdd = (): void => {
  if (!queryParams.value.dictType) {
    modal.msgWarning('请先选择字典类型');
    return;
  }
  resetForm();
  dialog.visible = true;
  dialog.title = '添加字典数据';
};

/** 打开修改字典数据弹窗。 */
const handleUpdate = async (row?: Partial<DictDataVO>): Promise<void> => {
  resetForm();
  const dictCode = row?.dictCode ?? ids.value[0];
  const res = await getData(dictCode);
  Object.assign(form.value, res.data);
  form.value.status = res.data.status ?? '0';
  dialog.visible = true;
  dialog.title = '修改字典数据';
};

/** 保存字典数据，成功后刷新列表和前端字典缓存。 */
const submitForm = (): void => {
  dictDataFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.dictCode ? await updateData(form.value) : await addData(form.value);
    useDictStore().removeDict(queryParams.value.dictType);
    modal.msgSuccess('操作成功');
    dialog.visible = false;
    await getList();
  });
};

/** 删除字典数据，支持单行和批量删除。 */
const handleDelete = async (row?: Partial<DictDataVO>): Promise<void> => {
  const dictCodes = row?.dictCode ?? ids.value;
  await modal.confirm(`是否确认删除字典编码为"${dictCodes}"的数据项？`);
  await delData(dictCodes);
  useDictStore().removeDict(queryParams.value.dictType);
  await getList();
  modal.msgSuccess('删除成功');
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
  () => route.params.dictId,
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
