<template>
  <div class="p-2 app-container system-user-page">
    <el-row :gutter="20" class="content-grid">
      <!-- 部门树 -->
      <tree-panel
        ref="treePanelRef"
        v-model:collapsed="treeCollapsed"
        :title="t('app.systemUser.deptTreeTitle')"
        :placeholder="t('app.systemUser.deptTreePlaceholder')"
        :data="deptOptions"
        :expanded-span="5"
        @node-click="handleNodeClick"
      />
      <el-col
        :lg="treeCollapsed ? 23 : 19"
        :xs="24"
        class="tree-content-col content-main"
        :class="{ 'is-tree-collapsed': treeCollapsed }"
      >
        <div class="search-wrap">
          <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
            <template #header>
              <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
                <div>
                  <span class="panel-kicker">{{ t('app.systemUser.searchKicker') }}</span>
                  <h3>{{ t('app.systemUser.filterTitle') }}</h3>
                </div>
              </div>
            </template>
            <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
              <el-form-item :label="t('app.systemUser.field.userName')" prop="userName">
                <el-input
                  v-model="queryParams.userName"
                  :placeholder="t('app.systemUser.placeholder.userName')"
                  clearable
                  @keyup.enter="handleQuery"
                />
              </el-form-item>
              <el-form-item :label="t('app.systemUser.field.nickName')" prop="nickName">
                <el-input
                  v-model="queryParams.nickName"
                  :placeholder="t('app.systemUser.placeholder.nickName')"
                  clearable
                  @keyup.enter="handleQuery"
                />
              </el-form-item>
              <el-form-item :label="t('app.systemUser.field.phonenumber')" prop="phonenumber">
                <el-input
                  v-model="queryParams.phonenumber"
                  :placeholder="t('app.systemUser.placeholder.phonenumber')"
                  clearable
                  @keyup.enter="handleQuery"
                />
              </el-form-item>

              <el-form-item :label="t('app.systemUser.field.status')" prop="status">
                <el-select v-model="queryParams.status" :placeholder="t('app.systemUser.placeholder.status')" clearable>
                  <el-option
                    v-for="dict in sys_normal_disable"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item :label="t('app.systemUser.field.createTime')" style="width: 308px">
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
                <span class="panel-kicker">{{ t('app.systemUser.listKicker') }}</span>
                <h3>{{ t('app.systemUser.listTitle') }}</h3>
                <p>{{ t('app.systemUser.listSummary', { total }) }}</p>
              </div>
              <div class="toolbar-actions">
                <el-button v-has-permi="['system:user:add']" type="primary" plain icon="Plus" @click="handleAdd()">
                  {{ t('app.common.add') }}
                </el-button>
                <el-button
                  v-has-permi="['system:user:edit']"
                  type="success"
                  plain
                  :disabled="single || selectedProtectedAdminUser"
                  icon="Edit"
                  @click="handleUpdate()"
                >
                  {{ t('app.common.edit') }}
                </el-button>
                <el-button
                  v-has-permi="['system:user:remove']"
                  type="danger"
                  plain
                  :disabled="multiple || selectedProtectedAdminUser"
                  icon="Delete"
                  @click="handleDelete()"
                >
                  {{ t('app.common.delete') }}
                </el-button>
                <el-dropdown class="mt-[1px]">
                  <el-button plain type="info">
                    {{ t('app.common.more') }}
                    <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item icon="Download" @click="importTemplate">
                        {{ t('app.systemUser.downloadTemplate') }}
                      </el-dropdown-item>
                      <!-- 注意 由于el-dropdown-item标签是延迟加载的 所以v-has-permi自定义标签不生效 需要使用v-if调用方法执行 -->
                      <el-dropdown-item v-if="checkPermi(['system:user:import'])" icon="Top" @click="handleImport">
                        {{ t('app.systemUser.importData') }}
                      </el-dropdown-item>
                      <el-dropdown-item v-if="checkPermi(['system:user:export'])" icon="Download" @click="handleExport">
                        {{ t('app.systemUser.exportData') }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <right-toolbar
                  v-model:show-search="showSearch"
                  :columns="columns"
                  :search="false"
                  storage-key="sys_user_column_visible"
                  @query-table="getList"
                ></right-toolbar>
              </div>
            </div>
          </template>

          <hyn-table
            v-model:selected-row-keys="selectedRowKeys"
            :rows="userList"
            :columns="userTableColumns"
            :row-key="getUserRowKey"
            :loading="loading"
            selection
            :empty-text="t('app.systemUser.emptyText')"
            @selection-change="handleUserSelectionChange"
          >
            <template #userName="{ row }">
              <el-link type="primary" underline="never" @click="handleViewDetail(row)">
                {{ row.userName }}
              </el-link>
            </template>
            <template #status="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'danger'">
                {{
                  row.status === '0'
                    ? t('app.systemUser.employmentStatus.employed')
                    : t('app.systemUser.employmentStatus.departed')
                }}
              </el-tag>
            </template>
            <template #userType="{ row }">
              <el-tag :type="row.userType === SYSTEM_USER_TYPE ? 'primary' : 'warning'">
                {{ getUserTypeLabel(row.userType) }}
              </el-tag>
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
      </el-col>
    </el-row>

    <!-- 添加或修改用户配置对话框 -->
    <hyn-dialog
      ref="userDialogRef"
      v-model="dialog.visible"
      :title="userDialogTitle"
      width="600px"
      :model="form"
      :fields="userFormFields"
      :rules="rules"
      label-width="80px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="closeDialog"
    />

    <!-- 用户导入对话框 -->
    <hyn-dialog
      v-model="upload.open"
      :title="t('app.systemUser.importTitle')"
      width="400px"
      :confirm-loading="upload.isUploading"
      @confirm="submitFileForm"
      @cancel="upload.open = false"
    >
      <el-upload
        ref="uploadRef"
        :limit="1"
        accept=".xlsx, .xls"
        :headers="upload.headers"
        :action="upload.url + '?updateSupport=' + upload.updateSupport"
        :disabled="upload.isUploading"
        :on-progress="handleFileUploadProgress"
        :on-success="handleFileSuccess"
        :auto-upload="false"
        drag
      >
        <el-icon class="el-icon--upload">
          <UploadFilled />
        </el-icon>
        <div class="el-upload__text">
          {{ t('app.systemUser.importDropText') }}
          <em>{{ t('app.systemUser.importClickUpload') }}</em>
        </div>
        <template #tip>
          <div class="text-center el-upload__tip">
            <div class="el-upload__tip">
              <el-checkbox v-model="upload.updateSupport" />
              {{ t('app.systemUser.importUpdateExisting') }}
            </div>
            <span>{{ t('app.systemUser.importFileTip') }}</span>
            <el-link
              type="primary"
              underline="never"
              style="font-size: 12px; vertical-align: baseline"
              @click="importTemplate"
            >
              {{ t('app.systemUser.downloadTemplate') }}
            </el-link>
          </div>
        </template>
      </el-upload>
    </hyn-dialog>

    <!-- 用户详情抽屉 -->
    <user-view-drawer ref="userViewRef" />
  </div>
</template>

<script setup name="User" lang="ts">
import { ArrowDown, CircleCheck, Delete, Edit, Key as KeyIcon, UploadFilled } from '@element-plus/icons-vue';
import { to } from 'await-to-js';
import { useRoute, useRouter } from 'vue-router';
import type { DeptTreeVO } from '@/api/system/dept/types';
import type { UserForm, UserQuery, UserVO } from '@/api/system/user/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableFormatterContext,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { getConfigKey } from '@/api/system/config';
import api from '@/api/system/user';
import { postEntityAdapter, roleEntityAdapter } from '@/components/Hyn/adapters/system';
import TreePanel from '@/components/TreePanel/index.vue';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import { useTreeCollapsed } from '@/hooks/tree/useTreeCollapsed';
import modal from '@/plugins/modal';
import { useUserStore } from '@/store/modules/user';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { checkPermi } from '@/utils/permission';
import { download as requestDownload } from '@/utils/request';
import {
  canEditUserProfile,
  canEditUserRelations,
  createInitialUserForm,
  createInitialUserQuery,
  DOMAIN_USER_TYPE,
  filterDisabledDept,
  includesProtectedAdminUser,
  isCreateUserForm,
  isProtectedAdminUser,
  pickUserFormFields,
  resolveConfigValue,
  resolveUserInfoPayload,
  SYSTEM_USER_TYPE
} from './userModel';
import { useUserImportDialog } from './useUserImportDialog';
import { useUserRouteState } from './useUserRouteState';
import UserViewDrawer from './view.vue';

const router = useRouter();
const route = useRoute();
const { sys_normal_disable, sys_user_sex } = toRefs(useDict('sys_normal_disable', 'sys_user_sex'));
const { t } = useAppI18n();
// 用户列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const userList = ref<UserVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
const { treeCollapsed } = useTreeCollapsed();
// 部门选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const deptOptions = ref<DeptTreeVO[]>([]);
// 可选部门只保留启用节点，用户新增和编辑不能绑定到停用部门。
const enabledDeptOptions = ref<DeptTreeVO[]>([]);
const initPassword = ref<string>('');
const currentUserStore = useUserStore();
// 列显隐信息
const columns = ref<FieldOption[]>([
  { key: 0, label: '', visible: false, children: [] },
  { key: 1, label: '', visible: true, children: [] },
  { key: 2, label: '', visible: true, children: [] },
  { key: 3, label: '', visible: true, children: [] },
  { key: 4, label: '', visible: true, children: [] },
  { key: 5, label: '', visible: true, children: [] },
  { key: 6, label: '', visible: true, children: [] },
  { key: 7, label: '', visible: true, children: [] }
]);
/** 列显隐面板的标题 i18n key，与 `columns` 索引一一对应，语言切换时由 watcher 回填真实文案。 */
const columnLabelKeys = [
  'app.systemUser.field.userId',
  'app.systemUser.field.userName',
  'app.systemUser.field.nickName',
  'app.systemUser.field.deptName',
  'app.systemUser.field.phonenumber',
  'app.systemUser.field.employmentStatus',
  'app.systemUser.field.createTime',
  'app.systemUser.field.userType'
] as const;

watchEffect(() => {
  columns.value.forEach((column, index) => {
    column.label = t(columnLabelKeys[index]);
  });
});

const treePanelRef = ref<InstanceType<typeof TreePanel>>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const userDialogRef = ref<HynDialogExpose>();
const uploadRef = ref<ElUploadInstance>();
const userViewRef = ref<InstanceType<typeof UserViewDrawer>>();

/**
 * 解析当前编辑目标。
 *
 * @remarks
 * 表格行按钮直接传 row，工具栏编辑依赖单选状态；这里统一取源，减少后续编辑逻辑对 HynTable 选择结构的了解。
 */
const findSelectedUserRow = (row?: Partial<UserVO>): Partial<UserVO> | undefined => {
  if (row?.userId !== undefined && row.userId !== null) {
    return row;
  }
  const selectedUserId = ids.value[0];
  return userList.value?.find(user => String(user.userId) === String(selectedUserId));
};

const initData: PageData<UserForm, UserQuery> = {
  form: createInitialUserForm(),
  queryParams: createInitialUserQuery(),
  rules: {}
};
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<UserForm, UserQuery>>(initData);

const { queryParams, form } = toRefs<PageData<UserForm, UserQuery>>(data);
const { buildAuthRoleReturnQuery, restoreRouteQueryState } = useUserRouteState({
  route,
  queryParams,
  dateRange,
  setDeptTreeCurrentKey: key => {
    treePanelRef.value?.setCurrentKey(key);
  }
});
// 用户表单校验保护账号、部门和角色等核心身份字段，避免提交不完整账号。
const rules = computed<ElFormRules>(() => ({
  userName: [
    { required: true, message: t('app.systemUser.rule.userNameRequired'), trigger: 'blur' },
    {
      min: 2,
      max: 20,
      message: t('app.systemUser.rule.userNameLength'),
      trigger: 'blur'
    }
  ],
  nickName: [{ required: true, message: t('app.systemUser.rule.nickNameRequired'), trigger: 'blur' }],
  password: [
    { required: true, message: t('app.systemUser.rule.passwordRequired'), trigger: 'blur' },
    {
      min: 5,
      max: 20,
      message: t('app.systemUser.rule.passwordLength'),
      trigger: 'blur'
    },
    {
      pattern: /^[^<>"'|\\]+$/,
      message: t('app.systemUser.rule.illegalCharacters'),
      trigger: 'blur'
    }
  ],
  email: [
    {
      type: 'email',
      message: t('app.systemUser.rule.emailInvalid'),
      trigger: ['blur', 'change']
    }
  ],
  phonenumber: [
    {
      pattern: /^1[3456789][0-9]\d{8}$/,
      message: t('app.systemUser.rule.phoneInvalid'),
      trigger: 'blur'
    }
  ],
  roleIds: [{ required: true, message: t('app.systemUser.rule.roleRequired'), trigger: 'blur' }]
}));
const { ids, single, multiple, handleSelectionChange } = useTableSelection<UserVO>(item => item.userId);
/** HynTable 的受控选中键，批量删除、编辑和超级管理员保护都依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const {
  dialog,
  dialogLoading,
  openDialog: openUserDialog,
  closeDialog: closeUserDialog,
  withDialogLoading
} = useDialogState();
const userDialogTitleKey = ref<'app.systemUser.dialog.create' | 'app.systemUser.dialog.edit'>(
  'app.systemUser.dialog.create'
);
const userDialogTitle = computed(() => t(userDialogTitleKey.value));
const selectedProtectedAdminUser = computed(() => includesProtectedAdminUser(ids.value));
/** 用户类型选项同时服务于编辑表单和列表展示，值必须与后端用户类型契约保持一致。 */
const userTypeOptions = computed(() => [
  { label: t('app.systemUser.userType.system'), value: SYSTEM_USER_TYPE },
  { label: t('app.systemUser.userType.domain'), value: DOMAIN_USER_TYPE }
]);

/** 判断编辑弹窗中的资料字段是否应禁用；域账号只允许切换用户类型，不直接维护资料。 */
const isUserProfileFieldDisabled = (model: UserForm): boolean => !canEditUserProfile(model);

/** 从后端返回的部门对象中读取部门名称，用户列表不再依赖顶层 deptName 字段。 */
const formatUserDeptName = ({ row }: HynTableFormatterContext<UserVO>): string => {
  return row.dept?.deptName ?? '';
};

/** 将后端用户类型值转换为标签可读文案。 */
const getUserTypeLabel = (userType: UserVO['userType']): string => {
  return userTypeOptions.value.find(option => option.value === userType)?.label ?? '';
};

// 用户表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const userFormFields = computed<HynDialogField<UserForm>[]>(() => {
  const fields: HynDialogField<UserForm>[] = [
    {
      key: 'userType',
      label: t('app.systemUser.field.userType'),
      prop: 'userType',
      type: 'select',
      options: userTypeOptions.value,
      placeholder: t('app.systemUser.placeholder.userType'),
      clearable: false,
      visible: model => !isCreateUserForm(model)
    },
    {
      key: 'nickName',
      label: t('app.systemUser.field.nickName'),
      prop: 'nickName',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.nickName'),
      maxlength: 30,
      disabled: isUserProfileFieldDisabled
    },
    {
      key: 'deptId',
      label: t('app.systemUser.field.dept'),
      prop: 'deptId',
      type: 'treeSelect',
      data: enabledDeptOptions.value,
      props: { value: 'id', label: 'label', children: 'children' },
      valueKey: 'id',
      placeholder: t('app.systemUser.placeholder.dept'),
      disabled: isUserProfileFieldDisabled,
      visible: model => canEditUserRelations(model, currentUserStore.userId)
    },
    {
      key: 'phonenumber',
      label: t('app.systemUser.field.phonenumber'),
      prop: 'phonenumber',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.phonenumber'),
      maxlength: 11,
      disabled: isUserProfileFieldDisabled
    },
    {
      key: 'email',
      label: t('app.systemUser.field.email'),
      prop: 'email',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.email'),
      maxlength: 50,
      disabled: isUserProfileFieldDisabled
    },
    {
      key: 'userName',
      label: t('app.systemUser.field.userName'),
      prop: 'userName',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.userName'),
      maxlength: 30,
      visible: model => isCreateUserForm(model)
    },
    {
      key: 'password',
      label: t('app.systemUser.field.password'),
      prop: 'password',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.password'),
      maxlength: 20,
      showPassword: true,
      visible: model => isCreateUserForm(model)
    },
    {
      key: 'sex',
      label: t('app.systemUser.field.sex'),
      prop: 'sex',
      type: 'select',
      options: sys_user_sex.value,
      placeholder: t('app.systemUser.placeholder.sex'),
      disabled: isUserProfileFieldDisabled
    },
    {
      key: 'status',
      label: t('app.systemUser.field.status'),
      prop: 'status',
      type: 'radio',
      options: sys_normal_disable.value,
      disabled: isUserProfileFieldDisabled
    },
    {
      key: 'postIds',
      label: t('app.systemUser.field.post'),
      prop: 'postIds',
      type: 'remoteSelect',
      adapter: postEntityAdapter,
      searchParam: 'postName',
      pageSize: 50,
      multiple: true,
      placeholder: t('app.systemUser.placeholder.post'),
      disabled: isUserProfileFieldDisabled,
      visible: model => canEditUserRelations(model, currentUserStore.userId)
    },
    {
      key: 'roleIds',
      label: t('app.systemUser.field.role'),
      prop: 'roleIds',
      type: 'remoteSelect',
      adapter: roleEntityAdapter,
      searchParam: 'roleName',
      pageSize: 50,
      multiple: true,
      placeholder: t('app.systemUser.placeholder.role'),
      disabled: isUserProfileFieldDisabled,
      visible: model => canEditUserRelations(model, currentUserStore.userId)
    },
    {
      key: 'remark',
      label: t('app.systemUser.field.remark'),
      prop: 'remark',
      type: 'textarea',
      placeholder: t('app.systemUser.placeholder.remark'),
      disabled: isUserProfileFieldDisabled
    }
  ];
  return fields;
});
// 用户表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const userTableColumns = computed<HynTableColumn<UserVO>[]>(() => {
  const result: HynTableColumn<UserVO>[] = [];
  if (columns.value[0].visible) {
    result.push({ key: 'userId', label: t('app.systemUser.field.userId'), prop: 'userId', width: 100 });
  }
  if (columns.value[1].visible) {
    result.push({
      key: 'userName',
      label: t('app.systemUser.field.userName'),
      prop: 'userName',
      minWidth: 140,
      slot: 'userName',
      overflowMode: 'ellipsis'
    });
  }
  if (columns.value[2].visible) {
    result.push({ key: 'nickName', label: t('app.systemUser.field.nickName'), prop: 'nickName', minWidth: 140 });
  }
  if (columns.value[3].visible) {
    result.push({
      key: 'deptName',
      label: t('app.systemUser.field.deptName'),
      prop: 'dept',
      minWidth: 140,
      formatter: formatUserDeptName,
      overflowMode: 'ellipsis'
    });
  }
  if (columns.value[4].visible) {
    result.push({ key: 'phonenumber', label: t('app.systemUser.field.phonenumber'), prop: 'phonenumber', width: 120 });
  }
  if (columns.value[5].visible) {
    result.push({
      key: 'status',
      label: t('app.systemUser.field.employmentStatus'),
      prop: 'status',
      width: 100,
      slot: 'status'
    });
  }
  if (columns.value[6].visible) {
    result.push({
      key: 'createTime',
      label: t('app.systemUser.field.createTime'),
      prop: 'createTime',
      type: 'date',
      width: 180
    });
  }
  if (columns.value[7].visible) {
    result.push({
      key: 'userType',
      label: t('app.systemUser.field.userType'),
      prop: 'userType',
      width: 110,
      slot: 'userType'
    });
  }
  result.push({
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:user:edit'],
        visible: row => !isProtectedAdminUser(row),
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:user:remove'],
        visible: row => row.userType === SYSTEM_USER_TYPE && !isProtectedAdminUser(row),
        onClick: handleDelete
      },
      {
        key: 'resetPwd',
        label: t('app.systemUser.action.resetPassword'),
        icon: KeyIcon,
        permissions: ['system:user:resetPwd'],
        visible: row => row.userType === SYSTEM_USER_TYPE && !isProtectedAdminUser(row),
        onClick: handleResetPwd
      },
      {
        key: 'authRole',
        label: t('app.systemUser.action.assignRole'),
        icon: CircleCheck,
        permissions: ['system:user:edit'],
        visible: row => !isProtectedAdminUser(row),
        onClick: handleAuthRole
      }
    ]
  });
  return result;
});

/** 返回用户列表稳定主键，供 HynTable 维护选择和行复用。 */
const getUserRowKey = (row: UserVO): HynTableKey => row.userId;

/** 同步 HynTable 选择结果到批量按钮状态。 */
const handleUserSelectionChange = (payload: HynTableSelectionChange<UserVO>): void => {
  handleSelectionChange(payload);
};

/**
 * 查询用户列表。
 *
 * @remarks
 * 列表条件包含日期范围和部门树选择；这里只更新 rows/total，选中状态由 HynTable 的 row-key 和受控 keys 维护。
 */
const getList = async () => {
  await withLoading(async () => {
    const res = await api.listUser(applyDateRange(queryParams.value));
    userList.value = res.data.rows;
    total.value = res.data.total;
  });
};

const { upload, handleImport, importTemplate, handleFileUploadProgress, handleFileSuccess, submitFileForm } =
  useUserImportDialog({
    uploadRef,
    refreshUserList: () => getList(),
    t
  });

/** 查询部门下拉树结构 */
const getDeptTree = async () => {
  const res = await api.deptTreeSelect();
  deptOptions.value = res.data;
  enabledDeptOptions.value = filterDisabledDept(res.data);
};

/** 节点单击事件 */
const handleNodeClick = (data: Record<string, unknown>) => {
  queryParams.value.deptId = typeof data.id === 'string' || typeof data.id === 'number' ? data.id : undefined;
  handleQuery();
};

/** 提交用户筛选条件，并回到第一页避免旧页码越过新结果集。 */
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
    queryParams.value.deptId = undefined;
    treePanelRef.value?.setCurrentKey(undefined);
  },
  afterReset: () => {
    handleQuery();
  }
});

/**
 * 删除用户。
 *
 * @remarks
 * 单行和批量删除共用该入口；超级管理员由前端先拦截，后端保护仍是最终约束，删除成功后刷新当前筛选结果。
 */
const handleDelete = async (row?: Partial<UserVO>) => {
  const userIds = row?.userId ?? ids.value;
  if (includesProtectedAdminUser(userIds)) {
    modal.msgWarning(t('app.systemUser.protectedDeleteWarning'));
    return;
  }
  const [err] = await to(modal.confirm(t('app.systemUser.deleteConfirm', { ids: userIds })) as any);
  if (!err) {
    await api.delUser(userIds);
    await getList();
    modal.msgSuccess(t('app.generator.deleteSuccess'));
  }
};

/** 跳转角色分配 */
const handleAuthRole = (row: Partial<UserVO>) => {
  const userId = row.userId;
  if (isProtectedAdminUser(row)) {
    modal.msgWarning(t('app.systemUser.protectedAssignRoleWarning'));
    return;
  }
  if (userId === undefined || userId === null) {
    modal.msgWarning(t('app.systemUser.selectAssignRoleUser'));
    return;
  }
  router.push({
    path: '/system/user-auth/role/' + userId,
    query: buildAuthRoleReturnQuery()
  });
};

/** 重置用户密码；超级管理员受保护，成功后只展示新密码，不写入当前编辑表单。 */
const handleResetPwd = async (row: Partial<UserVO>) => {
  if (isProtectedAdminUser(row)) {
    modal.msgWarning(t('app.systemUser.protectedResetPasswordWarning'));
    return;
  }
  if (row.userType !== SYSTEM_USER_TYPE) {
    modal.msgWarning(t('app.systemUser.domainResetPasswordWarning'));
    return;
  }
  const [err, res] = await to(
    ElMessageBox.prompt(
      t('app.systemUser.resetPasswordPrompt', { name: row.userName ?? '' }),
      t('app.systemUser.resetPasswordTitle'),
      {
        confirmButtonText: t('app.common.confirm'),
        cancelButtonText: t('app.common.cancel'),
        closeOnClickModal: false,
        inputPattern: /^.{5,20}$/,
        inputErrorMessage: t('app.systemUser.rule.passwordLength'),
        inputValidator: value => {
          if (/<|>|"|'|\||\\/.test(value)) {
            return t('app.systemUser.rule.illegalCharacters');
          }
        }
      }
    )
  );
  if (!err && res) {
    await api.resetUserPwd(row.userId, res.value);
    modal.msgSuccess(t('app.systemUser.resetPasswordSuccess', { password: res.value }));
  }
};

/** 打开用户详情抽屉，详情内容由抽屉组件按用户主键重新读取。 */
const handleViewDetail = (row: Partial<UserVO>) => {
  userViewRef.value?.openDrawer(row.userId);
};

/** 按当前筛选条件导出用户数据，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'system/user/export',
    {
      ...queryParams.value
    },
    `user_${new Date().getTime()}.xlsx`
  );
};

/** 重置操作表单 */
const reset = () => {
  form.value = createInitialUserForm();
  userDialogRef.value?.resetFields();
};
const cancel = () => {
  closeUserDialog();
  reset();
};

/**
 * 打开新增用户弹窗。
 *
 * @remarks
 * 初始密码来自系统参数，必须在重置表单后写入，避免上一次编辑的空密码覆盖新增默认值。
 */
const handleAdd = () => {
  reset();
  userDialogTitleKey.value = 'app.systemUser.dialog.create';
  openUserDialog();
  form.value.password = initPassword.value.toString();
};

/**
 * 打开编辑用户弹窗并回填岗位、角色关系。
 *
 * @remarks
 * 先用列表行填充基础字段减少空白等待，再用详情接口覆盖完整关系数据；受保护管理员不能从该入口编辑。
 */
const handleUpdate = async (row?: Partial<UserVO>) => {
  const selectedRow = findSelectedUserRow(row);
  const userId = selectedRow?.userId ?? ids.value[0];
  if (includesProtectedAdminUser(userId)) {
    modal.msgWarning(t('app.systemUser.protectedEditWarning'));
    return;
  }
  if (userId === undefined || userId === null) {
    modal.msgWarning(t('app.systemUser.selectEditUser'));
    return;
  }
  reset();
  Object.assign(form.value, pickUserFormFields(selectedRow));
  userDialogTitleKey.value = 'app.systemUser.dialog.edit';
  openUserDialog();
  await withDialogLoading(async () => {
    const response = await api.getUser(userId);
    const data = resolveUserInfoPayload(response.data);
    Object.assign(form.value, pickUserFormFields(data.user));
    form.value.postIds = data.postIds ?? selectedRow?.postIds ?? [];
    form.value.roleIds = data.roleIds ?? selectedRow?.roleIds ?? [];
    form.value.password = '';
  });
};

/** 保存用户表单；编辑本人时不提交角色、部门和岗位关系，避免前端误改当前账号授权。 */
const submitForm = async () => {
  if (form.value.userId) {
    // 自己编辑自己的情况下 不允许编辑角色部门岗位
    if (String(form.value.userId) === String(currentUserStore.userId)) {
      form.value.roleIds = null;
      form.value.deptId = null;
      form.value.postIds = null;
    }
    await withDialogLoading(async () => {
      await api.updateUser(form.value);
    });
  } else {
    await withDialogLoading(async () => {
      await api.addUser(form.value);
    });
  }
  modal.msgSuccess(t('app.common.success'));
  closeUserDialog();
  await getList();
};

/**
 * 关闭用户弹窗
 */
const closeDialog = () => {
  reset();
};
onMounted(() => {
  restoreRouteQueryState();
  getDeptTree(); // 初始化部门数据
  getList(); // 初始化列表数据
  getConfigKey('sys.user.initPassword').then(response => {
    initPassword.value = resolveConfigValue(response);
  });
});

onActivated(() => {
  if (restoreRouteQueryState()) {
    getList();
  }
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.tree-table-crud-page;

.system-user-page {
  .content-grid {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  .content-main {
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .content-main > .search-wrap {
    flex: 0 0 auto;
  }

  .content-main > .table-panel {
    flex: 1 1 auto;
    min-height: 0;
  }
}

:global(.import-result-box .el-message-box__message) {
  max-height: 70vh;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 20px 0;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
