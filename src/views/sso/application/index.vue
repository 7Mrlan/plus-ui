<template>
  <div class="p-2 app-container sso-application-page">
    <div class="application-page-header">
      <h2>{{ $t('app.ssoApplication.title') }}</h2>
      <span class="application-count">{{ total }}</span>
    </div>

    <section class="application-toolbar-panel">
      <div class="application-actions">
        <el-button :icon="Refresh" @click="getList">{{ $t('app.common.refresh') }}</el-button>
        <el-button v-hasPermi="['sso:application:add', 'app:oauth:add']" type="primary" :icon="Plus" @click="handleAdd">
          {{ $t('app.ssoApplication.create') }}
        </el-button>
      </div>

      <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="application-query-form">
        <el-form-item
          class="application-query-form__item"
          :label="$t('app.ssoApplication.field.appName')"
          prop="AppName"
        >
          <el-input
            v-model="queryParams.AppName"
            class="application-query-form__control"
            clearable
            :placeholder="$t('app.ssoApplication.searchAppNamePlaceholder')"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item class="application-query-form__item" :label="$t('app.ssoApplication.field.appKey')" prop="AppKey">
          <el-input
            v-model="queryParams.AppKey"
            class="application-query-form__control"
            clearable
            :placeholder="$t('app.ssoApplication.searchAppKeyPlaceholder')"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item
          class="application-query-form__item"
          :label="$t('app.ssoApplication.field.appCategory')"
          prop="AppCategory"
        >
          <el-select
            v-model="queryParams.AppCategory"
            class="application-query-form__control"
            clearable
            :placeholder="$t('app.ssoApplication.selectCategoryPlaceholder')"
          >
            <el-option v-for="dict in oauth_app_category" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item
          class="application-query-form__item"
          :label="$t('app.ssoApplication.field.grantType')"
          prop="GrantType"
        >
          <el-select
            v-model="queryParams.GrantType"
            class="application-query-form__control"
            clearable
            :placeholder="$t('app.ssoApplication.selectGrantTypePlaceholder')"
          >
            <el-option v-for="item in grantTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="application-query-form__item" :label="$t('app.ssoApplication.field.status')" prop="Status">
          <el-select
            v-model="queryParams.Status"
            class="application-query-form__control"
            clearable
            :placeholder="$t('app.ssoApplication.selectStatusPlaceholder')"
          >
            <el-option
              v-for="item in applicationStatusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item class="application-query-form__item">
          <el-button type="primary" :icon="Search" @click="handleQuery">{{ $t('app.common.search') }}</el-button>
          <el-button @click="resetQuery">{{ $t('app.common.reset') }}</el-button>
        </el-form-item>
      </el-form>
    </section>

    <section class="application-table-panel">
      <div class="application-table-wrap">
        <hyn-table
          v-model:selected-row-keys="selectedRowKeys"
          :rows="applicationList"
          :columns="applicationTableColumns"
          :row-key="getApplicationRowKey"
          :loading="loading"
          height="100%"
          selection
          :empty-text="$t('app.ssoApplication.emptyText')"
          @selection-change="handleApplicationSelectionChange"
        >
          <template #applicationInfo="{ row }">
            <div class="application-info">
              <application-logo :app="row" size="compact" />
              <span class="application-name-wrap">
                <span class="application-name">{{ row.appName || '-' }}</span>
                <span class="application-code">{{ $t('app.ssoApplication.field.appId') }}: {{ row.appId }}</span>
              </span>
            </div>
          </template>
          <template #appCategory="{ row }">
            <dict-tag :options="oauth_app_category" :value="row.appCategory || ''" />
          </template>
          <template #authSources="{ row }">
            <div v-if="resolveAuthSources(row).length" class="auth-source-tags">
              <el-tag v-for="source in resolveAuthSources(row)" :key="source" size="small" effect="plain">
                {{ source }}
              </el-tag>
            </div>
            <span v-else>-</span>
          </template>
          <template #status="{ row }">
            <el-tag
              class="application-status-tag"
              :class="getStatusTagClass(row.status)"
              :type="getStatusTagType(row.status)"
              effect="light"
            >
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </hyn-table>
      </div>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </section>

    <hyn-dialog
      ref="applicationDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="760px"
      :confirm-text="$t('app.common.confirm')"
      :cancel-text="$t('app.common.cancel')"
      :model="form"
      :fields="applicationFormFields"
      :rules="rules"
      label-width="118px"
      :form-loading="buttonLoading"
      :confirm-loading="buttonLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    >
      <template #appSecret>
        <el-input
          class="application-secret-copy"
          :model-value="formatApplicationSecretDisplay(form.appSecret)"
          :placeholder="$t('app.ssoApplication.generatedAfterCreate')"
          readonly
        >
          <template #suffix>
            <el-tooltip :content="$t('app.ssoApplication.copySecret')" placement="top">
              <el-button
                class="application-secret-copy__button"
                link
                :icon="DocumentCopy"
                :aria-label="$t('app.ssoApplication.copySecret')"
                :disabled="!resolveApplicationSecretText(form.appSecret)"
                @click.stop="copyApplicationSecret()"
              />
            </el-tooltip>
          </template>
        </el-input>
      </template>
      <template #appIconColors>
        <div class="application-logo-color-editor">
          <div class="application-logo-color-editor__header">
            <div class="application-logo-color-editor__title-group">
              <span class="application-logo-color-editor__title">{{ $t('app.ssoApplication.iconColors.title') }}</span>
              <el-tag size="small" effect="plain" :type="hasCustomApplicationLogoColors ? 'success' : 'info'">
                {{
                  $t(
                    hasCustomApplicationLogoColors
                      ? 'app.ssoApplication.iconColors.customStatus'
                      : 'app.ssoApplication.iconColors.defaultStatus'
                  )
                }}
              </el-tag>
            </div>
            <el-button
              v-if="hasCustomApplicationLogoColors"
              text
              type="primary"
              native-type="button"
              :disabled="buttonLoading"
              @click="restoreSystemApplicationLogoColors"
            >
              {{ $t('app.ssoApplication.iconColors.restoreDefault') }}
            </el-button>
          </div>
          <p class="application-logo-color-editor__description">
            {{ $t('app.ssoApplication.iconColors.description') }}
          </p>
          <div class="application-logo-color-editor__layout">
            <div class="application-logo-color-editor__swatches">
              <div
                v-for="colorIndex in applicationLogoColorIndexes"
                :key="colorIndex"
                class="application-logo-color-control"
              >
                <span class="application-logo-color-control__label">
                  {{ applicationLogoColorLabels[colorIndex] }}
                </span>
                <div class="application-logo-color-control__value-row">
                  <code class="application-logo-color-control__value">
                    {{ applicationLogoColorValues[colorIndex].toUpperCase() }}
                  </code>
                  <el-color-picker
                    :model-value="applicationLogoColorValues[colorIndex]"
                    :predefine="applicationLogoPredefinedColors"
                    :aria-label="applicationLogoColorLabels[colorIndex]"
                    :disabled="buttonLoading"
                    :show-alpha="false"
                    :clearable="false"
                    color-format="hex"
                    size="small"
                    @change="value => updateApplicationLogoColor(colorIndex, value)"
                  />
                </div>
              </div>
            </div>
            <aside class="application-logo-color-editor__preview">
              <span class="application-logo-color-editor__preview-label">
                {{ $t('app.ssoApplication.iconColors.preview') }}
              </span>
              <application-logo :app="applicationLogoPreviewApp" size="standard" />
            </aside>
          </div>
        </div>
      </template>
    </hyn-dialog>
  </div>
</template>

<script setup name="SsoApplication" lang="ts">
import type { Ref } from 'vue';
import { Delete, DocumentCopy, Edit, Plus, Refresh, Search } from '@element-plus/icons-vue';
import type {
  ApplicationForm,
  ApplicationLogoColorStops,
  ApplicationQuery,
  ApplicationStatus,
  ApplicationVO
} from '@/api/sso/application/types';
import type {
  HynDialogExpose,
  HynDialogField,
  HynDialogOption,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import {
  addApplication,
  delApplication,
  getApplication,
  listApplication,
  updateApplication
} from '@/api/sso/application';
import ApplicationLogo from '@/components/ApplicationLogo/index.vue';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import {
  applicationLogoPredefinedColors,
  getApplicationLogoColors,
  normalizeApplicationLogoColors,
  type ApplicationLogoSource
} from '@/utils/applicationLogo';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';

/** OAuth 授权模式选项，取值直接提交给后端应用配置。 */
interface GrantTypeOption {
  label: string;
  value: string;
}

type ApplicationStatusTagType = 'success' | 'warning' | 'info' | 'primary';

/** 应用状态展示配置，状态值与后端 `ApplicationStatus` 契约保持一致。 */
interface ApplicationStatusOption {
  label: string;
  value: ApplicationStatus;
  tagType: ApplicationStatusTagType;
  className: string;
}

/** `useDict` 返回的 OAuth 应用分类字典引用。 */
interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

const defaultApplicationGrantType = 'authorization_code';
const grantTypeOptions: GrantTypeOption[] = [
  { label: defaultApplicationGrantType, value: defaultApplicationGrantType },
  { label: 'client_credentials', value: 'client_credentials' },
  { label: 'implicit', value: 'implicit' }
];
const applicationIconFileTypes: string[] = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'ico'];
/** 新建应用尚无 appId 时用于展示默认预览，不会写入业务表单或提交给后端。 */
const applicationLogoPreviewId = 'new-application-preview';

/** 新建应用的 appId 由后端生成，保存前用应用名称选择默认组并保持预览一致。 */
function getApplicationLogoColorSeed(source: Pick<ApplicationForm, 'appId' | 'appName'>): string | number {
  if (source.appId !== undefined && source.appId !== '') {
    return source.appId;
  }
  return source.appName?.trim() || applicationLogoPreviewId;
}

const { oauth_app_category } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;
const { t } = useAppI18n();
// 应用状态选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const applicationStatusOptions = computed<ApplicationStatusOption[]>(() => [
  { label: t('app.ssoApplication.status.online'), value: '0', tagType: 'success', className: 'is-online' },
  { label: t('app.ssoApplication.status.reviewing'), value: '1', tagType: 'warning', className: 'is-reviewing' },
  { label: t('app.ssoApplication.status.offline'), value: '2', tagType: 'info', className: 'is-offline' },
  { label: t('app.ssoApplication.status.draft'), value: '3', tagType: 'primary', className: 'is-draft' }
]);

// SSO 应用列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const applicationList = ref<ApplicationVO[]>([]);
const total = ref(0);
const buttonLoading = ref(false);
const applicationDialogRef = ref<HynDialogExpose>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const { loading, withLoading } = useLoading(true);
const { ids, handleSelectionChange } = useTableSelection<ApplicationVO>(item => item.appId);
/** HynTable 的受控选中键，批量删除依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);

/** 创建新增表单初始值，避免多选数组在重置时复用旧引用。 */
function createInitialFormData(): ApplicationForm {
  return {
    // 数组字段必须每次新建，避免弹窗重置时复用上一次授权来源引用。
    appId: undefined,
    appKey: undefined,
    appSecret: '',
    appName: '',
    appIcon: '',
    /** 空数组与后端默认响应一致，保存时按 appId 自动分配系统配色。 */
    appIconColors: [],
    appCategory: '',
    callbackUrl: '',
    resignationCallbackUrl: '',
    grantType: defaultApplicationGrantType,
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
    // 查询字段保留 Swagger 中的 PascalCase 命名，不能改成 camelCase。
    pageNum: 1,
    pageSize: 10,
    AppName: '',
    AppKey: undefined,
    AppCategory: '',
    GrantType: '',
    Status: ''
  };
}

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<ApplicationForm, ApplicationQuery>>({
  form: createInitialFormData(),
  queryParams: createInitialQueryParams(),
  rules: {}
});

const { queryParams, form } = toRefs<PageData<ApplicationForm, ApplicationQuery>>(data);
/** 四个取色器按共享组件的四色数组顺序展示，保证编辑位和渐变位置一一对应。 */
const applicationLogoColorIndexes = [0, 1, 2, 3] as const;
/** 色位名称由 i18n 提供，色盘、辅助文本和键盘可访问名称共用。 */
const applicationLogoColorLabels = computed<string[]>(() => [
  t('app.ssoApplication.iconColors.highlight'),
  t('app.ssoApplication.iconColors.base'),
  t('app.ssoApplication.iconColors.deep'),
  t('app.ssoApplication.iconColors.text')
]);
/** 色盘预览与提交共用身份种子，保证保存的默认四色与预览一致。 */
const applicationLogoColorValues = computed(() =>
  getApplicationLogoColors(getApplicationLogoColorSeed(form.value), form.value.appIconColors)
);
/** 配色预览固定展示字标回退态，不让表单中的上传图片遮住色值效果。 */
const applicationLogoPreviewApp = computed<ApplicationLogoSource>(() => ({
  /** 编辑态沿用应用真实主键，新建态只用于稳定生成预览默认色。 */
  appId: getApplicationLogoColorSeed(form.value),
  /** 预览字标复用应用名称，和各页面实际占位内容保持一致。 */
  appName: form.value.appName,
  /** 预览固定显示文字 Logo，上传图片由应用列表中的正式组件展示。 */
  appIcon: null,
  /** 空数组或 null 保留默认预览，完整数组则预览当前自定义四色。 */
  appIconColors: form.value.appIconColors
}));
/** 只有完整四色数组才表示自定义模式；空数组或 null 继续按 appId 自动分配。 */
const hasCustomApplicationLogoColors = computed(
  () => normalizeApplicationLogoColors(form.value.appIconColors) !== null
);
// SSO 应用校验保护回调地址、状态和客户端标识，错误配置会影响授权跳转。
const rules = computed<ElFormRules>(() => ({
  appName: [{ required: true, message: t('app.ssoApplication.rule.appName'), trigger: 'blur' }],
  grantType: [{ required: true, message: t('app.ssoApplication.rule.grantType'), trigger: 'change' }],
  status: [{ required: true, message: t('app.ssoApplication.rule.status'), trigger: 'change' }],
  callbackUrl: [{ required: true, message: t('app.ssoApplication.rule.callbackUrl'), trigger: 'blur' }]
}));
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: applicationDialogRef,
  initialFormData: createInitialFormData()
});
// 授权方式暂时隐藏；后续开放字段时恢复下方表单字段配置和选项映射。
// const grantTypeDialogOptions: HynDialogOption[] = grantTypeOptions.map(item => ({
//   label: item.label,
//   value: item.value
// }));
// 应用状态选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const applicationStatusDialogOptions = computed<HynDialogOption[]>(() =>
  applicationStatusOptions.value.map(item => ({
    label: item.label,
    value: item.value
  }))
);
// SSO 应用表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const applicationFormFields = computed<HynDialogField<ApplicationForm>[]>(() => [
  {
    key: 'appKey',
    label: t('app.ssoApplication.field.appKey'),
    prop: 'appKey',
    type: 'input',
    disabled: true,
    placeholder: t('app.ssoApplication.generatedAfterCreate'),
    name: 'ssoApplicationAppKey',
    autocomplete: 'off'
  },
  {
    key: 'appName',
    label: t('app.ssoApplication.field.appName'),
    prop: 'appName',
    type: 'input',
    placeholder: t('app.ssoApplication.placeholder.appName'),
    name: 'ssoApplicationAppName',
    autocomplete: 'off'
  },
  {
    key: 'appSecret',
    label: t('app.ssoApplication.field.appSecret'),
    prop: 'appSecret',
    type: 'slot',
    span: 1
  },
  {
    key: 'appCategory',
    label: t('app.ssoApplication.field.appCategory'),
    prop: 'appCategory',
    type: 'select',
    options: oauth_app_category.value,
    placeholder: t('app.ssoApplication.selectCategoryPlaceholder')
  },
  // 授权方式暂时隐藏；表单仍通过默认值提交 authorization_code，后续开放时恢复该字段配置。
  // {
  //   key: 'grantType',
  //   label: t('app.ssoApplication.field.grantType'),
  //   prop: 'grantType',
  //   type: 'select',
  //   options: grantTypeDialogOptions,
  //   placeholder: t('app.ssoApplication.selectGrantTypePlaceholder')
  // },
  {
    key: 'status',
    label: t('app.ssoApplication.field.status'),
    prop: 'status',
    type: 'select',
    options: applicationStatusDialogOptions.value,
    placeholder: t('app.ssoApplication.selectStatusPlaceholder')
  },
  {
    key: 'callbackUrl',
    label: t('app.ssoApplication.field.callbackUrl'),
    prop: 'callbackUrl',
    type: 'input',
    span: 'full',
    placeholder: t('app.ssoApplication.placeholder.callbackUrl'),
    name: 'ssoApplicationCallbackUrl',
    autocomplete: 'off'
  },
  {
    key: 'resignationCallbackUrl',
    label: t('app.ssoApplication.field.resignationCallbackUrl'),
    prop: 'resignationCallbackUrl',
    type: 'input',
    span: 'full',
    placeholder: t('app.ssoApplication.placeholder.resignationCallbackUrl'),
    name: 'ssoApplicationResignationCallbackUrl',
    autocomplete: 'off'
  },
  {
    key: 'appIcon',
    label: t('app.ssoApplication.field.appIcon'),
    prop: 'appIcon',
    type: 'imageUpload',
    limit: 1,
    fileSize: 2,
    fileType: applicationIconFileTypes
  },
  {
    /** slot 键与下方 HynDialog 模板名对应，避免把四色数组拆成四个 DTO 字段。 */
    key: 'appIconColors',
    /** 一个配色字段包含三段渐变和字标色，表单上仍作为单一配置项呈现。 */
    label: t('app.ssoApplication.field.appIconColors'),
    /** HynForm 通过该属性将完整四色数组纳入新增/编辑模型。 */
    prop: 'appIconColors',
    /** 四个 Element Plus 色盘和预览需要业务专属排版，因此复用现有 slot。 */
    type: 'slot',
    /** 配色编辑器与预览并排时需要使用表单的完整内容宽度。 */
    span: 'full'
  },
  {
    key: 'appDescription',
    label: t('app.ssoApplication.field.appDescription'),
    prop: 'appDescription',
    type: 'textarea',
    placeholder: t('app.ssoApplication.placeholder.appDescription'),
    rows: 3
  },
  {
    key: 'remark',
    label: t('app.ssoApplication.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.ssoApplication.placeholder.remark'),
    rows: 3
  }
]);
// SSO 应用表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const applicationTableColumns = computed<HynTableColumn<ApplicationVO>[]>(() => [
  {
    key: 'applicationInfo',
    label: t('app.ssoApplication.field.appInfo'),
    minWidth: 260,
    align: 'left',
    slot: 'applicationInfo'
  },
  { key: 'appKey', label: t('app.ssoApplication.field.appKey'), prop: 'appKey', minWidth: 160 },
  {
    key: 'appCategory',
    label: t('app.ssoApplication.field.appCategory'),
    prop: 'appCategory',
    minWidth: 140,
    slot: 'appCategory'
  },
  { key: 'authSources', label: t('app.ssoApplication.field.authSources'), minWidth: 180, slot: 'authSources' },
  { key: 'callbackUrl', label: t('app.ssoApplication.field.callbackUrl'), prop: 'callbackUrl', minWidth: 220 },
  { key: 'status', label: t('app.ssoApplication.field.status'), prop: 'status', width: 110, slot: 'status' },
  { key: 'createTime', label: t('app.ssoApplication.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.ssoApplication.action.edit'),
        icon: Edit,
        permissions: ['sso:application:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.ssoApplication.action.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['sso:application:remove'],
        onClick: handleDelete
      }
    ]
  }
]);
/** 返回 OAuth 应用列表稳定主键，供 HynTable 维护选择和行复用。 */
function getApplicationRowKey(row: ApplicationVO): HynTableKey {
  return row.appId;
}

/** 同步 HynTable 选择结果到批量操作状态。 */
function handleApplicationSelectionChange(payload: HynTableSelectionChange<ApplicationVO>): void {
  handleSelectionChange(payload);
}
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
  return (
    authSources
      .split(',')
      // 后端历史字段用逗号字符串保存，前端控件只消费去空格后的非空来源。
      .map(item => item.trim())
      .filter(Boolean)
  );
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
  const dict = applicationStatusOptions.value.find(item => item.value === status);
  return dict?.label || status;
}

/** 根据应用状态返回 Element Plus 标签色，未知状态使用信息色。 */
function getStatusTagType(status: string | undefined): ApplicationStatusTagType {
  return applicationStatusOptions.value.find(item => item.value === status)?.tagType || 'info';
}

/** 获取应用状态标签的设计稿颜色类名。 */
function getStatusTagClass(status: string | undefined): string {
  return applicationStatusOptions.value.find(item => item.value === status)?.className || 'is-unknown';
}

/** 将应用密钥展示为固定掩码，避免只读业务字段被浏览器识别成登录密码框。 */
function formatApplicationSecretDisplay(appSecret: string | undefined): string {
  if (!appSecret) {
    return '';
  }
  return '********';
}

/** 提取当前可复制的应用密钥原文，空值不触发剪贴板写入。 */
function resolveApplicationSecretText(appSecret: string | undefined): string {
  return appSecret ?? '';
}

/** 复制当前应用密钥，失败时显式提示浏览器剪贴板权限或运行环境问题。 */
async function copyApplicationSecret(): Promise<void> {
  const appSecret = resolveApplicationSecretText(form.value.appSecret);
  if (!appSecret) {
    return;
  }
  try {
    // 剪贴板 API 需要浏览器授权，失败时显式提示，避免用户以为已经复制成功。
    await navigator.clipboard.writeText(appSecret);
    modal.msgSuccess(t('app.ssoApplication.copySuccess'));
  } catch (error) {
    modal.msgError(t('app.ssoApplication.copyFailed', { message: String(error) }));
  }
}

/** 将详情接口数据转换成表单数据，并同步授权来源数组字段。 */
function createApplicationForm(application: ApplicationVO): ApplicationForm {
  return {
    ...createInitialFormData(),
    ...application,
    /** 将后端默认空数组归一后写回表单，避免保存旧记录时发送非标准状态。 */
    appIconColors: normalizeApplicationLogoColors(application.appIconColors) ?? [],
    authSourceList: resolveAuthSources(application)
  };
}

/** 将应用详情合并进当前表单，保持表单 ref 稳定。 */
function assignApplicationForm(application: ApplicationVO): void {
  Object.assign(form.value, createApplicationForm(application));
}

/** 构造提交体并保留现有数组字段；默认四色在请求边界物化，且不修改表单原对象。 */
function createSubmitPayload(source: ApplicationForm): ApplicationForm {
  const authSourceList = Array.isArray(source.authSourceList) ? source.authSourceList.filter(Boolean) : [];
  const appIconColors =
    normalizeApplicationLogoColors(source.appIconColors) ??
    getApplicationLogoColors(getApplicationLogoColorSeed(source), []);
  const payload: ApplicationForm = {
    ...source,
    /** 后端持久化完整四色；空表单值不会以空数组提交。 */
    appIconColors,
    grantType: source.grantType || defaultApplicationGrantType,
    authSourceList,
    authSources: authSourceList.join(',')
  };
  // appKey/appSecret 由后端生成和保管，编辑保存时不能把只读展示字段提交回去。
  delete payload.appKey;
  delete payload.appSecret;
  return payload;
}

/** 更新单个渐变色位并保留其余颜色，保存前仍验证完整四色契约。 */
function updateApplicationLogoColor(index: number, color: string | null): void {
  if (color === null) {
    throw new Error('图标色盘返回空值；恢复默认配色请使用“恢复系统默认”按钮');
  }

  const [highlight, base, deep, text] = applicationLogoColorValues.value;
  let colors: ApplicationLogoColorStops;
  // 数组索引有固定视觉含义，显式映射可避免只改一个色位时重排其他三色。
  switch (index) {
    case 0:
      colors = [color, base, deep, text];
      break;
    case 1:
      colors = [highlight, color, deep, text];
      break;
    case 2:
      colors = [highlight, base, color, text];
      break;
    case 3:
      colors = [highlight, base, deep, color];
      break;
    default:
      throw new RangeError('未知的应用 Logo 色位索引：' + index);
  }

  form.value.appIconColors = getApplicationLogoColors(getApplicationLogoColorSeed(form.value), colors);
}

/** 清除自定义四色，让预览恢复当前身份默认渐变，并由提交逻辑保存解析后的默认值。 */
function restoreSystemApplicationLogoColors(): void {
  form.value.appIconColors = [];
}

/** 查询 OAuth 应用列表并同步分页总数。 */
async function getList(): Promise<void> {
  await withLoading(async () => {
    const res = await listApplication(queryParams.value);
    applicationList.value = res.data.rows;
    total.value = res.data.total;
  });
}

/** 重置到第一页后按当前筛选条件查询。 */
function handleQuery(): void {
  queryParams.value.pageNum = 1;
  getList();
}

/** 打开新增应用弹窗。 */
async function handleAdd(): Promise<void> {
  openDialog(t('app.ssoApplication.dialog.create'));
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
    // 先用表格行乐观回填，详情接口返回后再覆盖完整字段，减少弹窗空白等待。
    assignApplicationForm(row);
    showDialog(t('app.ssoApplication.dialog.edit'));
  }
  const res = await getApplication(appId);
  if (!isApplicationDetail(res.data)) {
    throw new Error(t('app.ssoApplication.detailInvalid'));
  }
  assignApplicationForm(res.data);
  if (!dialog.visible) {
    showDialog(t('app.ssoApplication.dialog.edit'));
  }
}

/** 删除当前行或勾选的 OAuth 应用。 */
async function handleDelete(row?: Partial<ApplicationVO>): Promise<void> {
  const appIds = row?.appId ?? ids.value;
  await modal.confirm(t('app.ssoApplication.deleteConfirm', { ids: appIds }));
  await delApplication(appIds);
  modal.msgSuccess(t('app.ssoApplication.deleteSuccess'));
  await getList();
}

/** 关闭弹窗并恢复表单初始状态。 */
function cancel(): void {
  closeDialog();
  resetForm();
  form.value.authSourceList = [];
}

/** 提交新增或编辑表单，成功后关闭弹窗并刷新列表。 */
async function submitForm(): Promise<void> {
  buttonLoading.value = true;
  try {
    const payload = createSubmitPayload(form.value);
    // 新增和编辑共用表单，是否有 appId 决定调用哪个接口。
    if (payload.appId !== undefined && payload.appId !== '') {
      await updateApplication(payload);
    } else {
      await addApplication(payload);
    }
    modal.msgSuccess(t('app.common.success'));
    closeDialog();
    await getList();
  } finally {
    buttonLoading.value = false;
  }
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
}

.application-query-form__item {
  margin-right: 0;
  margin-bottom: 16px;
}

.application-query-form__control {
  width: 220px;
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

.application-info {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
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

.application-secret-copy {
  width: 100%;

  :deep(.el-input__wrapper) {
    background-color: var(--el-disabled-bg-color);
    box-shadow: 0 0 0 1px var(--el-disabled-border-color) inset;
    cursor: default;
  }

  :deep(.el-input__inner) {
    color: var(--el-disabled-text-color);
    cursor: default;
    -webkit-text-fill-color: var(--el-disabled-text-color);
  }
}

.application-secret-copy__button {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  color: #276653;

  &:hover,
  &:focus-visible {
    background: rgb(47 125 103 / 12%);
    color: #1f5647;
  }
}

.application-logo-color-editor {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  background: var(--el-fill-color-lighter);
}

.application-logo-color-editor__header,
.application-logo-color-editor__title-group,
.application-logo-color-control__value-row {
  display: flex;
  align-items: center;
}

.application-logo-color-editor__header {
  justify-content: space-between;
  gap: 12px;
}

.application-logo-color-editor__title-group {
  min-width: 0;
  gap: 8px;
}

.application-logo-color-editor__title {
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 600;
}

.application-logo-color-editor__description {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.application-logo-color-editor__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 104px;
  align-items: stretch;
  gap: 10px;
}

.application-logo-color-editor__swatches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.application-logo-color-control,
.application-logo-color-editor__preview {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  background: var(--el-bg-color);
}

.application-logo-color-control {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  padding: 9px 10px;
}

.application-logo-color-control__label,
.application-logo-color-editor__preview-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 18px;
}

.application-logo-color-control__value-row {
  justify-content: space-between;
  gap: 8px;
}

.application-logo-color-control__value {
  overflow: hidden;
  color: var(--el-text-color-primary);
  font-size: 11px;
  text-overflow: ellipsis;
}

.application-logo-color-editor__preview {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 9px;
  padding: 10px 6px;
}

.application-row-actions {
  display: flex;
  align-items: center;
  gap: 14px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

@media (max-width: 640px) {
  .application-logo-color-editor__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .application-logo-color-editor__preview {
    min-height: 76px;
    flex-direction: row;
    justify-content: flex-start;
    padding: 10px 14px;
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
