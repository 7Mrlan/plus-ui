<template>
  <div class="p-2 app-container sso-application-page">
    <div class="application-page-header">
      <h2>应用管理</h2>
      <span class="application-count">{{ total }}</span>
    </div>

    <section class="application-toolbar-panel">
      <div class="application-actions">
        <el-button :icon="Refresh" @click="getList">刷新</el-button>
        <el-button v-hasPermi="['sso:application:add']" type="primary" :icon="Plus" @click="handleAdd">
          创建应用
        </el-button>
      </div>
      <div class="application-filter-row">
        <el-input
          v-model="queryParams.keyword"
          class="application-search"
          clearable
          :prefix-icon="Search"
          placeholder="搜索应用名称或AppId..."
          @keyup.enter="handleQuery"
          @clear="handleQuery"
        />
        <div class="application-status-filters">
          <button
            v-for="item in statusFilters"
            :key="item.label"
            class="status-filter"
            :class="{ active: activeStatus === item.value }"
            type="button"
            @click="handleStatusFilter(item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </section>

    <section class="application-table-panel">
      <div class="application-table-wrap">
        <el-table v-loading="loading" class="application-table" :data="applicationList" height="100%" border>
          <el-table-column label="应用信息" min-width="270">
            <template #default="{ row }">
              <div class="application-info">
                <span class="application-logo" :style="{ backgroundColor: row.logoColor }">{{ row.logoText }}</span>
                <span class="application-name-wrap">
                  <span class="application-name">{{ row.appName }}</span>
                  <span class="application-code">{{ row.appCode }}</span>
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="APPID" prop="appId" min-width="220" />
          <el-table-column label="状态" min-width="200">
            <template #default="{ row }">
              <span class="application-status" :class="`is-${row.status}`">
                <span class="status-dot" />
                {{ statusMeta[row.status].label }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="授权方式" prop="authType" min-width="230" />
          <el-table-column label="创建时间" prop="createTime" min-width="210" />
          <el-table-column label="操作" width="250" fixed="right">
            <template #default="{ row }">
              <div class="application-row-actions">
                <el-button v-hasPermi="['sso:application:edit']" link type="primary" @click="handleUpdate(row)">
                  编辑
                </el-button>
                <el-button
                  v-for="action in getRowActions(toApplicationRow(row).status)"
                  :key="action.label"
                  v-hasPermi="['sso:application:edit']"
                  link
                  type="primary"
                  @click="handleStatusAction(row, action.status)"
                >
                  {{ action.label }}
                </el-button>
                <el-button
                  v-if="toApplicationRow(row).status !== 'reviewing'"
                  v-hasPermi="['sso:application:remove']"
                  link
                  type="primary"
                  @click="handleDelete(row)"
                >
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </section>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="560px" append-to-body>
      <el-form ref="applicationFormRef" :model="form" :rules="rules" label-width="96px">
        <el-form-item label="应用名称" prop="appName">
          <el-input v-model="form.appName" placeholder="请输入应用名称" />
        </el-form-item>
        <el-form-item label="应用编码" prop="appCode">
          <el-input v-model="form.appCode" placeholder="请输入应用编码" />
        </el-form-item>
        <el-form-item label="AppId" prop="appId">
          <el-input v-model="form.appId" placeholder="留空时自动生成" />
        </el-form-item>
        <el-form-item label="应用状态" prop="status">
          <el-select v-model="form.status" class="w-full" placeholder="请选择应用状态">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="授权方式" prop="authType">
          <el-select v-model="form.authType" class="w-full" placeholder="请选择授权方式">
            <el-option v-for="item in authTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="头像颜色" prop="logoColor">
          <el-color-picker v-model="form.logoColor" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" :rows="3" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialog.visible = false">取消</el-button>
          <el-button type="primary" :loading="buttonLoading" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="SsoApplication" lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { Plus, Refresh, Search } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  addApplication,
  changeApplicationStatus,
  delApplication,
  getApplication,
  listApplication,
  updateApplication
} from '@/api/sso/application';
import type { ApplicationAuthType, ApplicationForm, ApplicationQuery, ApplicationStatus, ApplicationVO } from '@/api/sso/application/types';

interface StatusFilter {
  label: string;
  value: ApplicationStatus | '';
}

interface RowAction {
  label: string;
  status: ApplicationStatus;
}

type ApplicationTableRow = ApplicationVO | Record<string, unknown>;

/** 将 Element Plus 表格默认行类型收窄为应用业务行。 */
const toApplicationRow = (row: ApplicationTableRow): ApplicationVO => row as ApplicationVO;

const statusMeta: Record<ApplicationStatus, { label: string }> = {
  online: { label: '已上线' },
  reviewing: { label: '审核中' },
  offline: { label: '已下线' },
  draft: { label: '草稿' }
};

const statusFilters: StatusFilter[] = [
  { label: '全部', value: '' },
  { label: '已上线', value: 'online' },
  { label: '审核中', value: 'reviewing' },
  { label: '已下线', value: 'offline' },
  { label: '草稿', value: 'draft' }
];

const statusOptions: Array<{ label: string; value: ApplicationStatus }> = [
  { label: '已上线', value: 'online' },
  { label: '审核中', value: 'reviewing' },
  { label: '已下线', value: 'offline' },
  { label: '草稿', value: 'draft' }
];

const authTypeOptions: Array<{ label: string; value: ApplicationAuthType }> = [
  { label: 'authorization_code', value: 'authorization_code' },
  { label: 'client_credentials', value: 'client_credentials' },
  { label: 'implicit', value: 'implicit' },
  { label: '-', value: '-' }
];

const initialForm: ApplicationForm = {
  appName: '',
  appCode: '',
  appId: '',
  status: 'draft',
  authType: '-',
  logoColor: '#1769e8',
  remark: ''
};

const applicationFormRef = ref<FormInstance>();
const applicationList = ref<ApplicationVO[]>([]);
const loading = ref(false);
const buttonLoading = ref(false);
const total = ref(0);
const activeStatus = ref<ApplicationStatus | ''>('');

const dialog = reactive({
  visible: false,
  title: ''
});

const queryParams = reactive<ApplicationQuery>({
  pageNum: 1,
  pageSize: 10,
  keyword: '',
  status: undefined
});

const form = reactive<ApplicationForm>({ ...initialForm });

const rules: FormRules<ApplicationForm> = {
  appName: [{ required: true, message: '应用名称不能为空', trigger: 'blur' }],
  appCode: [{ required: true, message: '应用编码不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '应用状态不能为空', trigger: 'change' }],
  authType: [{ required: true, message: '授权方式不能为空', trigger: 'change' }]
};

/** 查询应用列表并同步分页总数。 */
const getList = async () => {
  loading.value = true;
  try {
    const { data } = await listApplication(queryParams);
    applicationList.value = data.rows;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
};

/** 重置到第一页后按当前筛选条件查询。 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

/** 切换状态筛选条件并刷新列表。 */
const handleStatusFilter = (status: ApplicationStatus | '') => {
  activeStatus.value = status;
  queryParams.status = status || undefined;
  handleQuery();
};

/** 打开新增应用弹窗，并恢复默认草稿状态。 */
const handleAdd = () => {
  reset();
  dialog.title = '创建应用';
  dialog.visible = true;
};

/** 加载当前行详情后打开编辑弹窗。 */
const handleUpdate = async (tableRow: ApplicationTableRow) => {
  const row = toApplicationRow(tableRow);
  reset();
  const { data } = await getApplication(row.id);
  Object.assign(form, data);
  dialog.title = '编辑应用';
  dialog.visible = true;
};

/** 删除当前行应用，操作前保留二次确认。 */
const handleDelete = async (tableRow: ApplicationTableRow) => {
  const row = toApplicationRow(tableRow);
  await ElMessageBox.confirm(`确认删除「${row.appName}」吗？`, '删除应用', { type: 'warning' });
  await delApplication(row.id);
  ElMessage.success('删除成功');
  getList();
};

/** 执行行内状态操作，并在成功后刷新当前列表。 */
const handleStatusAction = async (tableRow: ApplicationTableRow, status: ApplicationStatus) => {
  const row = toApplicationRow(tableRow);
  await changeApplicationStatus(row.id, status);
  ElMessage.success('操作成功');
  getList();
};

/** 根据当前状态返回设计稿中的可见行操作。 */
const getRowActions = (status: ApplicationStatus): RowAction[] => {
  if (status === 'reviewing') {
    return [
      { label: '通过', status: 'online' },
      { label: '驳回', status: 'draft' }
    ];
  }
  if (status === 'draft') {
    return [{ label: '审核', status: 'reviewing' }];
  }
  return [{ label: '下线', status: 'offline' }];
};

/** 提交新增或编辑表单，成功后关闭弹窗并刷新列表。 */
const submitForm = async () => {
  await applicationFormRef.value?.validate();
  buttonLoading.value = true;
  try {
    if (form.id) {
      await updateApplication(form);
    } else {
      await addApplication(form);
    }
    ElMessage.success('操作成功');
    dialog.visible = false;
    getList();
  } finally {
    buttonLoading.value = false;
  }
};

/** 恢复表单初始值并清理校验状态。 */
const reset = () => {
  Object.assign(form, initialForm);
  delete form.id;
  applicationFormRef.value?.clearValidate();
};

onMounted(() => {
  getList();
});
</script>

<style scoped lang="scss">
.sso-application-page {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  height: calc(100vh - var(--app-header-height) - var(--app-tags-height) - 32px);
  min-height: 0;
  overflow: hidden;
  background: #f5f6f8;
}

.application-page-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 14px 0 20px;

  h2 {
    margin: 0;
    color: #202124;
    font-size: 20px;
    font-weight: 700;
    line-height: 24px;
  }
}

.application-count {
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 4px;
  background: #eaf2ff;
  color: #1664e8;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  text-align: center;
}

.application-toolbar-panel,
.application-table-panel {
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 8px 18px rgb(31 35 41 / 4%);
}

.application-toolbar-panel {
  flex: 0 0 auto;
  margin-bottom: 18px;
  padding: 19px 20px 21px;
}

.application-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 19px;
}

.application-filter-row {
  display: flex;
  align-items: center;
  gap: 20px;
}

.application-search {
  flex: 1;
  min-width: 320px;

  :deep(.el-input__wrapper) {
    min-height: 43px;
    border-radius: 4px;
    background: #f6f6f6;
    box-shadow: none;
  }
}

.application-status-filters {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
}

.status-filter {
  min-width: 68px;
  height: 34px;
  padding: 0 18px;
  border: 0;
  border-radius: 17px;
  background: #f6f6f6;
  color: #202124;
  font-size: 14px;
  line-height: 34px;
  cursor: pointer;

  &.active {
    background: #1664e8;
    color: #fff;
  }
}

.application-table-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  padding: 24px 20px;
}

.application-table-wrap {
  flex: 1 1 auto;
  min-height: 0;
}

.application-table {
  :deep(.el-table__header th) {
    height: 60px;
    background: #fbfbfb;
    color: #202124;
    font-size: 14px;
    font-weight: 700;
  }

  :deep(.el-table__row) {
    height: 60px;
  }

  :deep(.el-table__cell) {
    padding: 0;
  }
}

.application-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.application-logo {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  color: #fff;
  font-size: 16px;
  font-weight: 700;
}

.application-name-wrap {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.application-name {
  overflow: hidden;
  color: #202124;
  font-size: 14px;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.application-code {
  overflow: hidden;
  color: #6f7682;
  font-size: 12px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.application-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 86px;
  height: 32px;
  justify-content: center;
  border-radius: 16px;
  font-size: 14px;

  &.is-online {
    background: #e4f8e8;
    color: #19c746;
  }

  &.is-reviewing {
    background: #fff2e4;
    color: #ff8a1c;
  }

  &.is-offline {
    background: #f1f2f3;
    color: #a5a7ab;
  }

  &.is-draft {
    background: #f0dcff;
    color: #7b1fe6;
  }
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentcolor;
}

.application-row-actions {
  display: flex;
  align-items: center;
  gap: 14px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

@media (max-width: 1200px) {
  .application-filter-row {
    align-items: stretch;
    flex-direction: column;
  }

  .application-status-filters {
    flex-wrap: wrap;
  }
}
</style>
