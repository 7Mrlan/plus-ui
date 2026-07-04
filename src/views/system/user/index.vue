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
              <el-switch
                v-model="row.status"
                active-value="0"
                inactive-value="1"
                :disabled="isProtectedAdminUser(row)"
                @change="handleStatusChange(row)"
              ></el-switch>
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
import type { LocationQueryRaw, LocationQueryValue } from 'vue-router';
import { ArrowDown, CircleCheck, Delete, Edit, Key as KeyIcon, UploadFilled } from '@element-plus/icons-vue';
import { to } from 'await-to-js';
import { useRoute, useRouter } from 'vue-router';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableFormatterContext,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { getConfigKey } from '@/api/system/config';
import { DeptTreeVO } from '@/api/system/dept/types';
import { PostVO } from '@/api/system/post/types';
import { RoleVO } from '@/api/system/role/types';
import api from '@/api/system/user';
import { UserDetailPayload, UserForm, UserQuery, UserVO } from '@/api/system/user/types';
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
import { globalHeaders } from '@/utils/request';
import { download as requestDownload } from '@/utils/request';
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
/** 从分配角色页返回用户列表时允许回填到筛选栏的 query 字段白名单。 */
const userListRouteQueryKeys = ['userName', 'nickName', 'phonenumber', 'status', 'deptId', 'roleId'] as const;
/** 从分配角色页返回时允许恢复的分页字段，避免把非列表状态写回查询表单。 */
const userListPageRouteQueryKeys = ['pageNum', 'pageSize'] as const;
type UserListRouteQueryKey = (typeof userListRouteQueryKeys)[number];
type UserListPageRouteQueryKey = (typeof userListPageRouteQueryKeys)[number];
/*** 用户导入参数 */
const upload = reactive<ImportOption>({
  // 是否显示弹出层（用户导入）
  open: false,
  // 弹出层标题（用户导入）
  title: '',
  // 是否禁用上传
  isUploading: false,
  // 是否更新已经存在的用户数据
  updateSupport: 0,
  // 设置上传的请求头部
  headers: globalHeaders(),
  // 上传的地址
  url: import.meta.env.VITE_APP_BASE_API + '/system/user/importData'
});
// 列显隐信息
const columns = ref<FieldOption[]>([
  { key: 0, label: '', visible: false, children: [] },
  { key: 1, label: '', visible: true, children: [] },
  { key: 2, label: '', visible: true, children: [] },
  { key: 3, label: '', visible: true, children: [] },
  { key: 4, label: '', visible: true, children: [] },
  { key: 5, label: '', visible: true, children: [] },
  { key: 6, label: '', visible: true, children: [] }
]);
/** 列显隐面板的标题 i18n key，与 `columns` 索引一一对应，语言切换时由 watcher 回填真实文案。 */
const columnLabelKeys = [
  'app.systemUser.field.userId',
  'app.systemUser.field.userName',
  'app.systemUser.field.nickName',
  'app.systemUser.field.deptName',
  'app.systemUser.field.phonenumber',
  'app.systemUser.field.status',
  'app.systemUser.field.createTime'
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
 * 用户新增/编辑接口返回的候选资料。
 *
 * @remarks
 * 后端可能把岗位、角色和已选编号放在独立字段，也可能随 `user` 一起返回；页面统一解析后再写入表单，避免编辑时清空已有关系。
 */
interface ResolvedUserInfo {
  user?: UserVO;
  posts: PostVO[];
  postIds: Array<string | number>;
  roles: RoleVO[];
  roleIds: Array<string | number>;
}

/**
 * 规范化用户详情接口响应。
 *
 * @remarks
 * `postIds` / `roleIds` 优先使用后端顶层字段；缺失时才读取用户对象上的同名字段，保持当前确认过的两种响应来源都能回填表单。
 */
const resolveUserInfoPayload = (data: UserDetailPayload): ResolvedUserInfo => {
  const user = data.user;
  return {
    user,
    // 详情弹窗需要候选岗位和角色列表，缺失时保持空数组，避免表单组件收到 undefined。
    posts: data.posts ?? [],
    postIds: data.postIds ?? user?.postIds ?? [],
    roles: data.roles ?? [],
    roleIds: data.roleIds ?? user?.roleIds ?? []
  };
};

/**
 * 从列表行或详情用户对象中提取可写入表单的字段。
 *
 * @remarks
 * 只复制用户编辑表单支持的字段，避免把列表行上的部门对象、时间字段或后端只读字段带入提交 payload。
 */
const pickUserFormFields = (user?: Partial<UserVO | UserForm>): Partial<UserForm> => {
  if (!user) {
    return {};
  }
  return {
    // 只保留 UserForm 声明的字段，避免 Object.assign 把列表行里的只读嵌套对象写进提交模型。
    userId: user.userId,
    deptId: user.deptId,
    userName: user.userName ?? '',
    nickName: user.nickName,
    phonenumber: user.phonenumber,
    email: user.email,
    sex: user.sex,
    status: user.status ?? '0',
    remark: user.remark,
    postIds: 'postIds' in user && user.postIds ? user.postIds : [],
    roleIds: 'roleIds' in user && user.roleIds ? user.roleIds : []
  };
};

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

/** 判断当前用户行是否为后端保护的管理员账号。 */
const isProtectedAdminUser = (row: Partial<UserVO>): boolean => {
  return String(row.userId) === '1';
};

/** 判断批量操作目标里是否包含后端保护的超级管理员账号。 */
const includesProtectedAdminUser = (userIds: string | number | Array<string | number> | undefined): boolean => {
  const targetUserIds = Array.isArray(userIds) ? userIds : [userIds];
  return targetUserIds.some(userId => String(userId) === '1');
};

/** 判断用户表单是否处于新增模式。 */
function isCreateUserForm(model: UserForm): boolean {
  return model.userId === undefined || model.userId === null;
}

/** 判断当前用户表单是否允许编辑部门、岗位和角色关系。 */
function canEditUserRelations(model: UserForm): boolean {
  return (
    model.userId === undefined || model.userId === null || String(model.userId) !== String(currentUserStore.userId)
  );
}

/**
 * 读取系统参数接口返回的配置值。
 *
 * @remarks
 * `getConfigKey` 当前只把密码初始值放在 `data` 字段，单独封装是为了让调用处不依赖完整响应对象。
 */
const resolveConfigValue = (response: { data: string }): string => {
  return response.data;
};

const initFormData: UserForm = {
  userId: undefined,
  deptId: undefined,
  userName: '',
  nickName: undefined,
  password: '',
  phonenumber: undefined,
  email: undefined,
  sex: undefined,
  status: '0',
  remark: '',
  postIds: [],
  roleIds: []
};

const initData: PageData<UserForm, UserQuery> = {
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    userName: '',
    nickName: '',
    phonenumber: '',
    status: '',
    deptId: '',
    roleId: ''
  },
  rules: {}
};
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<UserForm, UserQuery>>(initData);

const { queryParams, form } = toRefs<PageData<UserForm, UserQuery>>(data);
const lastAppliedRouteQuerySignature = ref('');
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

/** 读取单值路由参数，数组参数只使用第一个有效值。 */
function readRouteQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined): string | undefined {
  const firstValue = Array.isArray(value) ? value[0] : value;
  if (firstValue === undefined || firstValue === null || firstValue === '') {
    return undefined;
  }
  return firstValue;
}

/** 读取正整数分页参数，非法值保持页面默认值。 */
function readPositiveRouteQueryNumber(
  value: LocationQueryValue | LocationQueryValue[] | undefined
): number | undefined {
  const rawValue = readRouteQueryValue(value);
  if (rawValue === undefined) {
    return undefined;
  }
  const parsedValue = Number(rawValue);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : undefined;
}

/** 将非空查询值写入路由参数对象。 */
function appendRouteQueryValue(
  query: LocationQueryRaw,
  key: string,
  value: string | number | undefined | null
): LocationQueryRaw {
  if (value === undefined || value === null || String(value) === '') {
    return query;
  }
  // 只把非空值写入返回 query，避免空筛选覆盖用户列表默认条件。
  return {
    ...query,
    [key]: String(value)
  };
}

/** 读取日期范围，供返回分配角色后恢复用户列表查询条件。 */
function resolveDateRangeRouteValues(): [string | undefined, string | undefined] {
  const value = dateRange.value;
  if (!Array.isArray(value)) {
    return [undefined, undefined];
  }
  return [value[0] ? String(value[0]) : undefined, value[1] ? String(value[1]) : undefined];
}

/** 构造跳转到分配角色页时需要随路由携带的用户列表查询态。 */
function buildAuthRoleReturnQuery(): LocationQueryRaw {
  const filterQuery = userListRouteQueryKeys.reduce<LocationQueryRaw>((query, key: UserListRouteQueryKey) => {
    return appendRouteQueryValue(query, key, queryParams.value[key]);
  }, {});
  const pageQuery = userListPageRouteQueryKeys.reduce<LocationQueryRaw>((query, key: UserListPageRouteQueryKey) => {
    return appendRouteQueryValue(query, key, queryParams.value[key]);
  }, filterQuery);
  const [beginTime, endTime] = resolveDateRangeRouteValues();
  return appendRouteQueryValue(appendRouteQueryValue(pageQuery, 'beginTime', beginTime), 'endTime', endTime);
}

/** 生成稳定签名，避免 keep-alive 激活时重复按同一份 query 刷新列表。 */
function buildRouteQuerySignature(): string {
  const params = new URLSearchParams();
  // 签名只覆盖本页允许恢复的字段，其他路由参数变化不触发列表重复刷新。
  [...userListRouteQueryKeys, ...userListPageRouteQueryKeys, 'beginTime', 'endTime'].forEach(key => {
    const value = readRouteQueryValue(route.query[key]);
    if (value !== undefined) {
      params.set(key, value);
    }
  });
  return params.toString();
}

/** 从分配角色页返回时，按路由 query 恢复用户列表查询态。 */
function restoreRouteQueryState(): boolean {
  const signature = buildRouteQuerySignature();
  if (!signature || signature === lastAppliedRouteQuerySignature.value) {
    return false;
  }
  // 先恢复筛选字段，再同步分页和部门树，确保随后的列表请求只跑一次且条件完整。
  userListRouteQueryKeys.forEach((key: UserListRouteQueryKey) => {
    const value = readRouteQueryValue(route.query[key]);
    queryParams.value[key] = value ?? '';
  });
  queryParams.value.pageNum = readPositiveRouteQueryNumber(route.query.pageNum) ?? 1;
  queryParams.value.pageSize = readPositiveRouteQueryNumber(route.query.pageSize) ?? 10;
  treePanelRef.value?.setCurrentKey(queryParams.value.deptId || undefined);
  const beginTime = readRouteQueryValue(route.query.beginTime);
  const endTime = readRouteQueryValue(route.query.endTime);
  dateRange.value = [beginTime ?? '', endTime ?? ''];
  // 记录已消费的签名，KeepAlive 激活或路由 watcher 重入时不会重复请求。
  lastAppliedRouteQuerySignature.value = signature;
  return true;
}

/** 从后端返回的部门对象中读取部门名称，用户列表不再依赖顶层 deptName 字段。 */
const formatUserDeptName = ({ row }: HynTableFormatterContext<UserVO>): string => {
  return row.dept?.deptName ?? '';
};

// 用户表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const userFormFields = computed<HynDialogField<UserForm>[]>(() => {
  const fields: HynDialogField<UserForm>[] = [
    {
      key: 'nickName',
      label: t('app.systemUser.field.nickName'),
      prop: 'nickName',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.nickName'),
      maxlength: 30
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
      visible: model => canEditUserRelations(model)
    },
    {
      key: 'phonenumber',
      label: t('app.systemUser.field.phonenumber'),
      prop: 'phonenumber',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.phonenumber'),
      maxlength: 11
    },
    {
      key: 'email',
      label: t('app.systemUser.field.email'),
      prop: 'email',
      type: 'input',
      placeholder: t('app.systemUser.placeholder.email'),
      maxlength: 50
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
      placeholder: t('app.systemUser.placeholder.sex')
    },
    {
      key: 'status',
      label: t('app.systemUser.field.status'),
      prop: 'status',
      type: 'radio',
      options: sys_normal_disable.value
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
      visible: model => canEditUserRelations(model)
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
      visible: model => canEditUserRelations(model)
    },
    {
      key: 'remark',
      label: t('app.systemUser.field.remark'),
      prop: 'remark',
      type: 'textarea',
      placeholder: t('app.systemUser.placeholder.remark')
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
    result.push({ key: 'status', label: t('app.systemUser.field.status'), prop: 'status', width: 100, slot: 'status' });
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
        visible: row => !isProtectedAdminUser(row),
        onClick: handleDelete
      },
      {
        key: 'resetPwd',
        label: t('app.systemUser.action.resetPassword'),
        icon: KeyIcon,
        permissions: ['system:user:resetPwd'],
        visible: row => !isProtectedAdminUser(row),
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
  handleSelectionChange(payload.selectedRows);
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

/** 查询部门下拉树结构 */
const getDeptTree = async () => {
  const res = await api.deptTreeSelect();
  deptOptions.value = res.data;
  enabledDeptOptions.value = filterDisabledDept(res.data);
};

/** 过滤禁用的部门，并返回独立的新树，避免污染左侧完整部门树 */
const filterDisabledDept = (deptList: DeptTreeVO[]): DeptTreeVO[] => {
  return deptList.reduce<DeptTreeVO[]>((result, dept) => {
    if (dept.disabled) {
      return result;
    }
    result.push({
      ...dept,
      children: dept.children?.length ? filterDisabledDept(dept.children) : []
    });
    return result;
  }, []);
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

/** 用户状态修改  */
const handleStatusChange = async (row: Partial<UserVO>) => {
  if (isProtectedAdminUser(row)) {
    modal.msgWarning(t('app.systemUser.protectedDisableWarning'));
    return;
  }
  const text = row.status === '0' ? t('app.systemUser.enable') : t('app.systemUser.disable');
  try {
    await modal.confirm(t('app.systemUser.statusConfirm', { action: text, name: row.userName ?? '' }));
    await api.changeUserStatus(row.userId, row.status);
    modal.msgSuccess(t('app.systemUser.statusSuccess', { action: text }));
  } catch (err) {
    // Switch 组件已经先改了 UI，取消确认或接口失败都要回滚到后端仍然保存的状态。
    row.status = row.status === '0' ? '1' : '0';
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

/** 打开用户导入弹窗，导入配置和上传状态由 `upload` 对象单独维护。 */
const handleImport = () => {
  upload.open = true;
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
/** 下载模板操作 */
const importTemplate = () => {
  requestDownload('system/user/importTemplate', {}, `user_template_${new Date().getTime()}.xlsx`);
};

/**文件上传中处理 */
const handleFileUploadProgress = () => {
  upload.isUploading = true;
};

/**
 * 把用户导入接口返回的 HTML 片段转成弹窗可读文本。
 *
 * @remarks
 * 后端返回内容用于展示批量导入成功/失败明细，不作为富文本渲染，清理标签可以避免接口消息污染弹窗 DOM。
 */
const formatImportResultMessage = (message: unknown) => {
  return String(message ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]+>/g, '');
};

/** 文件上传成功处理 */
const handleFileSuccess = (response: any, file: UploadFile) => {
  upload.open = false;
  upload.isUploading = false;
  uploadRef.value?.handleRemove(file);
  ElMessageBox.alert(formatImportResultMessage(response.msg), t('app.systemUser.importResultTitle'), {
    customClass: 'import-result-box'
  });
  getList();
};

/** 提交上传文件 */
function submitFileForm() {
  uploadRef.value?.submit();
}

/** 重置操作表单 */
const reset = () => {
  form.value = { ...initFormData };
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
