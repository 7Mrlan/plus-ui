<template>
  <div class="p-2 app-container system-dept-page">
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
          <el-form-item label="部门名称" prop="deptName">
            <el-input
              v-model="queryParams.deptName"
              placeholder="请输入部门名称"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="部门状态" clearable>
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
            <span class="panel-kicker">Department Dataset</span>
            <h3>部门列表</h3>
            <p>支持树形层级维护、负责人绑定和部门状态管理。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:dept:add']" type="primary" plain icon="Plus" @click="handleAdd()">
              新增
            </el-button>
            <el-button
              v-hasPermi="['system:dept:sync']"
              type="warning"
              plain
              icon="Refresh"
              :loading="syncingDeptAd"
              :disabled="syncDeptAdDisabled"
              @click="handleSyncDeptAd"
            >
              同步部门
            </el-button>
            <el-button
              v-hasPermi="['system:user:sync']"
              type="success"
              plain
              icon="UserFilled"
              :loading="syncingDomainUser"
              :disabled="syncDomainUserDisabled"
              @click="handleSyncDomainUser"
            >
              同步域账号用户
            </el-button>
            <el-button
              type="info"
              plain
              icon="Sort"
              :loading="expanding"
              :disabled="loading || expanding || deptList.length === 0"
              @click="handleToggleRootLevel"
            >
              {{ expandToggleText }}
            </el-button>
            <span v-if="expanding" class="table-inline-status">{{ expandBusyText }}</span>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-virtual-tree-table
        v-model:selected-row-keys="selectedDeptKeys"
        :rows="visibleDeptRows"
        :columns="deptTableColumns"
        :loading="isInitialTableLoading"
        :busy="expanding"
        :busy-text="expandBusyText"
        :progress="expandProgress"
        selection
        :multiple="false"
        empty-text="暂无部门数据"
        @toggle-row="handleToggleDeptRow"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
      </hyn-virtual-tree-table>
    </el-card>

    <hyn-dialog
      ref="deptDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="600px"
      destroy-on-close
      :model="form"
      :fields="deptFormFields"
      :rules="rules"
      label-width="80px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="reset"
    />
  </div>
</template>

<script setup name="Dept" lang="ts">
import { Delete, Edit, Plus } from '@element-plus/icons-vue';
import type { HynDialogExpose, HynDialogField, HynVirtualTreeTableColumn, HynVirtualTreeTableKey } from '@/components/Hyn/types';
import { listDept, getDept, delDept, addDept, updateDept, listDeptExcludeChild, syncDeptFromAd } from '@/api/system/dept';
import { DeptForm, DeptQuery, DeptVO } from '@/api/system/dept/types';
import { syncUserFromAd } from '@/api/system/user';
import type { SyncUserFromAdRequest } from '@/api/system/user/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useHynVirtualTreeTable } from '@/components/Hyn/composables/useHynVirtualTreeTable';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { handleTree, parseTime } from '@/utils/platform';

interface DeptOptionsType {
  deptId: number | string;
  deptName: string;
  children: DeptOptionsType[];
}

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

const deptList = ref<DeptVO[]>([]);
const { loading, setLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const deptOptions = ref<DeptOptionsType[]>([]);
const selectedDeptKeys = ref<HynVirtualTreeTableKey[]>([]);
const syncingDeptAd = ref(false);
const syncingDomainUser = ref(false);
const isInitialTableLoading = computed(() => loading.value && deptList.value.length === 0);
let listRequestId = 0;
let hasCleanedCurrentLeave = false;

const queryFormRef = ref<ElFormInstance>();
const deptDialogRef = ref<HynDialogExpose>();
const deptTableColumns = computed<HynVirtualTreeTableColumn<DeptVO>[]>(() => [
  {
    key: 'deptName',
    title: '部门名称',
    field: 'deptName',
    minWidth: 280,
    tree: true
  },
  {
    key: 'orderNum',
    title: '排序',
    field: 'orderNum',
    width: 200,
    align: 'center'
  },
  {
    key: 'status',
    title: '状态',
    field: 'status',
    width: 100,
    align: 'center',
    slot: 'status'
  },
  {
    key: 'createTime',
    title: '创建时间',
    field: 'createTime',
    width: 200,
    align: 'center',
    slot: 'createTime'
  },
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
        permissions: ['system:dept:edit'],
        onClick: handleUpdate
      },
      {
        key: 'add',
        label: '新增',
        icon: Plus,
        permissions: ['system:dept:add'],
        onClick: handleAdd
      },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['system:dept:remove'],
        onClick: handleDelete
      }
    ]
  }
]);

const initFormData: DeptForm = {
  deptId: undefined,
  parentId: undefined,
  deptName: undefined,
  orderNum: 0,
  leader: undefined,
  phone: undefined,
  email: undefined,
  status: '0'
};
const initData: PageData<DeptForm, DeptQuery> = {
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    deptName: undefined,
    status: undefined
  },
  rules: {
    parentId: [{ required: true, message: '上级部门不能为空', trigger: 'blur' }],
    deptName: [{ required: true, message: '部门名称不能为空', trigger: 'blur' }],
    orderNum: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }],
    email: [
      {
        type: 'email',
        message: '请输入正确的邮箱地址',
        trigger: ['blur', 'change']
      }
    ],
    phone: [
      {
        pattern: /^1[3456789][0-9]\d{8}$/,
        message: '请输入正确的手机号码',
        trigger: 'blur'
      }
    ]
  }
};
const data = reactive<PageData<DeptForm, DeptQuery>>(initData);

const { queryParams, form, rules } = toRefs<PageData<DeptForm, DeptQuery>>(data);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
const deptFormFields = computed<HynDialogField<DeptForm>[]>(() => [
  {
    key: 'parentId',
    label: '上级部门',
    prop: 'parentId',
    type: 'treeSelect',
    data: deptOptions.value,
    props: { value: 'deptId', label: 'deptName', children: 'children' },
    valueKey: 'deptId',
    placeholder: '选择上级部门',
    visible: model => model.parentId !== 0
  },
  { key: 'deptName', label: '部门名称', prop: 'deptName', type: 'input', placeholder: '请输入部门名称' },
  { key: 'orderNum', label: '显示排序', prop: 'orderNum', type: 'number', min: 0 },
  { key: 'leader', label: '负责人', prop: 'leader', type: 'input', placeholder: '请输入负责人', maxlength: 20 },
  { key: 'phone', label: '联系电话', prop: 'phone', type: 'input', placeholder: '请输入联系电话', maxlength: 11 },
  { key: 'email', label: '邮箱', prop: 'email', type: 'input', placeholder: '请输入邮箱', maxlength: 50 },
  { key: 'status', label: '部门状态', prop: 'status', type: 'radio', options: sys_normal_disable.value }
]);
const {
  expanding,
  expandProgress,
  visibleRows: visibleDeptRows,
  rootLevelExpanded,
  expandBusyText,
  setRows: setDeptRows,
  toggleRow: handleToggleDeptRow,
  toggleRootLevel: handleToggleRootLevel,
  cancelPendingExpand
} = useHynVirtualTreeTable<DeptVO>(deptList, {
  getRowKey: row => row.deptId,
  getParentKey: row => row.parentId,
  batchSize: 64
});
const expandToggleText = computed(() => (rootLevelExpanded.value ? '收起全部' : '展开一级'));
const selectedDept = computed(() => {
  const selectedKey = selectedDeptKeys.value[0];
  if (selectedKey === undefined) {
    return undefined;
  }
  return deptList.value.find(dept => String(dept.deptId) === String(selectedKey));
});
const syncingAnyAdTask = computed(() => syncingDeptAd.value || syncingDomainUser.value);
const syncDeptAdDisabled = computed(() => loading.value || expanding.value || syncingAnyAdTask.value);
const syncDomainUserDisabled = computed(() => loading.value || expanding.value || syncingAnyAdTask.value || selectedDept.value === undefined);

const waitForNextPaint = (): Promise<void> => {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0);
      return;
    }
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });
};

/** 取消部门列表的未完成回写。 */
const cancelPendingListResult = (): void => {
  listRequestId++;
};

/** 停止列表 loading，避免离场后缓存页再次激活时停留在加载态。 */
const stopListLoading = (): void => {
  setLoading(false);
};

/** 延后一帧停止 loading，避免路由离开守卫同步触发表格布局更新。 */
const stopListLoadingAfterPaint = (): void => {
  void waitForNextPaint().then(() => {
    stopListLoading();
  });
};

/** 统一处理部门页离场清理，避免 deactivated 与路由守卫重复触发表格布局。 */
const cleanupDeptTableOnLeave = (stopAfterPaint: boolean): void => {
  if (hasCleanedCurrentLeave) {
    return;
  }
  hasCleanedCurrentLeave = true;
  cancelPendingListResult();
  cancelPendingExpand();
  if (stopAfterPaint) {
    stopListLoadingAfterPaint();
    return;
  }
  stopListLoading();
};

/** 查询部门列表。 */
const getList = async () => {
  const requestId = ++listRequestId;
  setLoading(true);
  try {
    const res = await listDept(queryParams.value);
    if (requestId !== listRequestId) {
      return;
    }
    setDeptRows(res.data);
    if (selectedDept.value === undefined) {
      selectedDeptKeys.value = [];
    }
  } finally {
    if (requestId === listRequestId) {
      setLoading(false);
    }
  }
};

/** 构造 AD 用户同步请求体，字段严格按已确认接口示例传递。 */
const buildSyncUserFromAdRequest = (dept: DeptVO): SyncUserFromAdRequest => {
  return {
    deptId: dept.deptId,
    orgFilterDn: '',
    includeChildren: true,
    includeDisabled: true
  };
};

/** 同步 AD 部门数据；接口不接收任何页面参数。 */
const handleSyncDeptAd = async (): Promise<void> => {
  await modal.confirm('确认从 AD 组织架构同步部门数据吗？');
  syncingDeptAd.value = true;
  try {
    await syncDeptFromAd();
    modal.msgSuccess('部门同步成功');
    await getList();
  } finally {
    syncingDeptAd.value = false;
  }
};

/** 按当前选中部门同步域账号用户数据；失败由请求层继续抛出。 */
const handleSyncDomainUser = async (): Promise<void> => {
  const dept = selectedDept.value;
  if (!dept) {
    modal.msgError('请选择要同步的部门');
    return;
  }
  await modal.confirm('确认同步"' + dept.deptName + '"部门下的域账号用户吗？');
  syncingDomainUser.value = true;
  try {
    await syncUserFromAd(buildSyncUserFromAdRequest(dept));
    modal.msgSuccess('域账号用户同步成功');
    await getList();
  } finally {
    syncingDomainUser.value = false;
  }
};

/** 取消按钮 */
const cancel = () => {
  reset();
  closeDialog();
};
/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  deptDialogRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  afterReset: () => {
    handleQuery();
  }
});

/** 新增按钮操作 */
const handleAdd = async (row?: Partial<DeptVO>) => {
  reset();
  if (row?.deptId) {
    form.value.parentId = row.deptId;
  }
  setTitle('添加部门');
  openDialog();
  await withDialogLoading(async () => {
    const res = await listDept();
    deptOptions.value = handleTree<DeptOptionsType>(res.data, 'deptId') ?? [];
  });
};

/** 修改按钮操作 */
const handleUpdate = async (row: Partial<DeptVO>) => {
  reset();
  setTitle('修改部门');
  openDialog();
  await withDialogLoading(async () => {
    const [res, response] = await Promise.all([getDept(row.deptId), listDeptExcludeChild(row.deptId)]);
    form.value = res.data;
    const data = handleTree<DeptOptionsType>(response.data, 'deptId') ?? [];
    deptOptions.value = data;
    if (data.length === 0) {
      const noResultsOptions: DeptOptionsType = {
        deptId: res.data.parentId,
        deptName: res.data.parentName,
        children: []
      };
      deptOptions.value.push(noResultsOptions);
    }
  });
};
/** 提交按钮 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.deptId ? await updateDept(form.value) : await addDept(form.value);
  });
  modal.msgSuccess('操作成功');
  closeDialog();
  await getList();
};
/** 删除按钮操作 */
const handleDelete = async (row: Partial<DeptVO>) => {
  await modal.confirm('是否确认删除名称为"' + row.deptName + '"的数据项?');
  await delDept(row.deptId);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(() => {
  hasCleanedCurrentLeave = false;
  getList();
});

onActivated(() => {
  hasCleanedCurrentLeave = false;
  if (!loading.value && deptList.value.length === 0) {
    getList();
  }
});

onDeactivated(() => {
  cleanupDeptTableOnLeave(false);
});

onBeforeRouteLeave(() => {
  cleanupDeptTableOnLeave(true);
});

onBeforeUnmount(() => {
  cleanupDeptTableOnLeave(false);
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.table-inline-status {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
</style>
