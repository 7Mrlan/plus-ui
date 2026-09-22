<template>
  <el-dialog
    v-model="visible"
    :title="t('app.systemRoleSelectUser.title')"
    :width="dialogWidth"
    top="4vh"
    append-to-body
    class="role-select-user-dialog"
    @closed="handleClosed"
  >
    <div class="role-select-user">
      <!-- 筛选条件：独立通栏置顶，不随部门树折叠变化 -->
      <el-card shadow="hover" class="search-panel">
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemRoleAuthUser.field.userName')" prop="userName">
            <el-input
              v-model="queryParams.userName"
              :placeholder="t('app.systemRoleAuthUser.placeholder.userName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemRoleAuthUser.field.phonenumber')" prop="phonenumber">
            <el-input
              v-model="queryParams.phonenumber"
              :placeholder="t('app.systemRoleAuthUser.placeholder.phonenumber')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <el-row :gutter="16" class="role-select-user__grid">
        <!-- 部门树：与用户管理页同款 TreePanel，点击部门过滤候选用户 -->
        <tree-panel
          ref="treePanelRef"
          v-model:collapsed="treeCollapsed"
          :title="t('app.systemRoleSelectUser.deptTreeTitle')"
          :placeholder="t('app.systemRoleSelectUser.deptTreePlaceholder')"
          :data="deptOptions"
          :expanded-span="6"
          @node-click="handleDeptNodeClick"
        />
        <el-col :lg="treeCollapsed ? 23 : 18" :xs="24" class="role-select-user__main">
          <el-card shadow="hover" class="table-panel">
            <template #header>
              <div class="toolbar-shell">
                <div class="table-heading">
                  <p>{{ t('app.systemRoleSelectUser.selectedSummary', { selected: selectedRowKeys.length }) }}</p>
                </div>
                <div v-if="selectedRows.length" class="selector-tags">
                  <el-tag
                    v-for="row in selectedRows"
                    :key="String(row.userId)"
                    closable
                    @close="removeSelectedKey(row.userId)"
                  >
                    {{ row.nickName || row.userName }}
                  </el-tag>
                </div>
              </div>
            </template>

            <hyn-table
              v-model:selected-row-keys="selectedRowKeys"
              :rows="userList"
              :columns="userColumns"
              :row-key="getUserRowKey"
              :loading="loading"
              selection
              height="100%"
              :empty-text="t('app.systemRoleSelectUser.emptyText')"
              :row-disabled="isRowDisabled"
              @selection-change="handleSelectionChange"
            >
              <template #status="{ row }">
                <dict-tag :options="sys_normal_disable" :value="row.status" />
              </template>
            </hyn-table>
          </el-card>
        </el-col>
      </el-row>

      <!-- 分页：通栏放在弹窗最底部，横向空间充足不换行 -->
      <div v-show="total > 0" class="role-select-user__pager">
        <pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" :disabled="selectedRowKeys.length === 0" @click="handleSelectUser">
          {{ t('common.confirm') }}
        </el-button>
        <el-button @click="visible = false">{{ t('common.cancel') }}</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="RoleSelectUserDialog" lang="ts">
import type { DeptTreeVO } from '@/api/system/dept/types';
import { authUserSelectAll, unallocatedUserList } from '@/api/system/role';
import { deptTreeSelect as fetchUserDeptTree } from '@/api/system/user';
import type { UserQuery, UserVO } from '@/api/system/user/types';
import TreePanel from '@/components/TreePanel/index.vue';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';

const props = defineProps<{
  /** 当前要分配用户的角色主键，列表查询和授权提交都必须带该值。 */
  roleId: string | number;
}>();

const emit = defineEmits<{
  /** 授权成功后通知父页刷新已授权用户列表。 */
  ok: [];
}>();

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));
const { t } = useAppI18n();

const visible = ref(false);
const loading = ref(false);
// 候选用户当前页列表快照，查询、分页和勾选都以它为展示基准。
const userList = ref<UserVO[]>([]);
const total = ref(0);

// 部门树数据来自用户模块既有接口，弹窗首次打开时懒加载并缓存。
const deptOptions = ref<DeptTreeVO[]>([]);
const treePanelRef = ref<InstanceType<typeof TreePanel>>();
const treeCollapsed = ref(false);

// 查询条件绑定当前角色 id，部门维度来自左侧树节点点击。
const queryParams = reactive<UserQuery>({
  pageNum: 1,
  pageSize: 10,
  roleId: props.roleId,
  userName: '',
  phonenumber: '',
  deptId: undefined
});
// 筛选表单实例，仅用于重置按钮还原 userName/phonenumber 输入项。
const queryFormRef = ref<ElFormInstance>();

/** HynTable 的受控选中键，跨分页选择由组件内部按主键合并。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
/** 选中行标签缓存，跨页翻页后仍能回显已选用户名。 */
const selectedRowCache = shallowRef(new Map<string, UserVO>());

/** 返回用户列表稳定主键，供 HynTable 维护选择和行复用。 */
const getUserRowKey = (row: UserVO): HynTableKey => row.userId;

/** 停用用户不可被分配角色，与原实体选择器行为保持一致。 */
const isRowDisabled = (row: UserVO): boolean => row.status === '1';

/** 已选用户行，从缓存读取跨页标签展示所需的完整行数据。 */
const selectedRows = computed<UserVO[]>(() =>
  selectedRowKeys.value.map(key => selectedRowCache.value.get(String(key))).filter((row): row is UserVO => Boolean(row))
);

// 用户表格列协议集中维护列宽、插槽和格式化，部门列从嵌套 dept 对象取展示名。
const userColumns = computed<HynTableColumn<UserVO>[]>(() => [
  { key: 'userName', label: t('app.systemRoleAuthUser.field.userName'), prop: 'userName', minWidth: 96 },
  { key: 'nickName', label: t('app.systemRoleAuthUser.field.nickName'), prop: 'nickName', minWidth: 92 },
  {
    key: 'dept',
    label: t('app.systemRoleSelectUser.field.dept'),
    minWidth: 120,
    formatter: ({ row }) => row.dept?.deptName ?? ''
  },
  { key: 'phonenumber', label: t('app.systemRoleAuthUser.field.phone'), prop: 'phonenumber', minWidth: 110 },
  { key: 'status', label: t('app.systemRoleAuthUser.field.status'), prop: 'status', width: 80, align: 'center', slot: 'status' },
  { key: 'createTime', label: t('app.systemRoleAuthUser.field.createTime'), prop: 'createTime', type: 'date', width: 170 }
]);

/** 弹窗宽度跟随视口，保证部门树和表格在小屏不溢出。 */
const dialogWidth = computed(() => 'min(1100px, calc(100vw - 32px))');

/** 查询部门下拉树结构，只在首次打开时请求一次。 */
const getDeptTree = async () => {
  if (deptOptions.value.length > 0) {
    return;
  }
  const res = await fetchUserDeptTree();
  deptOptions.value = res.data ?? [];
};

/** 点击部门节点按部门过滤候选用户，并回到第一页避免旧页码越界。 */
const handleDeptNodeClick = (data: Record<string, unknown>) => {
  queryParams.deptId = typeof data.id === 'string' || typeof data.id === 'number' ? data.id : undefined;
  handleQuery();
};

/** 查询当前角色未授权用户分页列表，部门、姓名、手机号条件原样透传给接口。 */
const getList = async () => {
  loading.value = true;
  try {
    // 关键步骤：携带角色与部门等条件原样请求未授权用户分页数据。
    const res = await unallocatedUserList({ ...queryParams, roleId: props.roleId });
    // 关键步骤：回填当前页列表与总数，并把本页行并入跨页标签缓存。
    userList.value = res.data.rows ?? [];
    total.value = res.data.total ?? 0;
    mergeRowsIntoCache(userList.value);
  } finally {
    loading.value = false;
  }
};

/** 把当前页数据并入标签缓存，保证已选行翻页后仍能展示昵称。 */
function mergeRowsIntoCache(rows: UserVO[]): void {
  if (rows.length === 0) {
    return;
  }
  // 关键步骤：复制现有缓存，仅刷新已在选中集合内的行，未勾选行不写入缓存。
  const map = new Map(selectedRowCache.value);
  rows.forEach(row => {
    const key = String(row.userId);
    if (map.has(key)) {
      map.set(key, row);
    }
  });
  selectedRowCache.value = map;
}

/** 同步选择事件到受控键与标签缓存，缓存以主键集合为真相做裁剪。 */
const handleSelectionChange = (payload: HynTableSelectionChange<UserVO>): void => {
  // 关键步骤：以主键集合为真相回写受控选中状态。
  selectedRowKeys.value = payload.selectedRowKeys;
  // 关键步骤：先裁剪缓存里已取消勾选的主键，再并入当前页选中行，保证跨页标签回显。
  const selectedKeySet = new Set(payload.selectedRowKeys.map(key => String(key)));
  const map = new Map(selectedRowCache.value);
  Array.from(map.keys()).forEach(key => {
    if (!selectedKeySet.has(key)) {
      map.delete(key);
    }
  });
  payload.selectedRows.forEach(row => map.set(String(row.userId), row));
  selectedRowCache.value = map;
};

/** 移除单个已选标签，表格选择态由受控主键 watch 自动回放同步。 */
const removeSelectedKey = (key: HynTableKey): void => {
  selectedRowKeys.value = selectedRowKeys.value.filter(selected => String(selected) !== String(key));
};

/** 提交筛选条件并回到第一页。 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 重置筛选条件、部门树高亮和部门维度，保持与用户管理页重置语义一致。 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.deptId = undefined;
  treePanelRef.value?.setCurrentKey(undefined);
  handleQuery();
};

/** 打开授权用户选择弹窗，懒加载部门树并按初始条件查询候选用户。 */
function show(): void {
  selectedRowKeys.value = [];
  selectedRowCache.value = new Map();
  visible.value = true;
  void getDeptTree().then(() => {
    handleQuery();
  });
}

/** 选择授权用户操作，提交用户主键集合和当前角色主键。 */
async function handleSelectUser(): Promise<void> {
  const ids = selectedRowKeys.value.join(',');
  if (ids === '') {
    modal.msgError(t('app.systemRoleSelectUser.selectRequired'));
    return;
  }
  await authUserSelectAll({ roleId: props.roleId, userIds: ids });
  modal.msgSuccess(t('app.systemRoleSelectUser.assignSuccess'));
  emit('ok');
  visible.value = false;
}

/** 弹窗关闭后清理查询状态，避免旧部门条件污染下一次打开。 */
function handleClosed(): void {
  userList.value = [];
  total.value = 0;
  queryParams.pageNum = 1;
  queryParams.userName = '';
  queryParams.phonenumber = '';
  queryParams.deptId = undefined;
  selectedRowKeys.value = [];
  selectedRowCache.value = new Map();
}

defineExpose({
  show
});
</script>

<style lang="scss" scoped>
// 内容区固定高度：数据加载、翻页、选中标签增减都不会改变弹窗整体尺寸，避免抖动。
.role-select-user {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: min(72vh, 720px);
  min-height: 0;
}

.role-select-user .search-panel {
  flex: 0 0 auto;

  :deep(.el-card__body) {
    padding-bottom: 2px;
  }
}

// 分页通栏贴底，占满弹窗宽度，"前往 X 页"不再换行截断。
.role-select-user__pager {
  flex: 0 0 auto;

  :deep(.pagination-container) {
    margin-bottom: 0;
    padding: 2px 4px 0;
    background: transparent;
  }
}

.role-select-user__grid {
  flex: 1 1 auto;
  min-height: 0;
  // 抵消 el-row 负边距在 flex 容器里的溢出，并禁止换行保证左右等高。
  margin-bottom: 0;
  flex-wrap: nowrap;
  overflow: hidden;
}

.role-select-user__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.role-select-user__main .table-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;

  :deep(.el-card__body) {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }
}

.selector-tags {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  min-width: 0;
  // 已选标签过多时在头部内部滚动，避免撑高弹窗。
  max-height: 66px;
  overflow-y: auto;
}

// 停用用户的选择框：灰底 + 深灰描边，与可勾选的白色空框拉开对比。
.role-select-user :deep(.el-checkbox__input.is-disabled .el-checkbox__inner) {
  background-color: var(--el-fill-color-darker, #e6e8eb);
  border-color: var(--el-border-color-darker, #cdd0d6);
  cursor: not-allowed;
}

.role-select-user :deep(.el-checkbox__input.is-disabled .el-checkbox__inner:hover) {
  border-color: var(--el-border-color-darker, #cdd0d6);
}

// 部门树卡片与右侧表格严格等高：列和卡片都吃满行高，
// 卡体高度 = 卡片高度 - 头部(40px)，树体在剩余空间内独立滚动。
.role-select-user :deep(.tree-panel-col) {
  height: 100%;
}

.role-select-user :deep(.tree-panel-shell) {
  height: 100%;
  --tree-panel-max-height: calc(100% - var(--app-panel-header-height, 40px));
}
</style>
