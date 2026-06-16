<template>
  <div class="p-2 app-container sso-application-page">
    <div class="application-page-header">
      <h2>OAuth 应用管理</h2>
      <span class="application-count">{{ total }}</span>
    </div>

    <section class="application-toolbar-panel">
      <div class="application-actions">
        <el-button :icon="Refresh" @click="getList">刷新</el-button>
        <el-button v-hasPermi="['sso:application:add']" type="primary" :icon="Plus" @click="handleAdd">
          创建应用
        </el-button>
      </div>

      <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="application-query-form">
        <el-form-item label="应用名称" prop="AppName">
          <el-input v-model="queryParams.AppName" clearable placeholder="请输入应用名称" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="AppKey" prop="AppKey">
          <el-input v-model="queryParams.AppKey" clearable placeholder="请输入 AppKey" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="应用分类" prop="AppCategory">
          <el-input
            v-model="queryParams.AppCategory"
            clearable
            placeholder="请输入应用分类"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="授权方式" prop="GrantType">
          <el-select v-model="queryParams.GrantType" clearable placeholder="请选择授权方式">
            <el-option v-for="item in grantTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="Status">
          <el-select v-model="queryParams.Status" clearable placeholder="请选择状态">
            <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </section>

    <section class="application-table-panel">
      <div class="application-table-wrap">
        <el-table
          v-loading="loading"
          class="application-table"
          :data="applicationList"
          height="100%"
          border
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" align="center" />
          <el-table-column label="应用信息" min-width="260">
            <template #default="{ row }">
              <div class="application-info">
                <img
                  v-if="toApplicationRow(row).appIcon"
                  class="application-logo is-image"
                  :src="toApplicationRow(row).appIcon"
                  alt=""
                />
                <span
                  v-else
                  class="application-logo"
                  :style="{ backgroundColor: getApplicationLogoColor(toApplicationRow(row)) }"
                >
                  {{ getApplicationLogoText(toApplicationRow(row)) }}
                </span>
                <span class="application-name-wrap">
                  <span class="application-name">{{ toApplicationRow(row).appName || '-' }}</span>
                  <span class="application-code">AppId: {{ toApplicationRow(row).appId }}</span>
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="AppKey" prop="appKey" min-width="160" :show-overflow-tooltip="true" />
          <el-table-column label="应用分类" prop="appCategory" min-width="140" :show-overflow-tooltip="true" />
          <el-table-column label="授权方式" prop="grantType" min-width="160" :show-overflow-tooltip="true" />
          <el-table-column label="授权来源" min-width="180">
            <template #default="{ row }">
              <div v-if="resolveAuthSources(toApplicationRow(row)).length" class="auth-source-tags">
                <el-tag
                  v-for="source in resolveAuthSources(toApplicationRow(row))"
                  :key="source"
                  size="small"
                  effect="plain"
                >
                  {{ getAuthSourceLabel(source) }}
                </el-tag>
              </div>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="回调地址" prop="callbackUrl" min-width="220" :show-overflow-tooltip="true" />
          <el-table-column label="状态" min-width="110">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(toApplicationRow(row).status)" effect="light">
                {{ getStatusLabel(toApplicationRow(row).status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" prop="createTime" min-width="170">
            <template #default="{ row }">
              <span>{{ parseTime(toApplicationRow(row).createTime) || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <div class="application-row-actions">
                <el-button
                  v-hasPermi="['sso:application:edit']"
                  link
                  type="primary"
                  @click="handleUpdate(toApplicationRow(row))"
                >
                  编辑
                </el-button>
                <el-button
                  v-hasPermi="['sso:application:remove']"
                  link
                  type="primary"
                  @click="handleDelete(toApplicationRow(row))"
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

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="760px" append-to-body>
      <el-form ref="applicationFormRef" :model="form" :rules="rules" label-width="118px">
        <el-row :gutter="16">
          <el-col v-if="isEditMode" :span="12">
            <el-form-item label="应用ID">
              <el-input :model-value="String(form.appId)" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="AppKey" prop="appKey">
              <el-input v-model="form.appKey" :disabled="isEditMode" placeholder="请输入 AppKey" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用名称" prop="appName">
              <el-input v-model="form.appName" placeholder="请输入应用名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用密钥" prop="appSecret">
              <el-input v-model="form.appSecret" show-password placeholder="请输入应用密钥" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用分类" prop="appCategory">
              <el-input v-model="form.appCategory" placeholder="请输入应用分类" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="授权方式" prop="grantType">
              <el-select v-model="form.grantType" class="w-full" placeholder="请选择授权方式">
                <el-option v-for="item in grantTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-select v-model="form.status" class="w-full" placeholder="请选择状态">
                <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="授权来源" prop="authSourceList">
              <el-select
                v-model="form.authSourceList"
                class="w-full"
                multiple
                filterable
                clearable
                placeholder="请选择第三方授权来源"
              >
                <el-option
                  v-for="item in authSourceOptions"
                  :key="item.value"
                  :disabled="item.disabled"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="回调地址" prop="callbackUrl">
              <el-input v-model="form.callbackUrl" placeholder="请输入授权回调地址" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="登出回调地址" prop="logoutCallbackUrl">
              <el-input v-model="form.logoutCallbackUrl" placeholder="请输入登出回调地址" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="应用图标" prop="appIcon">
              <el-input v-model="form.appIcon" placeholder="请输入应用图标 URL" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="应用描述" prop="appDescription">
              <el-input v-model="form.appDescription" :rows="3" type="textarea" placeholder="请输入应用描述" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" :rows="3" type="textarea" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="cancel">取消</el-button>
          <el-button type="primary" :loading="buttonLoading" @click="submitForm">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="SsoApplication" lang="ts">
import { Plus, Refresh, Search } from '@element-plus/icons-vue';
import {
  addApplication,
  delApplication,
  getApplication,
  listApplication,
  listApplicationAuthSources,
  updateApplication
} from '@/api/sso/application';
import type {
  ApplicationAuthSourceOption,
  ApplicationForm,
  ApplicationQuery,
  ApplicationVO
} from '@/api/sso/application/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';

interface GrantTypeOption {
  label: string;
  value: string;
}

type ApplicationTableRow = ApplicationVO | Record<string, unknown>;

/** 将 Element Plus 表格默认行类型收窄为 OAuth 应用业务行。 */
const toApplicationRow = (row: ApplicationTableRow): ApplicationVO => row as ApplicationVO;

const grantTypeOptions: GrantTypeOption[] = [
  { label: 'authorization_code', value: 'authorization_code' },
  { label: 'client_credentials', value: 'client_credentials' },
  { label: 'implicit', value: 'implicit' }
];

const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

const applicationList = ref<ApplicationVO[]>([]);
const total = ref(0);
const buttonLoading = ref(false);
const applicationFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();
const authSourceOptions = ref<ApplicationAuthSourceOption[]>([]);
const { loading, withLoading } = useLoading(true);
const { ids, handleSelectionChange } = useTableSelection<ApplicationVO>(item => item.appId);

/** 创建新增表单初始值，避免多选数组在重置时复用旧引用。 */
function createInitialFormData(): ApplicationForm {
  return {
    appId: undefined,
    appKey: undefined,
    appSecret: '',
    appName: '',
    appIcon: '',
    appCategory: '',
    callbackUrl: '',
    logoutCallbackUrl: '',
    grantType: 'authorization_code',
    appDescription: '',
    authSources: '',
    authSourceList: [],
    status: '0',
    remark: ''
  };
}

/** 创建查询参数初始值，字段名保持与 Swagger 查询参数一致。 */
function createInitialQueryParams(): ApplicationQuery {
  return {
    pageNum: 1,
    pageSize: 10,
    AppName: '',
    AppKey: undefined,
    AppCategory: '',
    GrantType: '',
    Status: ''
  };
}

const data = reactive<PageData<ApplicationForm, ApplicationQuery>>({
  form: createInitialFormData(),
  queryParams: createInitialQueryParams(),
  rules: {
    appKey: [{ required: true, message: 'AppKey 不能为空', trigger: 'blur' }],
    appName: [{ required: true, message: '应用名称不能为空', trigger: 'blur' }],
    appSecret: [{ required: true, message: '应用密钥不能为空', trigger: 'blur' }],
    grantType: [{ required: true, message: '授权方式不能为空', trigger: 'change' }],
    status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
    callbackUrl: [{ required: true, message: '回调地址不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<ApplicationForm, ApplicationQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: applicationFormRef,
  initialFormData: createInitialFormData()
});
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  pageSizeKey: 'pageSize',
  initialPageSize: 10,
  afterReset: () => {
    handleQuery();
  }
});

const isEditMode = computed(() => form.value.appId !== undefined && form.value.appId !== '');

/** 判断未知值是否为普通对象，供接口返回结构收窄使用。 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 拆分后端逗号分隔的授权来源字符串。 */
function splitAuthSources(authSources: string | undefined): string[] {
  if (!authSources) {
    return [];
  }
  return authSources
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

/** 从应用记录中解析授权来源列表，优先使用后端数组字段。 */
function resolveAuthSources(row: ApplicationVO): string[] {
  if (Array.isArray(row.authSourceList) && row.authSourceList.length > 0) {
    return row.authSourceList.filter(Boolean);
  }
  return splitAuthSources(row.authSources);
}

/** 将 auth-sources 接口的多种可能返回结构规范化为下拉选项。 */
function normalizeAuthSourceOptions(payload: unknown): ApplicationAuthSourceOption[] {
  if (Array.isArray(payload)) {
    const mappedOptions = payload.map<ApplicationAuthSourceOption | undefined>(item => {
      if (typeof item === 'string') {
        return { label: item, value: item };
      }
      if (isRecord(item)) {
        const value = item.value ?? item.code ?? item.key ?? item.name;
        const label = item.label ?? item.name ?? item.title ?? value;
        if (typeof value === 'string' || typeof value === 'number') {
          return {
            label: String(label ?? value),
            value: String(value),
            disabled: item.disabled === true
          };
        }
      }
      return undefined;
    });
    return mappedOptions.filter((item): item is ApplicationAuthSourceOption => item !== undefined);
  }

  if (isRecord(payload)) {
    const nested = payload.data ?? payload.rows ?? payload.items ?? payload.list;
    if (nested !== undefined) {
      return normalizeAuthSourceOptions(nested);
    }
    return Object.entries(payload).map(([value, label]) => ({
      label: String(label),
      value
    }));
  }

  return [];
}

/** 读取授权来源下拉数据，接口不可用时显式抛错交给请求层提示。 */
async function loadAuthSourceOptions(): Promise<void> {
  const res = await listApplicationAuthSources();
  authSourceOptions.value = normalizeAuthSourceOptions(res.data);
}

/** 根据授权来源值解析展示标签。 */
function getAuthSourceLabel(value: string): string {
  return authSourceOptions.value.find(item => item.value === value)?.label || value;
}

/** 从字典中解析状态标签，字典未命中时展示原始状态值。 */
function getStatusLabel(status: string | undefined): string {
  if (!status) {
    return '-';
  }
  const dict = (sys_normal_disable.value as DictDataOption[] | undefined)?.find(item => item.value === status);
  return dict?.label || status;
}

/** 根据常见启停状态返回标签色，未知状态使用信息色。 */
function getStatusTagType(status: string | undefined) {
  if (status === '0') {
    return 'success';
  }
  if (status === '1') {
    return 'danger';
  }
  return 'info';
}

/** 生成无图标应用的头像文字。 */
function getApplicationLogoText(row: ApplicationVO): string {
  const name = (row.appName || String(row.appKey || '') || 'APP').trim();
  const asciiLetters = name.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return name.slice(0, 1).toUpperCase();
}

/** 根据应用标识生成稳定的头像底色。 */
function getApplicationLogoColor(row: ApplicationVO): string {
  const seed = `${row.appId}-${row.appKey}-${row.appName}`;
  const colors = ['#1769e8', '#12a8d8', '#18a058', '#f59e0b', '#7c3aed', '#d946ef'];
  const index = seed.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length;
  return colors[index];
}

/** 将详情接口数据转换成表单数据，并同步授权来源数组字段。 */
function createApplicationForm(application: ApplicationVO): ApplicationForm {
  return {
    ...createInitialFormData(),
    ...application,
    authSourceList: resolveAuthSources(application)
  };
}

/** 构造提交体，同步后端字符串字段和数组字段，且不修改表单原对象。 */
function createSubmitPayload(source: ApplicationForm): ApplicationForm {
  const authSourceList = Array.isArray(source.authSourceList) ? source.authSourceList.filter(Boolean) : [];
  return {
    ...source,
    authSourceList,
    authSources: authSourceList.join(',')
  };
}

/** 查询 OAuth 应用列表并同步分页总数。 */
async function getList(): Promise<void> {
  await withLoading(async () => {
    const res = await listApplication(queryParams.value);
    applicationList.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
  });
}

/** 重置到第一页后按当前筛选条件查询。 */
function handleQuery(): void {
  queryParams.value.pageNum = 1;
  getList();
}

/** 打开新增应用弹窗，并预加载授权来源选项。 */
async function handleAdd(): Promise<void> {
  await loadAuthSourceOptions();
  openDialog('创建 OAuth 应用');
  form.value.authSourceList = [];
}

/** 加载当前行详情后打开编辑弹窗。 */
async function handleUpdate(row?: Partial<ApplicationVO>): Promise<void> {
  await loadAuthSourceOptions();
  resetForm();
  const appId = row?.appId ?? ids.value[0];
  if (appId === undefined) {
    return;
  }
  const res = await getApplication(appId);
  if (!res.data) {
    throw new Error(`应用详情为空: appId=${appId}`);
  }
  form.value = createApplicationForm(res.data);
  showDialog('编辑 OAuth 应用');
}

/** 删除当前行或勾选的 OAuth 应用。 */
async function handleDelete(row?: Partial<ApplicationVO>): Promise<void> {
  const appIds = row?.appId ?? ids.value;
  await modal.confirm(`是否确认删除应用编号为"${appIds}"的数据项？`);
  await delApplication(appIds);
  modal.msgSuccess('删除成功');
  await getList();
}

/** 关闭弹窗并恢复表单初始状态。 */
function cancel(): void {
  closeDialog();
  resetForm();
  form.value.authSourceList = [];
}

/** 提交新增或编辑表单，成功后关闭弹窗并刷新列表。 */
function submitForm(): void {
  applicationFormRef.value?.validate(async valid => {
    if (!valid) {
      return;
    }
    buttonLoading.value = true;
    try {
      const payload = createSubmitPayload(form.value);
      if (payload.appId !== undefined && payload.appId !== '') {
        await updateApplication(payload);
      } else {
        await addApplication(payload);
      }
      modal.msgSuccess('操作成功');
      closeDialog();
      await getList();
    } finally {
      buttonLoading.value = false;
    }
  });
}

onMounted(async () => {
  await Promise.all([getList(), loadAuthSourceOptions()]);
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
  padding: 19px 20px 6px;
}

.application-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
}

.application-query-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0 12px;

  :deep(.el-form-item) {
    margin-right: 0;
    margin-bottom: 16px;
  }

  :deep(.el-input),
  :deep(.el-select) {
    width: 220px;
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

  &.is-image {
    object-fit: cover;
    background: #f1f2f3;
  }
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

.auth-source-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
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
  .application-query-form {
    :deep(.el-input),
    :deep(.el-select) {
      width: 100%;
    }
  }
}
</style>
