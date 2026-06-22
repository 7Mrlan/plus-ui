<template>
  <div class="p-2 app-container system-dict-page">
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
          <el-form-item label="字典名称" prop="dictName">
            <el-input v-model="queryParams.dictName" placeholder="请输入字典名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="字典类型" prop="dictType">
            <el-input v-model="queryParams.dictType" placeholder="请输入字典类型" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="字典状态" clearable>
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
            <span class="panel-kicker">Dictionary Dataset</span>
            <h3>字典列表</h3>
            <p>共 {{ total }} 条记录，点击“列表”进入对应字典数据。</p>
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
            <el-button v-hasPermi="['system:dict:remove']" type="danger" plain icon="Refresh" @click="handleRefreshCache">
              刷新缓存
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
        empty-text="暂无字典类型数据"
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

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="500px" append-to-body>
      <el-form ref="dictFormRef" :model="form" :rules="rules" label-width="80px" class="dialog-form">
        <el-form-item label="字典名称" prop="dictName">
          <el-input v-model="form.dictName" placeholder="请输入字典名称" />
        </el-form-item>
        <el-form-item label="字典类型" prop="dictType">
          <el-input v-model="form.dictType" placeholder="请输入字典类型" maxlength="100" />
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

<script setup name="Dict" lang="ts">
import { Delete, Edit, Tickets } from '@element-plus/icons-vue';
import { listType, getType, delType, addType, updateType, refreshCache } from '@/api/system/dict/type';
import type { DictTypeForm, DictTypeQuery, DictTypeVO } from '@/api/system/dict/type/types';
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
import { useDictStore } from '@/store/modules/dict';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';

const router = useRouter();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

const typeList = ref<DictTypeVO[]>([]);
const loading = ref(true);
const total = ref(0);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const { showSearch } = useSearchToggle();

const dictFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const tableColumns = computed<HynVirtualTableColumn<DictTypeVO>[]>(() => [
  { key: 'dictId', title: '字典编号', field: 'dictId', width: 100, align: 'center' },
  { key: 'dictName', title: '字典名称', field: 'dictName', minWidth: 150, align: 'center' },
  { key: 'dictType', title: '字典类型', field: 'dictType', minWidth: 180, align: 'center', slot: 'dictType' },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'remark', title: '备注', field: 'remark', minWidth: 180, align: 'center' },
  { key: 'createTime', title: '创建时间', field: 'createTime', width: 180, align: 'center', slot: 'createTime' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'data',
        label: '字典数据',
        icon: Tickets,
        permissions: ['system:dict:list'],
        onClick: openDataPage
      },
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

const initFormData: DictTypeForm = {
  dictId: undefined,
  dictName: '',
  dictType: '',
  status: '0',
  remark: ''
};

const data = reactive<PageData<DictTypeForm, DictTypeQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    dictName: '',
    dictType: '',
    status: ''
  },
  rules: {
    dictName: [{ required: true, message: '字典名称不能为空', trigger: 'blur' }],
    dictType: [{ required: true, message: '字典类型不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);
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
    typeList.value = res.data?.rows ?? [];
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
  dictFormRef.value?.resetFields();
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
  dialog.title = '添加字典类型';
};

/** 打开修改字典类型弹窗。 */
const handleUpdate = async (row?: Partial<DictTypeVO>): Promise<void> => {
  resetForm();
  const dictId = row?.dictId ?? ids.value[0];
  const res = await getType(dictId);
  Object.assign(form.value, res.data);
  form.value.status = res.data.status ?? '0';
  dialog.visible = true;
  dialog.title = '修改字典类型';
};

/** 保存字典类型，成功后刷新当前列表。 */
const submitForm = (): void => {
  dictFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.dictId ? await updateType(form.value) : await addType(form.value);
    modal.msgSuccess('操作成功');
    dialog.visible = false;
    await getList();
  });
};

/** 删除字典类型，支持单行和批量删除。 */
const handleDelete = async (row?: Partial<DictTypeVO>): Promise<void> => {
  const dictIds = row?.dictId ?? ids.value;
  await modal.confirm(`是否确认删除字典编号为"${dictIds}"的数据项？`);
  await delType(dictIds);
  await getList();
  modal.msgSuccess('删除成功');
};

/** 导出当前筛选条件下的字典类型。 */
const handleExport = (): void => {
  requestDownload('system/dict/type/export', { ...queryParams.value }, `dict_${new Date().getTime()}.xlsx`);
};

/** 刷新后端和前端字典缓存。 */
const handleRefreshCache = async (): Promise<void> => {
  await refreshCache();
  useDictStore().cleanDict();
  modal.msgSuccess('刷新成功');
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
