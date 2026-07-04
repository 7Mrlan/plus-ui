<template>
  <div class="p-2 app-container system-dept-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemDept.searchKicker') }}</span>
              <h3>{{ t('app.systemDept.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemDept.field.deptName')" prop="deptName">
            <el-input
              v-model="queryParams.deptName"
              :placeholder="t('app.systemDept.placeholder.deptName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemDept.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemDept.placeholder.status')" clearable>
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
            <span class="panel-kicker">{{ t('app.systemDept.listKicker') }}</span>
            <h3>{{ t('app.systemDept.listTitle') }}</h3>
            <p>{{ t('app.systemDept.listSummary') }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:dept:add']" type="primary" plain icon="Plus" @click="handleAdd()">
              {{ t('app.common.add') }}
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
              {{ t('app.systemDept.syncDept') }}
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
              {{ t('app.systemDept.syncDomainUsers') }}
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
        :empty-text="t('app.systemDept.emptyText')"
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
    <dept-user-settings-dialog ref="deptUserSettingsDialogRef" @saved="handleDeptUserSettingsSaved" />
  </div>
</template>

<script setup name="Dept" lang="ts">
import { Delete, Edit, Plus, Setting } from '@element-plus/icons-vue';
import type { FormRules } from 'element-plus';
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
import { useAppI18n } from '@/utils/i18n';
import { handleTree, parseTime } from '@/utils/platform';
import DeptUserSettingsDialog from './DeptUserSettingsDialog.vue';

/**
 * 部门父级选择树节点。
 *
 * @remarks
 * 该结构只服务弹窗中的父部门选择，字段名沿用 Hyn treeSelect 绑定，不等同于完整 `DeptVO`。
 */
interface DeptOptionsType {
  deptId: number | string;
  deptName: string;
  children: DeptOptionsType[];
}

const { t } = useAppI18n();
const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

// 部门列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const deptList = ref<DeptVO[]>([]);
const { loading, setLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
// 部门选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const deptOptions = ref<DeptOptionsType[]>([]);
/** 虚拟树表当前选中的部门主键，同步域账号用户时以第一项作为目标部门。 */
const selectedDeptKeys = ref<HynVirtualTreeTableKey[]>([]);
const syncingDeptAd = ref(false);
const syncingDomainUser = ref(false);
const isInitialTableLoading = computed(() => loading.value && deptList.value.length === 0);
let listRequestId = 0;
let hasCleanedCurrentLeave = false;

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const deptDialogRef = ref<HynDialogExpose>();
const deptUserSettingsDialogRef = ref<InstanceType<typeof DeptUserSettingsDialog>>();
// 部门表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const deptTableColumns = computed<HynVirtualTreeTableColumn<DeptVO>[]>(() => [
  {
    key: 'deptName',
    title: t('app.systemDept.field.deptName'),
    field: 'deptName',
    minWidth: 280,
    tree: true
  },
  {
    key: 'orderNum',
    title: t('app.systemDept.field.orderNum'),
    field: 'orderNum',
    width: 200,
    align: 'center'
  },
  {
    key: 'status',
    title: t('app.systemDept.field.status'),
    field: 'status',
    width: 100,
    align: 'center',
    slot: 'status'
  },
  {
    key: 'createTime',
    title: t('app.systemDept.field.createTime'),
    field: 'createTime',
    width: 200,
    align: 'center',
    slot: 'createTime'
  },
  {
    key: 'action',
    title: t('app.common.action'),
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'settings',
        label: t('app.systemDept.userSettings.action'),
        icon: Setting,
        permissions: ['system:dept:edit'],
        onClick: handleOpenDeptUserSettings
      },
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:dept:edit'],
        onClick: handleUpdate
      },
      {
        key: 'add',
        label: t('app.common.add'),
        icon: Plus,
        permissions: ['system:dept:add'],
        onClick: handleAdd
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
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
  rules: {}
};
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<DeptForm, DeptQuery>>(initData);

const { queryParams, form } = toRefs<PageData<DeptForm, DeptQuery>>(data);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
// 部门树节点会影响用户和角色数据范围，提交前必须校验父级、名称和排序。
const rules = computed<FormRules>(() => ({
  parentId: [{ required: true, message: t('app.systemDept.rule.parentId'), trigger: 'blur' }],
  deptName: [{ required: true, message: t('app.systemDept.rule.deptName'), trigger: 'blur' }],
  orderNum: [{ required: true, message: t('app.systemDept.rule.orderNum'), trigger: 'blur' }],
  email: [
    {
      type: 'email',
      message: t('app.systemDept.rule.email'),
      trigger: ['blur', 'change']
    }
  ],
  phone: [
    {
      pattern: /^1[3456789][0-9]\d{8}$/,
      message: t('app.systemDept.rule.phone'),
      trigger: 'blur'
    }
  ]
}));
// 部门表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const deptFormFields = computed<HynDialogField<DeptForm>[]>(() => [
  {
    key: 'parentId',
    label: t('app.systemDept.field.parentDept'),
    prop: 'parentId',
    type: 'treeSelect',
    data: deptOptions.value,
    props: { value: 'deptId', label: 'deptName', children: 'children' },
    valueKey: 'deptId',
    placeholder: t('app.systemDept.placeholder.parentDept'),
    visible: model => model.parentId !== 0
  },
  {
    key: 'deptName',
    label: t('app.systemDept.field.deptName'),
    prop: 'deptName',
    type: 'input',
    placeholder: t('app.systemDept.placeholder.deptName')
  },
  { key: 'orderNum', label: t('app.systemDept.field.displayOrder'), prop: 'orderNum', type: 'number', min: 0 },
  {
    key: 'leader',
    label: t('app.systemDept.field.leader'),
    prop: 'leader',
    type: 'input',
    placeholder: t('app.systemDept.placeholder.leader'),
    maxlength: 20
  },
  {
    key: 'phone',
    label: t('app.systemDept.field.phone'),
    prop: 'phone',
    type: 'input',
    placeholder: t('app.systemDept.placeholder.phone'),
    maxlength: 11
  },
  {
    key: 'email',
    label: t('app.systemDept.field.email'),
    prop: 'email',
    type: 'input',
    placeholder: t('app.systemDept.placeholder.email'),
    maxlength: 50
  },
  { key: 'status', label: t('app.systemDept.field.deptStatus'), prop: 'status', type: 'radio', options: sys_normal_disable.value }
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
const expandToggleText = computed(() =>
  rootLevelExpanded.value ? t('app.generator.collapseAll') : t('app.generator.expandOne')
);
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

/**
 * 等待浏览器完成一帧渲染。
 *
 * @remarks
 * 离开部门页时延后一帧停止 loading，可以避开缓存页切换中的表格布局抖动。
 */
const waitForNextPaint = (): Promise<void> => {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame !== 'function') {
      // 非浏览器环境没有 RAF，使用宏任务保持异步边界即可。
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
    // 只允许最后一次请求回写树表，避免快速切换或离开页面后旧响应覆盖新数据。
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
    // 后端按部门主键决定 AD 组织过滤范围，其他开关沿用当前“同步该部门及子级”的产品语义。
    deptId: dept.deptId,
    orgFilterDn: '',
    includeChildren: true,
    includeDisabled: true
  };
};

/** 同步 AD 部门数据；接口不接收任何页面参数。 */
const handleSyncDeptAd = async (): Promise<void> => {
  await modal.confirm(t('app.systemDept.syncDeptConfirm'));
  syncingDeptAd.value = true;
  try {
    // 部门同步会改变整棵树结构，成功后必须重新拉取部门列表。
    await syncDeptFromAd();
    modal.msgSuccess(t('app.systemDept.syncDeptSuccess'));
    await getList();
  } finally {
    syncingDeptAd.value = false;
  }
};

/** 按当前选中部门同步域账号用户数据；失败由请求层继续抛出。 */
const handleSyncDomainUser = async (): Promise<void> => {
  const dept = selectedDept.value;
  if (!dept) {
    modal.msgError(t('app.systemDept.selectSyncDept'));
    return;
  }
  await modal.confirm(t('app.systemDept.syncDomainUsersConfirm', { name: dept.deptName ?? '' }));
  syncingDomainUser.value = true;
  try {
    // 域账号同步以当前选中部门为边界，避免误把全域用户写入根部门。
    await syncUserFromAd(buildSyncUserFromAdRequest(dept));
    modal.msgSuccess(t('app.systemDept.syncDomainUsersSuccess'));
    await getList();
  } finally {
    syncingDomainUser.value = false;
  }
};

/** 打开部门用户设置弹窗，当前行即为已选择部门。 */
const handleOpenDeptUserSettings = (row: DeptVO): void => {
  void deptUserSettingsDialogRef.value?.openDialog(row);
};

/** 部门用户设置保存成功后刷新部门树，确保默认角色字段保持最新。 */
const handleDeptUserSettingsSaved = (): void => {
  void getList();
};

const cancel = () => {
  reset();
  closeDialog();
};
/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  deptDialogRef.value?.resetFields();
};

/** 提交部门筛选条件，虚拟树会按新结果重建可见行。 */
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

/**
 * 打开新增部门弹窗。
 *
 * @remarks
 * 从行内新增时默认以当前部门作为父部门；父部门树使用全量部门列表，保证可以选择任意合法父级。
 */
const handleAdd = async (row?: Partial<DeptVO>) => {
  reset();
  if (row?.deptId) {
    form.value.parentId = row.deptId;
  }
  setTitle(t('app.systemDept.dialog.create'));
  openDialog();
  await withDialogLoading(async () => {
    const res = await listDept();
    deptOptions.value = handleTree<DeptOptionsType>(res.data, 'deptId') ?? [];
  });
};

/**
 * 打开编辑部门弹窗。
 *
 * @remarks
 * 父部门选项排除当前部门及子级，防止保存后形成循环树；若父级不在返回列表中，补一个只读回显节点。
 */
const handleUpdate = async (row: Partial<DeptVO>) => {
  reset();
  setTitle(t('app.systemDept.dialog.edit'));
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
/** 保存部门表单，新增和修改共用模型，成功后刷新整棵部门树。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.deptId ? await updateDept(form.value) : await addDept(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};
/**
 * 删除部门。
 *
 * @remarks
 * 后端负责校验子部门和用户引用；前端删除成功后刷新虚拟树，避免可见行缓存保留已删除节点。
 */
const handleDelete = async (row: Partial<DeptVO>) => {
  await modal.confirm(t('app.systemDept.deleteConfirm', { name: row.deptName ?? '' }));
  await delDept(row.deptId);
  await getList();
  modal.msgSuccess(t('app.systemDept.deleteSuccess'));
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
