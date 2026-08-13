<template>
  <div class="p-2 system-role-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemRole.searchKicker') }}</span>
              <h3>{{ t('app.systemRole.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemRole.field.roleName')" prop="roleName">
            <el-input
              v-model="queryParams.roleName"
              :placeholder="t('app.systemRole.placeholder.roleName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.roleKey')" prop="roleKey">
            <el-input
              v-model="queryParams.roleKey"
              :placeholder="t('app.systemRole.placeholder.roleKey')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.dept')" prop="deptId">
            <hyn-dept-select
              v-model="queryParams.deptId"
              :placeholder="t('app.systemRole.placeholder.dept')"
              clearable
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemRole.placeholder.status')" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.systemRole.field.createTime')" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              range-separator="-"
              :start-placeholder="t('app.systemRole.placeholder.startDate')"
              :end-placeholder="t('app.systemRole.placeholder.endDate')"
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
            <span class="panel-kicker">{{ t('app.systemRole.listKicker') }}</span>
            <h3>{{ t('app.systemRole.listTitle') }}</h3>
            <p>{{ t('app.systemRole.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:role:add']" type="primary" plain icon="Plus" @click="handleAdd()">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:edit']"
              type="success"
              plain
              :disabled="single || hasSelectedProtectedAdminRole"
              icon="Edit"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:remove']"
              type="danger"
              plain
              :disabled="ids.length === 0 || hasSelectedProtectedAdminRole"
              icon="Delete"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button
              v-hasPermi="['system:role:edit']"
              type="info"
              plain
              :disabled="ids.length === 0 || hasSelectedProtectedAdminRole"
              icon="OfficeBuilding"
              @click="handleBatchSetOwnedDept"
            >
              {{ t('app.systemRole.action.batchSetOwnedDept') }}
            </el-button>
            <el-button v-hasPermi="['system:role:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="roleList"
        :columns="roleTableColumns"
        :row-key="getRoleRowKey"
        :loading="loading"
        selection
        :row-disabled="isProtectedAdminRole"
        :empty-text="t('app.systemRole.emptyText')"
        @selection-change="handleRoleSelectionChange"
      >
        <template #status="{ row }">
          <el-switch
            v-model="row.status"
            active-value="0"
            inactive-value="1"
            :disabled="isProtectedAdminRole(row)"
            @change="handleStatusChange(row)"
          ></el-switch>
        </template>
      </hyn-table>

      <pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </el-card>

    <hyn-dialog
      ref="roleDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="720px"
      :model="form"
      :fields="roleFormFields"
      :rules="rules"
      label-width="100px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="reset"
    />

    <hyn-dialog
      v-model="batchOwnedDeptDialog.visible"
      :title="t('app.systemRole.dialog.batchSetOwnedDept')"
      width="480px"
      :model="batchOwnedDeptForm"
      :fields="batchOwnedDeptFields"
      :rules="batchOwnedDeptRules"
      label-width="100px"
      :form-loading="batchOwnedDeptDialogLoading"
      :confirm-loading="batchOwnedDeptDialogLoading"
      @submit="submitBatchOwnedDept"
      @cancel="cancelBatchOwnedDept"
      @closed="resetBatchOwnedDeptForm"
    />

    <!-- 分配角色权限对话框 -->
    <hyn-dialog
      v-model="openDataScope"
      :title="dialog.title"
      width="760px"
      :confirm-loading="permissionLoading"
      @confirm="submitDataScope"
      @cancel="cancelDataScope"
      @closed="cancelDataScope"
    >
      <role-permission-panel
        ref="permissionPanelRef"
        v-model:permission-tab="permissionTab"
        v-model:menu-expand="menuExpand"
        v-model:menu-node-all="menuNodeAll"
        v-model:dept-expand="deptExpand"
        v-model:dept-node-all="deptNodeAll"
        :form="form"
        :permission-loading="permissionLoading"
        :menu-options="menuOptions"
        :dept-options="deptOptions"
        :data-scope-options="dataScopeOptions"
        :is-menu-permission-hidden="isMenuPermissionHidden"
        :is-permission-checked="isPermissionChecked"
        :handle-menu-tree-check="handleMenuTreeCheck"
        :handle-button-permission-change="handleButtonPermissionChange"
        :handle-checked-tree-expand="handleCheckedTreeExpand"
        :handle-checked-tree-node-all="handleCheckedTreeNodeAll"
        :handle-checked-tree-connect="handleCheckedTreeConnect"
        :data-scope-select-change="dataScopeSelectChange"
      />
    </hyn-dialog>
  </div>
</template>

<script setup name="Role" lang="ts">
import type { FormRules } from 'element-plus';
import { CircleCheck, Delete, Edit, User as UserIcon } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import type { DeptTreeVO } from '@/api/system/dept/types';
import type { RoleForm, RoleOwnedDeptBatchPayload, RoleQuery, RoleSubmitForm, RoleVO } from '@/api/system/role/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableFormatterContext,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { roleAppMenuTreeselect } from '@/api/system/menu';
import {
  addRole,
  batchSetRoleOwnedDept,
  changeRoleStatus,
  delRole,
  getRole,
  listRole,
  updateRole
} from '@/api/system/role';
import { deptTreeSelect as listDeptTree } from '@/api/system/user';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { download as requestDownload } from '@/utils/request';
import {
  buildRoleMenuAppMapFromTree,
  includesProtectedAdminRole,
  includesProtectedAdminRoleId,
  isProtectedAdminRole
} from './permission';
import RolePermissionPanel from './RolePermissionPanel.vue';
import { useRolePermissionDialog } from './useRolePermissionDialog';

const router = useRouter();
const { t } = useAppI18n();
const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

// 角色列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const roleList = ref<RoleVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const roleDialogRef = ref<HynDialogExpose>();
/** 归属部门列通过与角色表单一致的部门树接口，将列表返回的部门主键转为可读名称。 */
const roleDeptNameMap = shallowRef<Map<string, string>>(new Map());

/** 角色表单初始值，菜单权限和数据权限共用该模型但提交时会按接口拆分。 */
const initForm: RoleForm = {
  roleId: undefined,
  deptId: [],
  roleSort: 1,
  status: '0',
  roleName: '',
  roleKey: '',
  menuCheckStrictly: true,
  deptCheckStrictly: true,
  remark: '',
  dataScope: '1',
  menuAppMap: {},
  deptIds: []
};

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<RoleForm, RoleQuery>>({
  form: { ...initForm },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    roleName: '',
    roleKey: '',
    deptId: undefined,
    status: ''
  },
  rules: {}
});
const { form, queryParams } = toRefs(data);
/** 批量归属部门弹窗仅维护本次提交的角色和部门主键，避免污染角色基础信息编辑表单。 */
const batchOwnedDeptForm = reactive<RoleOwnedDeptBatchPayload>({
  roleIds: [],
  deptIds: []
});
// 角色表单校验保护角色编码、排序和权限范围，错误配置会影响后续菜单和数据权限。
const rules = computed<FormRules>(() => ({
  roleName: [
    {
      required: true,
      message: t('app.systemRole.rule.roleName'),
      trigger: 'blur'
    }
  ],
  roleKey: [
    {
      required: true,
      message: t('app.systemRole.rule.roleKey'),
      trigger: 'blur'
    }
  ],
  roleSort: [
    {
      required: true,
      message: t('app.systemRole.rule.roleSort'),
      trigger: 'blur'
    }
  ]
}));
const { ids, selectedRows, single, handleSelectionChange } = useTableSelection<RoleVO>(item => item.roleId);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
const {
  dialog: batchOwnedDeptDialog,
  dialogLoading: batchOwnedDeptDialogLoading,
  openDialog: openBatchOwnedDeptDialog,
  closeDialog: closeBatchOwnedDeptDialog,
  withDialogLoading: withBatchOwnedDeptDialogLoading
} = useDialogState();
/** 批量归属部门必须至少选择一个部门，防止误把选中角色的归属部门清空。 */
const batchOwnedDeptRules = computed<FormRules>(() => ({
  deptIds: [{ required: true, type: 'array', message: t('app.systemRole.rule.ownedDeptRequired'), trigger: 'change' }]
}));
/** 批量归属部门弹窗复用 HYN 系统部门选择器，并按接口契约提交部门主键数组。 */
const batchOwnedDeptFields = computed<HynDialogField<RoleOwnedDeptBatchPayload>[]>(() => [
  {
    key: 'deptIds',
    label: t('app.systemRole.field.ownedDept'),
    prop: 'deptIds',
    type: 'deptSelect',
    multiple: true,
    placeholder: t('app.systemRole.placeholder.ownedDept')
  }
]);
/** HynTable 的受控选中键，批量删除和受保护角色判断都依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const {
  permissionPanelRef,
  openDataScope,
  permissionLoading,
  permissionTab,
  menuExpand,
  menuNodeAll,
  deptExpand,
  deptNodeAll,
  menuOptions,
  deptOptions,
  dataScopeOptions,
  isMenuPermissionHidden,
  isPermissionChecked,
  handleMenuTreeCheck,
  handleButtonPermissionChange,
  handleCheckedTreeExpand,
  handleCheckedTreeNodeAll,
  handleCheckedTreeConnect,
  dataScopeSelectChange,
  handleDataScope,
  submitDataScope,
  cancelDataScope,
  resetPermissionDialog
} = useRolePermissionDialog({
  form,
  initForm,
  setTitle,
  refreshRoleList: () => {
    getList();
  },
  createRoleSubmitForm: roleForm => createRoleSubmitForm(roleForm)
});
// 角色表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const roleFormFields = computed<HynDialogField<RoleForm>[]>(() => [
  {
    key: 'roleName',
    label: t('app.systemRole.field.roleName'),
    prop: 'roleName',
    type: 'input',
    placeholder: t('app.systemRole.placeholder.roleName')
  },
  {
    key: 'roleKey',
    label: t('app.systemRole.field.roleKey'),
    prop: 'roleKey',
    type: 'input',
    placeholder: t('app.systemRole.placeholder.roleKey'),
    tooltip: t('app.systemRole.tooltip.roleKey')
  },
  {
    key: 'deptId',
    label: t('app.systemRole.field.dept'),
    prop: 'deptId',
    type: 'deptSelect',
    multiple: true,
    linkage: form.value.deptCheckStrictly,
    onLinkageChange: (linkage, model) => {
      model.deptCheckStrictly = linkage;
    },
    placeholder: t('app.systemRole.placeholder.dept')
  },
  {
    key: 'roleSort',
    label: t('app.systemRole.field.roleSort'),
    prop: 'roleSort',
    type: 'number',
    min: 0
  },
  {
    key: 'status',
    label: t('app.systemRole.field.status'),
    prop: 'status',
    type: 'radio',
    options: sys_normal_disable.value
  },
  {
    key: 'remark',
    label: t('app.systemRole.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemRole.placeholder.remark'),
    rows: 3
  }
]);

/**
 * 将部门树拍平为主键到名称的索引，列表行只返回部门主键时可复用添加角色的部门选项展示名称。
 */
const createDeptNameMap = (deptTree: DeptTreeVO[]): Map<string, string> => {
  const deptNameMap = new Map<string, string>();
  const pendingNodes = [...deptTree];
  while (pendingNodes.length > 0) {
    const dept = pendingNodes.pop();
    if (!dept) {
      continue;
    }
    deptNameMap.set(String(dept.id), dept.label);
    pendingNodes.push(...dept.children);
  }
  return deptNameMap;
};

/** 将角色可能为单个或多个的归属部门主键归一化为列表展示所需的主键数组。 */
const normalizeRoleDeptIds = (deptId: RoleVO['deptId']): Array<string | number> => {
  if (Array.isArray(deptId)) {
    return deptId;
  }
  return deptId === undefined || deptId === null ? [] : [deptId];
};

/** 为角色列表的归属部门列解析名称；没有归属部门或树中不存在的主键均不展示。 */
const formatRoleOwnedDept = ({ row }: HynTableFormatterContext<RoleVO>): string => {
  return normalizeRoleDeptIds(row.deptId)
    .map(deptId => roleDeptNameMap.value.get(String(deptId)))
    .filter((deptName): deptName is string => deptName !== undefined)
    .join(', ');
};

// 角色表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const roleTableColumns = computed<HynTableColumn<RoleVO>[]>(() => [
  {
    key: 'roleName',
    label: t('app.systemRole.field.roleName'),
    prop: 'roleName',
    minWidth: 180
  },
  {
    key: 'roleKey',
    label: t('app.systemRole.field.roleKey'),
    prop: 'roleKey',
    minWidth: 220
  },
  {
    key: 'ownedDept',
    label: t('app.systemRole.field.ownedDept'),
    prop: 'deptId',
    minWidth: 180,
    formatter: formatRoleOwnedDept,
    overflowMode: 'ellipsis'
  },
  {
    key: 'roleSort',
    label: t('app.systemRole.field.displayOrder'),
    prop: 'roleSort',
    width: 100
  },
  {
    key: 'status',
    label: t('app.systemRole.field.status'),
    prop: 'status',
    width: 100,
    slot: 'status'
  },
  {
    key: 'createTime',
    label: t('app.systemRole.field.createTime'),
    prop: 'createTime',
    type: 'date',
    width: 180
  },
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
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:role:remove'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleDelete
      },
      {
        key: 'dataScope',
        label: t('app.systemRole.action.assignPermission'),
        icon: CircleCheck,
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleDataScope
      },
      {
        key: 'authUser',
        label: t('app.systemRole.action.assignUser'),
        icon: UserIcon,
        permissions: ['system:role:edit'],
        visible: row => !isProtectedAdminRole(row),
        onClick: handleAuthUser
      }
    ]
  }
]);

/** 返回角色列表稳定主键，供 HynTable 维护选择和行复用。 */
const getRoleRowKey = (row: RoleVO): HynTableKey => row.roleId;

/** 同步 HynTable 选择结果到批量按钮状态和受保护角色判断。 */
const handleRoleSelectionChange = (payload: HynTableSelectionChange<RoleVO>): void => {
  handleSelectionChange(payload);
};

/** 获取当前行或表格选中的目标角色。 */
const getTargetRoleRows = (row: Partial<RoleVO> | undefined): Array<Partial<RoleVO>> => {
  if (row) {
    return [row];
  }
  const targetRoleIds = new Set(ids.value.map(roleId => String(roleId)));
  return selectedRows.value.filter(item => targetRoleIds.has(String(item.roleId)));
};

/** 获取当前行或单选工具栏操作对应的目标角色。 */
const getTargetRoleRow = (row: Partial<RoleVO> | undefined): Partial<RoleVO> | undefined => {
  return getTargetRoleRows(row)[0];
};

/** 判断当前表格选中项是否包含受保护的超级管理员角色。 */
const hasSelectedProtectedAdminRole = computed((): boolean => {
  return includesProtectedAdminRole(selectedRows.value) || includesProtectedAdminRoleId(ids.value);
});

/**
 * 查询角色列表
 */
/**
 * 查询角色列表。
 *
 * @remarks
 * 列表查询包含日期范围和排序条件；这里只刷新 rows/total，权限弹窗状态由独立表单维护，避免列表刷新污染弹窗。
 */
const getList = (): Promise<void> => {
  return withLoading(async () => {
    const res = await listRole(applyDateRange(queryParams.value));
    roleList.value = res.data.rows;
    total.value = res.data.total;
  });
};

/** 加载角色表单共用部门树并建立名称索引；请求失败时沿用请求层的错误提示和抛错语义。 */
const loadRoleDeptNameMap = async (): Promise<void> => {
  const response = await listDeptTree();
  roleDeptNameMap.value = createDeptNameMap(response.data);
};

/**
 * 搜索按钮操作
 */
/** 提交角色筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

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
 * 删除角色。
 *
 * @remarks
 * 单行和批量删除共用该入口；超级管理员角色禁止从前端发起删除，成功后刷新当前筛选结果。
 */
const handleDelete = async (row?: Partial<RoleVO>) => {
  const roleids = row?.roleId ?? ids.value;
  const targetRoleIds = row?.roleId === undefined ? ids.value : [row.roleId];
  const targetRoleRows = getTargetRoleRows(row);
  if (includesProtectedAdminRole(targetRoleRows) || includesProtectedAdminRoleId(targetRoleIds)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.delete'));
    return;
  }
  await modal.confirm(t('app.systemRole.deleteConfirm', { ids: String(roleids) }));
  await delRole(roleids);
  getList();
  modal.msgSuccess(t('app.systemRole.deleteSuccess'));
};

/** 按当前筛选条件导出角色数据，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'system/role/export',
    {
      ...queryParams.value
    },
    `role_${new Date().getTime()}.xlsx`
  );
};
/** 角色状态修改 */
const handleStatusChange = async (row: Partial<RoleVO>) => {
  if (isProtectedAdminRole(row)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.disable'));
    return;
  }
  const action =
    row.status === '0' ? t('app.systemRole.statusAction.enable') : t('app.systemRole.statusAction.disable');
  try {
    await modal.confirm(
      t('app.systemRole.statusChangeConfirm', {
        action,
        name: String(row.roleName ?? '')
      })
    );
    await changeRoleStatus(row.roleId, row.status);
    modal.msgSuccess(t('app.systemRole.statusChangeSuccess', { action }));
  } catch {
    // Switch 已先变更界面值，取消确认或接口失败时必须回滚到原状态。
    row.status = row.status === '0' ? '1' : '0';
  }
};

/**
 * 重置批量归属部门弹窗表单，防止关闭后角色或部门选择残留到下一次操作。
 */
const resetBatchOwnedDeptForm = (): void => {
  batchOwnedDeptForm.roleIds = [];
  batchOwnedDeptForm.deptIds = [];
};

/**
 * 打开批量归属部门弹窗。
 *
 * @remarks
 * 当前表格已选角色会作为 `roleIds` 固化到弹窗表单，超级管理员角色不能通过该批量入口修改归属部门。
 */
const handleBatchSetOwnedDept = (): void => {
  if (ids.value.length === 0) {
    modal.msgWarning(t('app.systemRole.selectRoleForBatchOwnedDept'));
    return;
  }
  if (hasSelectedProtectedAdminRole.value) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.batchSetOwnedDept'));
    return;
  }
  batchOwnedDeptForm.roleIds = [...ids.value];
  batchOwnedDeptForm.deptIds = [];
  openBatchOwnedDeptDialog();
};

/**
 * 提交多个角色的归属部门设置。
 *
 * @remarks
 * 接口 `PUT /system/role/ownedDept/batch` 会把同一份 `deptIds` 写入本次已选的全部 `roleIds`。
 */
const submitBatchOwnedDept = async (): Promise<void> => {
  await withBatchOwnedDeptDialogLoading(async () => {
    await batchSetRoleOwnedDept({
      roleIds: [...batchOwnedDeptForm.roleIds],
      deptIds: [...batchOwnedDeptForm.deptIds]
    });
  });
  modal.msgSuccess(t('app.common.success'));
  closeBatchOwnedDeptDialog();
  getList();
};

/** 取消批量归属部门设置并清理本次表单状态。 */
const cancelBatchOwnedDept = (): void => {
  closeBatchOwnedDeptDialog();
  resetBatchOwnedDeptForm();
};

/** 分配用户 */
const handleAuthUser = (row: Partial<RoleVO>) => {
  if (isProtectedAdminRole(row)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.assignUser'));
    return;
  }
  router.push('/system/role-auth/user/' + row.roleId);
};

/** 重置新增的表单以及其他数据  */
const reset = () => {
  resetPermissionDialog();
  roleDialogRef.value?.resetFields();
};

/** 添加角色 */
const handleAdd = () => {
  reset();
  setTitle(t('app.systemRole.dialog.create'));
  openDialog();
};
/**
 * 打开角色基础信息编辑弹窗。
 *
 * @remarks
 * 菜单授权已经迁移到“分配权限”弹窗；这里读取并保存 `menuAppMap` 只是为了基础信息保存时不误清空已有菜单权限。
 */
const handleUpdate = async (row?: Partial<RoleVO>) => {
  const targetRoleRow = getTargetRoleRow(row);
  const roleId = targetRoleRow?.roleId || ids.value[0];
  if (targetRoleRow && isProtectedAdminRole(targetRoleRow)) {
    modal.msgWarning(t('app.systemRole.protectedAdmin.edit'));
    return;
  }
  if (String(roleId) === '1') {
    modal.msgWarning(t('app.systemRole.protectedAdmin.edit'));
    return;
  }
  reset();
  setTitle(t('app.systemRole.dialog.edit'));
  openDialog();
  await withDialogLoading(async () => {
    const [roleResponse, menuResponse] = await Promise.all([getRole(roleId), roleAppMenuTreeselect(roleId)]);
    Object.assign(form.value, roleResponse.data);
    form.value.roleSort = Number(form.value.roleSort);
    // 菜单分配已迁移到“分配权限”弹窗，这里预置已有权限，避免基础信息保存时误清空菜单权限。
    form.value.menuAppMap = buildRoleMenuAppMapFromTree(menuResponse.data);
  });
};
/** 创建角色保存请求体，避免把数据权限字段提交给角色保存接口。 */
const createRoleSubmitForm = (roleForm: RoleForm): RoleSubmitForm => {
  const { deptIds: _deptIds, ...submitForm } = roleForm;
  void _deptIds;
  return submitForm;
};
/** 保存角色基础信息；菜单授权和数据权限由分配权限弹窗的独立接口处理。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    const submitPayload = createRoleSubmitForm(form.value);
    form.value.roleId ? await updateRole(submitPayload) : await addRole(submitPayload);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  getList();
};
const cancel = () => {
  reset();
  closeDialog();
};

onMounted(() => {
  void getList();
  void loadRoleDeptNameMap();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
