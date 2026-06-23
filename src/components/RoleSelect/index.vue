<template>
  <div>
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="80%"
      append-to-body
      class="role-select-dialog"
    >
      <div class="p-2 role-select-shell">
        <transition
          :enter-active-class="animateConfig.searchAnimate.enter"
          :leave-active-class="animateConfig.searchAnimate.leave"
        >
          <div v-show="showSearch">
            <el-card shadow="hover" class="search-panel selector-card">
              <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
                <el-form-item label="角色名称" prop="roleName">
                  <el-input
                    v-model="queryParams.roleName"
                    placeholder="请输入角色名称"
                    clearable
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>
                <el-form-item label="权限字符" prop="roleKey">
                  <el-input
                    v-model="queryParams.roleKey"
                    placeholder="请输入权限字符"
                    clearable
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
                  <el-button icon="Refresh" @click="() => resetQuery(true)">重置</el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </div>
        </transition>

        <el-card shadow="hover" class="table-panel selector-card">
          <template #header>
            <div class="toolbar-shell selector-header">
              <div class="table-heading">
                <h3>角色列表</h3>
              </div>
              <div v-if="selectRoleList.length" class="selector-tags">
                <el-tag v-for="role in selectRoleList" :key="role.roleId" closable @close="handleCloseTag(role)">
                  {{ role.roleName }}
                </el-tag>
              </div>
            </div>
          </template>

          <hyn-virtual-table
            class="selector-table"
            :rows="roleRows"
            :columns="roleTableColumns"
            :row-key="getRoleRowKey"
            :selected-row-keys="selectedRoleKeys"
            :loading="loading"
            :multiple="prop.multiple"
            selection
            empty-text="暂无角色数据"
            @selection-change="handleRoleSelectionChange"
            @select-all-change="handleRoleSelectAllChange"
          >
            <template #status="{ row }">
              <dict-tag :options="sys_normal_disable" :value="row.status"></dict-tag>
            </template>
            <template #createTime="{ row }">
              <span>{{ parseTime(row.createTime) }}</span>
            </template>
          </hyn-virtual-table>

          <pagination
            v-if="total > 0"
            v-model:total="total"
            v-model:page="queryParams.pageNum"
            v-model:limit="queryParams.pageSize"
            @pagination="pageList"
          />
        </el-card>
      </div>
      <template #footer>
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="confirm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import animateConfig from '@/animate';
import api from '@/api/system/role';
import { RoleVO, RoleQuery } from '@/api/system/role/types';
import HynVirtualTable from '@/components/HynVirtualTable/index.vue';
import type {
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/HynVirtualTable/types';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';

interface PropType {
  modelValue?: RoleVO[] | RoleVO | undefined;
  multiple?: boolean;
  data?: string | number | (string | number)[];
}
const prop = withDefaults(defineProps<PropType>(), {
  multiple: true,
  modelValue: undefined,
  data: undefined
});
const emit = defineEmits(['update:modelValue', 'confirmCallBack']);

const { sys_normal_disable } = toRefs(useDict('sys_normal_disable'));

const roleList = ref<RoleVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
const selectRoleList = ref<RoleVO[]>([]);

const { dialog, openDialog, closeDialog } = useDialogState('角色选择');

const queryFormRef = ref<ElFormInstance>();
const roleTableColumns: HynVirtualTableColumn<RoleVO>[] = [
  {
    key: 'roleName',
    title: '角色名称',
    field: 'roleName',
    minWidth: 180
  },
  {
    key: 'roleKey',
    title: '权限字符',
    field: 'roleKey',
    minWidth: 180
  },
  {
    key: 'roleSort',
    title: '显示顺序',
    field: 'roleSort',
    width: 100,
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
    minWidth: 180,
    align: 'center',
    slot: 'createTime'
  }
];

const queryParams = ref<RoleQuery>({
  pageNum: 1,
  pageSize: 10,
  roleName: '',
  roleKey: '',
  status: ''
});

const defaultSelectRoleIds = computed(() => computedIds(prop.data));
const roleRows = computed(() => roleList.value);
const selectedRoleKeys = computed<HynVirtualTableKey[]>(() => selectRoleList.value.map(role => role.roleId));

const confirm = () => {
  emit('update:modelValue', selectRoleList.value);
  emit('confirmCallBack', selectRoleList.value);
  closeDialog();
};

const computedIds = (data: PropType['data']): string[] => {
  if (data === '' || data === null || data === undefined) {
    return [];
  }
  if (data instanceof Array) {
    return data.map(item => String(item));
  } else if (typeof data === 'string') {
    return data.split(',');
  } else if (typeof data === 'number') {
    return [String(data)];
  } else {
    console.warn('<RoleSelect> The data type of data should be array or string or number, but I received other');
    return [];
  }
};

/**
 * 查询角色列表
 */
const getList = async (): Promise<void> => {
  loading.value = true;
  try {
    const res = await api.listRole(applyDateRange(queryParams.value));
    roleList.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  } finally {
    loading.value = false;
  }
};
const pageList = async () => {
  await getList();
};
/**
 * 搜索按钮操作
 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置 */
const resetQuery = (refresh: boolean): void => {
  resetDateRange();
  queryFormRef.value?.resetFields();
  if (refresh) {
    handleQuery();
  }
};

const getRoleRowKey = (row: RoleVO): HynVirtualTableKey => {
  return row.roleId;
};

const addSelectedRole = (row: RoleVO): void => {
  if (!selectRoleList.value.some(item => item.roleId === row.roleId)) {
    selectRoleList.value.push(row);
  }
};

const handleRoleSelectionChange = (payload: HynVirtualTableSelectionChange<RoleVO>): void => {
  if (!prop.multiple) {
    selectRoleList.value = payload.selected ? [payload.row] : [];
    return;
  }
  if (payload.selected) {
    addSelectedRole(payload.row);
    return;
  }
  selectRoleList.value = selectRoleList.value.filter(item => item.roleId !== payload.row.roleId);
};

const handleRoleSelectAllChange = (payload: HynVirtualTableSelectAllChange<RoleVO>): void => {
  const rows = roleList.value;
  if (payload.selected) {
    rows.forEach(row => {
      addSelectedRole(row);
    });
  } else {
    selectRoleList.value = selectRoleList.value.filter(item => {
      return !rows.some(row => row.roleId === item.roleId);
    });
  }
};

const handleCloseTag = (user: RoleVO) => {
  const roleId = user.roleId;
  const index = selectRoleList.value.findIndex(item => item.roleId === roleId);
  if (index !== -1) {
    selectRoleList.value.splice(index, 1);
  }
};
/**
 * 初始化选中数据
 */
const initSelectRole = async () => {
  if (defaultSelectRoleIds.value.length > 0) {
    const responses = await Promise.all(defaultSelectRoleIds.value.map(roleId => api.getRole(roleId)));
    selectRoleList.value = responses.map(response => response.data).filter((role): role is RoleVO => Boolean(role));
  }
};
const close = () => {
  closeDialog();
};
watch(
  () => dialog.visible,
  async (newValue: boolean) => {
    if (newValue) {
      await getList();
      await initSelectRole();
    } else {
      resetQuery(false);
      selectRoleList.value = [];
    }
  }
);
onMounted(() => {
  getList(); // 初始化列表数据
});

defineExpose({
  open: openDialog,
  close: closeDialog
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/selector-dialog' as selectorDialog;

@include selectorDialog.shell-gap('.role-select-shell');
@include selectorDialog.card-shell;
@include selectorDialog.selector-header-tags;
@include selectorDialog.dialog-body-padding('role-select-dialog');
@include selectorDialog.selector-table;
</style>
