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
          <el-select v-model="queryParams.AppCategory" clearable placeholder="请选择应用分类">
            <el-option v-for="dict in oauth_app_category" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="授权方式" prop="GrantType">
          <el-select v-model="queryParams.GrantType" clearable placeholder="请选择授权方式">
            <el-option v-for="item in grantTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="Status">
          <el-select v-model="queryParams.Status" clearable placeholder="请选择状态">
            <el-option v-for="item in applicationStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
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
                  :src="toApplicationIconDisplayUrl(toApplicationRow(row).appIcon)"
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
          <el-table-column label="应用分类" min-width="140" :show-overflow-tooltip="true">
            <template #default="{ row }">
              <dict-tag :options="oauth_app_category" :value="toApplicationRow(row).appCategory || ''" />
            </template>
          </el-table-column>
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
                  {{ source }}
                </el-tag>
              </div>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="回调地址" prop="callbackUrl" min-width="220" :show-overflow-tooltip="true" />
          <el-table-column label="状态" min-width="110">
            <template #default="{ row }">
              <el-tag
                class="application-status-tag"
                :class="getStatusTagClass(toApplicationRow(row).status)"
                :type="getStatusTagType(toApplicationRow(row).status)"
                effect="light"
              >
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
      <el-form ref="applicationFormRef" :model="form" :rules="rules" label-width="118px" autocomplete="off" class="dialog-form">
        <el-row :gutter="16">
          <el-col v-if="isEditMode" :span="12">
            <el-form-item label="应用ID">
              <el-input :model-value="String(form.appId)" name="ssoApplicationAppId" disabled autocomplete="off" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="AppKey" prop="appKey">
              <el-input v-model="form.appKey" name="ssoApplicationAppKey" disabled autocomplete="off" placeholder="系统生成后展示" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用名称" prop="appName">
              <el-input v-model="form.appName" name="ssoApplicationAppName" autocomplete="off" placeholder="请输入应用名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用密钥" prop="appSecret">
              <el-input
                :model-value="formatApplicationSecretDisplay(form.appSecret)"
                name="ssoApplicationAppSecret"
                disabled
                autocomplete="off"
                placeholder="系统生成后展示"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="应用分类" prop="appCategory">
              <el-select v-model="form.appCategory" class="w-full" clearable placeholder="请选择应用分类">
                <el-option v-for="dict in oauth_app_category" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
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
                <el-option v-for="item in applicationStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="回调地址" prop="callbackUrl">
              <el-input v-model="form.callbackUrl" name="ssoApplicationCallbackUrl" autocomplete="off" placeholder="请输入授权回调地址" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="离职回调地址" prop="resignationCallbackUrl">
              <el-input
                v-model="form.resignationCallbackUrl"
                name="ssoApplicationResignationCallbackUrl"
                autocomplete="off"
                placeholder="请输入离职回调地址"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="应用图标" prop="appIcon">
              <ImageUpload
                v-model="form.appIcon"
                :limit="1"
                :file-size="2"
                :file-type="applicationIconFileTypes"
                :upload-extra-data="applicationIconUploadExtraData"
              />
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
import type { Ref } from 'vue';
import {
  addApplication,
  delApplication,
  getApplication,
  listApplication,
  updateApplication
} from '@/api/sso/application';
import type { ApplicationForm, ApplicationQuery, ApplicationStatus, ApplicationVO } from '@/api/sso/application/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/platform';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from '@/utils/upload';

interface GrantTypeOption {
  label: string;
  value: string;
}

type ApplicationStatusTagType = 'success' | 'warning' | 'info' | 'primary';

interface ApplicationStatusOption {
  label: string;
  value: ApplicationStatus;
  tagType: ApplicationStatusTagType;
  className: string;
}

interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

type ApplicationTableRow = ApplicationVO | Record<string, unknown>;

/** 将 Element Plus 表格默认行类型收窄为 OAuth 应用业务行。 */
const toApplicationRow = (row: ApplicationTableRow): ApplicationVO => row as ApplicationVO;

const grantTypeOptions: GrantTypeOption[] = [
  { label: 'authorization_code', value: 'authorization_code' },
  { label: 'client_credentials', value: 'client_credentials' },
  { label: 'implicit', value: 'implicit' }
];
const applicationStatusOptions: ApplicationStatusOption[] = [
  { label: '已上线', value: '0', tagType: 'success', className: 'is-online' },
  { label: '审核中', value: '1', tagType: 'warning', className: 'is-reviewing' },
  { label: '已下线', value: '2', tagType: 'info', className: 'is-offline' },
  { label: '草稿', value: '3', tagType: 'primary', className: 'is-draft' }
];
const applicationIconFileTypes: string[] = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'ico'];
const applicationIconUploadExtraData: Record<string, string> = {
  subDirectory: 'app'
};
const applicationIconBaseUrl = getUploadDisplayBaseUrl();

const { oauth_app_category } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;

const applicationList = ref<ApplicationVO[]>([]);
const total = ref(0);
const buttonLoading = ref(false);
const applicationFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();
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
    resignationCallbackUrl: '',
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
    appName: [{ required: true, message: '应用名称不能为空', trigger: 'blur' }],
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

/** 判断详情响应是否包含可编辑的应用主键。 */
function isApplicationDetail(value: unknown): value is ApplicationVO {
  return isRecord(value) && (typeof value.appId === 'string' || typeof value.appId === 'number');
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

/** 从应用状态选项中解析标签，未命中时展示原始状态值。 */
function getStatusLabel(status: string | undefined): string {
  if (!status) {
    return '-';
  }
  const dict = applicationStatusOptions.find(item => item.value === status);
  return dict?.label || status;
}

/** 根据应用状态返回 Element Plus 标签色，未知状态使用信息色。 */
function getStatusTagType(status: string | undefined): ApplicationStatusTagType {
  return applicationStatusOptions.find(item => item.value === status)?.tagType || 'info';
}

/** 获取应用状态标签的设计稿颜色类名。 */
function getStatusTagClass(status: string | undefined): string {
  return applicationStatusOptions.find(item => item.value === status)?.className || 'is-unknown';
}

/** 将应用密钥展示为固定掩码，避免只读业务字段被浏览器识别成登录密码框。 */
function formatApplicationSecretDisplay(appSecret: string | undefined): string {
  if (!appSecret) {
    return '';
  }
  return '********';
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

/** 将应用图标路径转换为表格可预览地址，兼容上传接口返回的相对路径。 */
function toApplicationIconDisplayUrl(appIcon: string | undefined): string {
  if (!appIcon) {
    return '';
  }
  return toUploadDisplayUrl(applicationIconBaseUrl, appIcon);
}

/** 将详情接口数据转换成表单数据，并同步授权来源数组字段。 */
function createApplicationForm(application: ApplicationVO): ApplicationForm {
  return {
    ...createInitialFormData(),
    ...application,
    authSourceList: resolveAuthSources(application)
  };
}

/** 将应用详情合并进当前表单，保持表单 ref 稳定。 */
function assignApplicationForm(application: ApplicationVO): void {
  Object.assign(form.value, createApplicationForm(application));
}

/** 构造提交体，同步后端字符串字段和数组字段，且不修改表单原对象。 */
function createSubmitPayload(source: ApplicationForm): ApplicationForm {
  const authSourceList = Array.isArray(source.authSourceList) ? source.authSourceList.filter(Boolean) : [];
  const payload: ApplicationForm = {
    ...source,
    authSourceList,
    authSources: authSourceList.join(',')
  };
  delete payload.appKey;
  delete payload.appSecret;
  return payload;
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

/** 打开新增应用弹窗。 */
async function handleAdd(): Promise<void> {
  openDialog('创建 OAuth 应用');
  form.value.authSourceList = [];
}

/** 加载当前行详情后打开编辑弹窗。 */
async function handleUpdate(row?: Partial<ApplicationVO>): Promise<void> {
  resetForm();
  const appId = row?.appId ?? ids.value[0];
  if (appId === undefined) {
    return;
  }
  if (isApplicationDetail(row)) {
    assignApplicationForm(row);
    showDialog('编辑 OAuth 应用');
  }
  const res = await getApplication(appId);
  if (!isApplicationDetail(res.data)) {
    throw new Error(`应用详情结构无效: appId=${appId}, response=${JSON.stringify(res.data)}`);
  }
  assignApplicationForm(res.data);
  if (!dialog.visible) {
    showDialog('编辑 OAuth 应用');
  }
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

.application-status-tag {
  border: 0;
  border-radius: 999px;
  font-weight: 600;

  :deep(.el-tag__content) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  :deep(.el-tag__content)::before {
    display: inline-block;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
    content: '';
  }

  &.is-online {
    --el-tag-bg-color: #e9f8ef;
    --el-tag-border-color: #e9f8ef;
    --el-tag-text-color: #1fb75c;
  }

  &.is-reviewing {
    --el-tag-bg-color: #fff2df;
    --el-tag-border-color: #fff2df;
    --el-tag-text-color: #e88a00;
  }

  &.is-offline {
    --el-tag-bg-color: #f2f3f5;
    --el-tag-border-color: #f2f3f5;
    --el-tag-text-color: #8a9099;
  }

  &.is-draft {
    --el-tag-bg-color: #f4e8ff;
    --el-tag-border-color: #f4e8ff;
    --el-tag-text-color: #8b3ff2;
  }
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
