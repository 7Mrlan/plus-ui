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

      <virtual-tree-table
        :rows="visibleDeptRows"
        :columns="deptTableColumns"
        :loading="isInitialTableLoading"
        :busy="expanding"
        :busy-text="expandBusyText"
        :progress="expandProgress"
        empty-text="暂无部门数据"
        @toggle-row="handleToggleDeptRow"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
        <template #createTime="{ row }">
          <span>{{ parseTime(row.createTime) }}</span>
        </template>
        <template #action="{ row }">
          <div class="dept-action-buttons">
            <button
              v-hasPermi="['system:dept:edit']"
              class="table-icon-action"
              type="button"
              title="修改"
              aria-label="修改"
              @click.stop="handleUpdate(row)"
            >
              <Edit aria-hidden="true" />
            </button>
            <button
              v-hasPermi="['system:dept:add']"
              class="table-icon-action"
              type="button"
              title="新增"
              aria-label="新增"
              @click.stop="handleAdd(row)"
            >
              <Plus aria-hidden="true" />
            </button>
            <button
              v-hasPermi="['system:dept:remove']"
              class="table-icon-action"
              type="button"
              title="删除"
              aria-label="删除"
              @click.stop="handleDelete(row)"
            >
              <Delete aria-hidden="true" />
            </button>
          </div>
        </template>
      </virtual-tree-table>
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" destroy-on-close append-to-body width="600px">
      <el-form ref="deptFormRef" v-loading="dialogLoading" :model="form" :rules="rules" label-width="80px">
        <el-row>
          <el-col v-if="form.parentId !== 0" :span="24">
            <el-form-item label="上级部门" prop="parentId">
              <el-tree-select
                v-model="form.parentId"
                :data="deptOptions"
                :props="{ value: 'deptId', label: 'deptName', children: 'children' } as any"
                value-key="deptId"
                placeholder="选择上级部门"
                check-strictly
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="部门名称" prop="deptName">
              <el-input v-model="form.deptName" placeholder="请输入部门名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="显示排序" prop="orderNum">
              <el-input-number v-model="form.orderNum" controls-position="right" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="负责人" prop="leader">
              <el-input v-model="form.leader" placeholder="请输入负责人" maxlength="20" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入联系电话" maxlength="11" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="form.email" placeholder="请输入邮箱" maxlength="50" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="部门状态">
              <el-radio-group v-model="form.status">
                <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">
                  {{ dict.label }}
                </el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" :disabled="dialogLoading" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Dept" lang="ts">
import { Delete, Edit, Plus } from '@element-plus/icons-vue';
import { listDept, getDept, delDept, addDept, updateDept, listDeptExcludeChild } from '@/api/system/dept';
import { DeptForm, DeptQuery, DeptVO } from '@/api/system/dept/types';
import VirtualTreeTable from '@/components/VirtualTreeTable/index.vue';
import type { VirtualTreeTableColumn, VirtualTreeTableRow } from '@/components/VirtualTreeTable/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { handleTree, parseTime } from '@/utils/platform';

type DeptRowKey = string;

interface DeptOptionsType {
  deptId: number | string;
  deptName: string;
  children: DeptOptionsType[];
}

interface DeptTreeIndex {
  rootRows: DeptVO[];
  rowByKey: Map<DeptRowKey, DeptVO>;
  childrenByParentKey: Map<DeptRowKey, DeptVO[]>;
}

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

const deptList = ref<DeptVO[]>([]);
const expandedDeptKeys = shallowRef<Set<DeptRowKey>>(new Set<DeptRowKey>());
const { loading, setLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const deptOptions = ref<DeptOptionsType[]>([]);
const isInitialTableLoading = computed(() => loading.value && deptList.value.length === 0);
const expanding = ref(false);
const expandProgress = ref(0);
const expandProgressLabel = ref('');
let listRequestId = 0;
let expandTaskId = 0;
let hasCleanedCurrentLeave = false;

const queryFormRef = ref<ElFormInstance>();
const deptFormRef = ref<ElFormInstance>();
const deptTableColumns: VirtualTreeTableColumn<DeptVO>[] = [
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
    width: 150,
    align: 'center',
    sticky: 'right',
    slot: 'action'
  }
];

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

const deptTreeIndex = computed<DeptTreeIndex>(() => buildDeptTreeIndex(deptList.value));
const visibleDeptRows = computed<VirtualTreeTableRow<DeptVO>[]>(() =>
  flattenVisibleDeptRows(deptTreeIndex.value, expandedDeptKeys.value)
);
const rootLevelExpanded = computed(() => areRootRowsExpanded(deptTreeIndex.value, expandedDeptKeys.value));
const expandToggleText = computed(() => (rootLevelExpanded.value ? '收起全部' : '展开一级'));
const expandBusyText = computed(() => {
  if (!expanding.value) {
    return '';
  }
  return `${expandProgressLabel.value} ${Math.round(expandProgress.value * 100)}%`;
});

const toDeptKey = (value: number | string | undefined | null): DeptRowKey => {
  return value === undefined || value === null ? '' : String(value);
};

const buildDeptTreeIndex = (rows: DeptVO[]): DeptTreeIndex => {
  const rowByKey = new Map<DeptRowKey, DeptVO>();
  const childrenByParentKey = new Map<DeptRowKey, DeptVO[]>();
  const rootRows: DeptVO[] = [];

  rows.forEach(row => {
    rowByKey.set(toDeptKey(row.deptId), row);
  });

  rows.forEach(row => {
    const parentKey = toDeptKey(row.parentId);
    if (!parentKey || parentKey === '0' || !rowByKey.has(parentKey)) {
      rootRows.push(row);
      return;
    }
    const children = childrenByParentKey.get(parentKey) ?? [];
    children.push(row);
    childrenByParentKey.set(parentKey, children);
  });

  return {
    rootRows,
    rowByKey,
    childrenByParentKey
  };
};

const flattenVisibleDeptRows = (
  treeIndex: DeptTreeIndex,
  expandedKeys: ReadonlySet<DeptRowKey>
): VirtualTreeTableRow<DeptVO>[] => {
  const visibleRows: VirtualTreeTableRow<DeptVO>[] = [];
  const appendRows = (rows: DeptVO[], depth: number): void => {
    rows.forEach(row => {
      const key = toDeptKey(row.deptId);
      const children = treeIndex.childrenByParentKey.get(key) ?? [];
      const expanded = expandedKeys.has(key);
      visibleRows.push({
        key,
        row,
        depth,
        hasChildren: children.length > 0,
        expanded
      });
      if (expanded && children.length > 0) {
        appendRows(children, depth + 1);
      }
    });
  };
  appendRows(treeIndex.rootRows, 0);
  return visibleRows;
};

const getExpandableRootKeys = (treeIndex: DeptTreeIndex): DeptRowKey[] => {
  return treeIndex.rootRows
    .map(row => toDeptKey(row.deptId))
    .filter(key => (treeIndex.childrenByParentKey.get(key)?.length ?? 0) > 0);
};

const areRootRowsExpanded = (treeIndex: DeptTreeIndex, expandedKeys: ReadonlySet<DeptRowKey>): boolean => {
  const rootKeys = getExpandableRootKeys(treeIndex);
  return rootKeys.length > 0 && rootKeys.every(key => expandedKeys.has(key));
};

const filterExpandedKeys = (
  expandedKeys: ReadonlySet<DeptRowKey>,
  treeIndex: DeptTreeIndex
): Set<DeptRowKey> => {
  const nextKeys = new Set<DeptRowKey>();
  expandedKeys.forEach(key => {
    if (treeIndex.rowByKey.has(key) && (treeIndex.childrenByParentKey.get(key)?.length ?? 0) > 0) {
      nextKeys.add(key);
    }
  });
  return nextKeys;
};

const setDeptRows = (rows: DeptVO[]): void => {
  const nextIndex = buildDeptTreeIndex(rows);
  deptList.value = rows;
  expandedDeptKeys.value = filterExpandedKeys(expandedDeptKeys.value, nextIndex);
};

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

/** 取消未完成的展开任务。 */
const cancelPendingExpand = (): void => {
  expandTaskId++;
  expanding.value = false;
  expandProgress.value = 0;
  expandProgressLabel.value = '';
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

const publishExpandBatch = async (
  taskId: number,
  nextKeys: Set<DeptRowKey>,
  targetKeys: DeptRowKey[],
  endIndex: number
): Promise<boolean> => {
  if (taskId !== expandTaskId) {
    return false;
  }
  expandedDeptKeys.value = new Set(nextKeys);
  expandProgress.value = targetKeys.length === 0 ? 1 : endIndex / targetKeys.length;
  await waitForNextPaint();
  return taskId === expandTaskId;
};

/** 分帧展开根部门，避免一次性展开很多根节点阻塞菜单切换。 */
const expandRootLevel = async (): Promise<void> => {
  const rootKeys = getExpandableRootKeys(deptTreeIndex.value);
  const nextKeys = new Set<DeptRowKey>(expandedDeptKeys.value);
  const taskId = ++expandTaskId;
  const batchSize = 64;
  expanding.value = true;
  expandProgress.value = 0;
  expandProgressLabel.value = '正在展开一级';
  try {
    if (rootKeys.length === 0) {
      expandProgress.value = 1;
      return;
    }
    for (let index = 0; index < rootKeys.length; index += batchSize) {
      const currentKeys = rootKeys.slice(index, index + batchSize);
      currentKeys.forEach(key => {
        nextKeys.add(key);
      });
      const endIndex = Math.min(index + batchSize, rootKeys.length);
      const active = await publishExpandBatch(taskId, nextKeys, rootKeys, endIndex);
      if (!active) {
        return;
      }
    }
  } finally {
    if (taskId === expandTaskId) {
      expanding.value = false;
      expandProgress.value = 0;
      expandProgressLabel.value = '';
    }
  }
};

/** 展开一级或收起全部部门。 */
const handleToggleRootLevel = async (): Promise<void> => {
  if (expanding.value) {
    return;
  }
  if (rootLevelExpanded.value) {
    cancelPendingExpand();
    expandedDeptKeys.value = new Set<DeptRowKey>();
    return;
  }
  await expandRootLevel();
};

/** 展开或收起单个部门节点。 */
const handleToggleDeptRow = (treeRow: VirtualTreeTableRow<DeptVO>): void => {
  const nextKeys = new Set<DeptRowKey>(expandedDeptKeys.value);
  const key = toDeptKey(treeRow.row.deptId);
  if (treeRow.expanded) {
    nextKeys.delete(key);
  } else {
    nextKeys.add(key);
  }
  expandedDeptKeys.value = nextKeys;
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
    setDeptRows(res.data ?? []);
  } finally {
    if (requestId === listRequestId) {
      setLoading(false);
    }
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
  deptFormRef.value?.resetFields();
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
const submitForm = () => {
  deptFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      form.value.deptId ? await updateDept(form.value) : await addDept(form.value);
      modal.msgSuccess('操作成功');
      closeDialog();
      await getList();
    }
  });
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

.dept-action-buttons {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.table-icon-action {
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-md);
  background: var(--app-accent-subtle);
  color: var(--el-color-primary);
  cursor: pointer;
  transition:
    background-color 0.12s ease,
    color 0.12s ease,
    transform 0.12s ease;
}

.table-icon-action:hover {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  transform: translateY(-1px);
}

.table-icon-action svg {
  width: 16px;
  height: 16px;
}
</style>
