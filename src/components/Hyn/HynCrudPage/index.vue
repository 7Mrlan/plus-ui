<template>
  <div class="p-2 app-container hyn-crud-page">
    <div v-if="searchFields.length > 0" class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.crud.searchKicker') }}</span>
              <h3>{{ t('app.crud.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item v-for="field in searchFields" :key="field.prop" :label="t(field.label)" :prop="field.prop">
            <el-select
              v-if="field.type === 'select'"
              v-model="queryParams[field.prop]"
              :placeholder="resolveSearchPlaceholder(field)"
              clearable
            >
              <el-option
                v-for="option in getDictOptions(field.dict)"
                :key="String(option.value)"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
            <el-date-picker
              v-else-if="field.type === 'dateRange'"
              v-model="rangeValues[field.prop]"
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="-"
              :start-placeholder="t('app.common.startDate')"
              :end-placeholder="t('app.common.endDate')"
              clearable
            />
            <el-date-picker
              v-else-if="field.type === 'date'"
              v-model="queryParams[field.prop]"
              type="date"
              value-format="YYYY-MM-DD"
              :placeholder="resolveSearchPlaceholder(field)"
              clearable
            />
            <el-input
              v-else
              v-model="queryParams[field.prop]"
              :placeholder="resolveSearchPlaceholder(field)"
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
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{ t('app.crud.listKicker') }}</span>
            <h3>{{ t(schema.title) }}</h3>
            <p>{{ t('app.crud.totalSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button
              v-for="action in visibleToolbarActions"
              :key="action.key"
              :type="resolveToolbarType(action)"
              plain
              :icon="resolveActionIcon(action)"
              :disabled="isToolbarActionDisabled(action)"
              @click="handleToolbarAction(action)"
            >
              {{ resolveActionLabel(action) }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList" />
          </div>
        </div>
      </template>

      <hyn-table
        ref="crudTableRef"
        v-model:selected-row-keys="selectedRowKeys"
        :rows="rows"
        :columns="columns"
        :row-key="resolveRowKey"
        :actions="tableRowActions"
        :loading="loading"
        :selection="selectionEnabled"
        :default-sort="schema.defaultSort"
        :row-disabled="schema.rowDisabled"
        :empty-text="t('app.common.noData')"
        @selection-change="handleTableSelectionChange"
        @sort-change="handleSortChange"
      >
        <template v-for="entry in dictSlotEntries" :key="entry.name" #[entry.name]="{ row }">
          <dict-tag :options="getDictOptions(entry.dict)" :value="row[entry.prop]" />
        </template>
        <template v-for="slotName in cellSlotNames" :key="slotName" #[slotName]="scope">
          <slot :name="slotName" v-bind="scope" />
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

    <hyn-dialog
      v-if="hasForm"
      ref="crudDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      :width="schema.form?.width"
      :model="form"
      :fields="formFields"
      :rules="schema.form?.rules"
      :label-width="schema.form?.labelWidth ?? '92px'"
      :columns="schema.form?.columns ?? 2"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="closeDialog"
      @closed="handleDialogClosed"
    >
      <template v-for="slotName in fieldSlotNames" :key="slotName" #[slotName]="slotProps">
        <slot :name="slotName" v-bind="slotProps" />
      </template>
    </hyn-dialog>

    <hyn-dialog
      v-model="detailDialog.visible"
      :title="detailDialog.title"
      :width="detailDialogWidth"
      :model="detailFormVisible ? (detailData.data ?? {}) : undefined"
      :fields="detailFormVisible ? formFields : undefined"
      :label-width="schema.form?.labelWidth ?? '92px'"
      :columns="detailDialogColumns"
      :form-loading="detailFormVisible && detailLoading"
      :disabled="detailFormVisible"
      :show-footer="false"
      @closed="handleDetailClosed"
    >
      <template v-if="detailFormVisible">
        <template v-for="slotName in fieldSlotNames" :key="slotName" #[slotName]="slotProps">
          <slot :name="slotName" v-bind="slotProps" />
        </template>
      </template>
      <slot
        v-else-if="hasDetailSlot"
        name="detail"
        :row="detailData.row"
        :data="detailData.data"
        :loading="detailLoading"
      />
      <crud-detail-content
        v-else-if="detailDescriptionsVisible"
        :fields="detailFields"
        :data="detailData.data"
        :columns="detailDialogColumns"
        :get-options="getDictOptions"
      />
    </hyn-dialog>
  </div>
</template>

<script setup name="HynCrudPage" lang="ts">
import type { Component } from 'vue';
import { Delete, Download, Edit, MoreFilled, Plus, View } from '@element-plus/icons-vue';
import { createResourceApi, ResourceApiValidationError } from '@/api/resource';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { checkPermi } from '@/utils/permission';
import { addDateRange } from '@/utils/platform';
import type { HynDialogExpose } from '../HynDialog/types';
import type { HynFormField } from '../HynForm/types';
import type {
  HynTableAction,
  HynTableExpose,
  HynTableKey,
  HynTableSelectionChange,
  HynTableSortChange,
  HynTableSortOrder
} from '../HynTable/types';
import CrudDetailContent from './CrudDetailContent.vue';
import {
  HYN_CRUD_CELL_SLOT_PREFIX,
  HYN_CRUD_FIELD_SLOT_PREFIX,
  isAdvancedFormFieldType
} from './constants';
import type {
  HynCrudActionConfig,
  HynCrudActionContext,
  HynCrudActionPayload,
  HynCrudAdvancedFormField,
  HynCrudDetailField,
  HynCrudDetailMode,
  HynCrudFormFieldConfig,
  HynCrudRow,
  HynCrudSchema
} from './types';

/** HynCrudPage 的入参：一张页面 schema。 */
interface HynCrudPageProps {
  /** 页面 schema，通常来自本地注册表或后续的后端下发。 */
  schema: HynCrudSchema<any>;
}

const props = defineProps<HynCrudPageProps>();

const emit = defineEmits<{
  /** 未注册处理函数的自定义动作。 */
  action: [payload: HynCrudActionPayload];
}>();

defineOptions({
  inheritAttrs: false
});

const { t } = useAppI18n();
const slots = useSlots();
const api = createResourceApi(props.schema.resource);
const { showSearch } = useSearchToggle();
const { loading, setLoading } = useLoading(true);

/** 标准动作的默认文案、图标和视觉类型。 */
const standardActionLabels: Record<string, string> = {
  // 新增动作的默认文案 key
  add: 'app.common.add',
  // 编辑动作的默认文案 key
  edit: 'app.common.edit',
  // 删除动作的默认文案 key
  delete: 'app.common.delete',
  // 导出动作的默认文案 key
  export: 'app.common.export',
  // 查看动作的默认文案 key
  detail: 'app.common.detail'
};
const standardActionIcons: Record<string, string | Component> = {
  // 新增动作的默认图标
  add: Plus,
  // 编辑动作的默认图标
  edit: Edit,
  // 删除动作的默认图标
  delete: Delete,
  // 导出动作的默认图标
  export: Download,
  // 查看按钮的默认图标
  detail: View
};
const standardActionTypes: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  // 新增按钮的默认视觉类型
  add: 'primary',
  // 编辑按钮的默认视觉类型
  edit: 'success',
  // 删除按钮的默认视觉类型
  delete: 'danger',
  // 导出按钮的默认视觉类型
  export: 'warning',
  // 查看按钮的默认视觉类型
  detail: 'primary'
};
/** 标准动作到权限后缀的映射。 */
const standardActionPermissionKeys = {
  // 新增动作的权限后缀
  add: 'add',
  // 编辑动作的权限后缀
  edit: 'edit',
  // 删除动作的权限后缀，后端约定用 remove
  delete: 'remove',
  // 导出动作的权限后缀
  export: 'export',
  // 查看动作的权限后缀，后端约定用 query
  detail: 'query'
} as const;

/** 只读取对象自身的标准动作配置，避免自定义动作名撞上原型链属性。 */
function lookupStandard<T>(map: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined;
}

/** 是否展示多选列；由 schema.selection 显式开启。 */
const selectionEnabled = computed(() => props.schema.selection === true);
/** 是否有可用的新增/编辑表单；没有表单时不渲染这两个入口。 */
const hasForm = computed(() => Boolean(props.schema.form?.fields?.length));
/** 搜索字段列表；未配置时返回空数组，模板可以安全遍历。 */
const searchFields = computed(() => props.schema.search ?? []);
/** 表格单元格插槽名；只转发 `cell:` 前缀，避免和字典插槽、表单插槽撞名。 */
const cellSlotNames = computed(() =>
  Object.keys(slots).filter(slotName => slotName.startsWith(HYN_CRUD_CELL_SLOT_PREFIX))
);
/** 表单字段插槽名；只转发 `field:` 前缀。 */
const fieldSlotNames = computed(() =>
  Object.keys(slots).filter(slotName => slotName.startsWith(HYN_CRUD_FIELD_SLOT_PREFIX))
);
/** 查看弹窗是否由父级完全接管。 */
const hasDetailSlot = computed(() => Boolean(slots.detail));

/** 开发期提示容易静默失效的 schema 写法。 */
function warnSchemaMisuse(): void {
  if (!import.meta.env.DEV) {
    return;
  }
  if (props.schema.toolbar?.some(action => action.key === 'detail')) {
    console.warn('[HynCrudPage] detail 只能作为行内动作，不会出现在工具栏');
  }
  (props.schema.columns ?? []).forEach(column => {
    if (column.dict && column.slot) {
      console.warn(`[HynCrudPage] ${props.schema.code} 列 ${column.prop} 同时配置 dict 和 slot，dict 优先，slot 不会生效`);
    }
    if (!column.slot || column.dict) {
      return;
    }
    const slotName = `${HYN_CRUD_CELL_SLOT_PREFIX}${column.slot}`;
    if (!slots[slotName]) {
      console.warn(`[HynCrudPage] ${props.schema.code} 列 ${column.prop} 的 slot 没有接收方，需要 <template #${slotName}>`);
    }
  });
  (props.schema.form?.fields ?? []).forEach(field => {
    if (field.type !== 'slot') {
      return;
    }
    const slotName = `${HYN_CRUD_FIELD_SLOT_PREFIX}${field.prop}`;
    if (!slots[slotName]) {
      console.warn(`[HynCrudPage] ${props.schema.code} 字段 ${field.prop} 的 slot 没有接收方，需要 <template #${slotName}>`);
    }
  });
  const configuredDetailMode = props.schema.detail?.mode;
  if (configuredDetailMode === 'form' && !hasForm.value) {
    console.warn(`[HynCrudPage] ${props.schema.code} 的 detail.mode 为 form，但页面没有可用表单，已回退为 descriptions`);
  }
  if (configuredDetailMode !== 'descriptions' && hasForm.value && props.schema.detail?.fields?.length) {
    console.warn(`[HynCrudPage] ${props.schema.code} 的 detail.fields 只在 descriptions 模式生效，表单模式请直接改 form.fields`);
  }
}
warnSchemaMisuse();

/** 收集 schema 中引用到的字典编码，一次加载后供搜索、表格和表单共享。 */
const dictCodes = Array.from(
  new Set(
    [
      ...(props.schema.search ?? []).map(field => field.dict),
      ...(props.schema.columns ?? []).map(column => column.dict),
      ...(props.schema.form?.fields ?? []).map(field => ('dict' in field ? field.dict : undefined)),
      ...(props.schema.detail?.fields ?? []).map(field => field.dict)
    ].filter((code): code is string => typeof code === 'string' && code.length > 0)
  )
);
const dicts = useDict(...dictCodes);

/** 读取字典选项；字典尚未加载完成时返回空数组。 */
function getDictOptions(dict?: string): DictDataOption[] {
  if (!dict) {
    return [];
  }
  return dicts[dict] ?? [];
}

/** 字典列使用保留前缀生成插槽名，避免和业务自定义插槽冲突。 */
const dictSlotPrefix = '__hyn_crud_dict_';

/** 预生成字典列插槽描述，模板里不再对列数组重复计算。 */
const dictSlotEntries = computed(() =>
  (props.schema.columns ?? [])
    .filter(column => Boolean(column.dict))
    .map(column => ({
      name: `${dictSlotPrefix}${column.prop}`,
      prop: column.prop,
      dict: column.dict
    }))
);

/** 把可序列化的列配置翻译成 HynTable 列协议。 */
const columns = computed(() => {
  return (props.schema.columns ?? []).map(column => ({
    key: column.key ?? column.prop,
    label: t(column.label),
    prop: column.prop,
    type: column.type,
    width: column.width,
    minWidth: column.minWidth,
    align: column.align,
    fixed: column.fixed,
    sortable: column.sortable,
    dateFormat: column.dateFormat,
    overflowMode: column.overflowMode,
    slot: column.dict
      ? `${dictSlotPrefix}${column.prop}`
      : column.slot
        ? `${HYN_CRUD_CELL_SLOT_PREFIX}${column.slot}`
        : undefined,
    formatter: column.formatter
  }));
});

/** 收窄复杂控件分支，保证 config 只在需要它的类型上读取。 */
function isAdvancedFormField(field: HynCrudFormFieldConfig): field is HynCrudAdvancedFormField {
  return isAdvancedFormFieldType(field.type);
}

/** 把 schema 字段补全成 HynForm 字段协议。 */
function resolveFormField(field: HynCrudFormFieldConfig): HynFormField | undefined {
  const label = t(field.label);
  const base = {
    key: field.prop,
    prop: field.prop,
    label,
    type: field.type,
    span: field.span,
    placeholder: field.placeholder ? t(field.placeholder) : undefined,
    // 必填规则由 HynForm 根据 required 统一生成，这里只透传字段级自定义规则，避免重复校验。
    required: field.required,
    rules: field.rules
  };

  switch (field.type) {
    case 'select':
    case 'radio':
    case 'checkbox':
      return {
        ...base,
        options: (field.dict ? getDictOptions(field.dict) : field.options) ?? []
      } as HynFormField;
    case 'date':
    case 'dateRange':
      return { ...base, valueFormat: 'YYYY-MM-DD' } as HynFormField;
    case 'number':
      return {
        ...base,
        min: field.min,
        max: field.max,
        step: field.step,
        precision: field.precision
      } as HynFormField;
    case 'slot':
      return { ...base, slot: `${HYN_CRUD_FIELD_SLOT_PREFIX}${field.prop}` } as HynFormField;
    default:
      if (isAdvancedFormField(field)) {
        if (!field.config) {
          console.warn(`[HynCrudPage] 字段 ${field.prop} 的类型 ${field.type} 需要提供 config`);
          return undefined;
        }
        return { ...base, ...field.config, key: field.config.key ?? field.prop, label } as HynFormField;
      }
      return base as HynFormField;
  }
}

/** 表单字段按当前语言和字典状态实时解析。 */
const formFields = computed<HynFormField[]>(() => {
  const fields: HynFormField[] = [];
  (props.schema.form?.fields ?? []).forEach(field => {
    const resolved = resolveFormField(field);
    if (resolved) {
      fields.push(resolved);
    }
  });
  return fields;
});

/** 新增时的初始模型：schema 初始值和字段默认值的并集。 */
function buildInitialForm(): HynCrudRow {
  const values: HynCrudRow = { ...props.schema.form?.initialValues };
  (props.schema.form?.fields ?? []).forEach(field => {
    if (!(field.prop in values) && field.defaultValue !== undefined) {
      values[field.prop] = field.defaultValue;
    }
  });
  return values;
}

/** 新增/编辑表单模型；打开编辑时由详情接口回填，关闭后恢复到初始值。 */
const form = ref<HynCrudRow>(buildInitialForm());
/** 初始表单快照；关闭弹窗时用来重置表单，不随后续编辑变化。 */
const initialFormData = buildInitialForm();
const crudDialogRef = ref<HynDialogExpose>();
const { dialog, dialogLoading, openDialog, closeDialog, resetForm, withDialogLoading } = useFormDialog({
  form,
  initialFormData
});

/** 关闭后恢复初始模型并清掉上一轮的校验提示，避免下次打开残留红字。 */
function handleDialogClosed(): void {
  // 关闭动画结束前用户可能已经重新打开弹窗，此时不能清掉新一轮的表单状态。
  if (dialog.visible) {
    return;
  }
  resetForm();
  crudDialogRef.value?.clearValidate();
}

/** 查询条件：搜索字段加固定分页参数。 */
const queryParams = reactive<HynCrudRow>(buildInitialQuery());
/** 日期范围单独存放，提交时按后端约定写进 `params.beginTime/endTime`。 */
const rangeValues = reactive<Record<string, [string, string]>>({});
(props.schema.search ?? []).forEach(field => {
  if (field.type === 'dateRange') {
    rangeValues[field.prop] = ['', ''];
  }
});
/** 搜索表单实例；重置搜索条件时用它回滚字段状态。 */
const queryFormRef = ref<ElFormInstance>();

/** 用搜索字段的默认值生成首次查询参数。 */
function buildInitialQuery(): HynCrudRow {
  const query: HynCrudRow = {
    pageNum: 1,
    pageSize: props.schema.pageSize ?? 10
  };
  (props.schema.search ?? []).forEach(field => {
    query[field.prop] = field.defaultValue ?? '';
  });
  return query;
}

/** 当前页列表数据；只在最新一次列表请求返回后写入。 */
const rows = ref<HynCrudRow[]>([]);
/** 当前筛选条件下的总记录数，供分页组件使用。 */
const total = ref(0);
/** HYN 表格实例；重置查询时同步默认排序和表头箭头。 */
const crudTableRef = ref<HynTableExpose>();
/** 当前排序字段和方向；列表查询和表头箭头共用同一份值。 */
const sortState = ref<{ prop: string; order: HynTableSortOrder }>({
  prop: props.schema.defaultSort?.prop ?? '',
  order: props.schema.defaultSort?.order ?? null
});
/** 列表请求序号，用于丢弃快速切页时迟到的旧响应。 */
let listRequestId = 0;

/** 合并查询条件、日期范围和后端排序参数。 */
function buildListParams(): HynCrudRow {
  const params: HynCrudRow = { ...queryParams };
  // addDateRange 会就地写 params.params，先复制一层，避免改到响应式查询对象。
  if (params.params && typeof params.params === 'object') {
    params.params = { ...params.params };
  }
  (props.schema.search ?? []).forEach(field => {
    if (field.type !== 'dateRange') {
      return;
    }
    // 日期范围只通过 params.beginTime/endTime 传给后端，原始 prop 不参与查询。
    delete params[field.prop];
    const range = rangeValues[field.prop];
    if (range?.[0] && range[1]) {
      addDateRange(params, range, field.rangeProp);
    }
  });
  if (sortState.value.prop && sortState.value.order) {
    params.orderByColumn = sortState.value.prop;
    params.isAsc = sortState.value.order === 'ascending' ? 'asc' : 'desc';
  }
  return params;
}

/** 查询列表；只有最后一次请求能写回数据并结束 loading。 */
const getList = async (): Promise<void> => {
  const requestId = ++listRequestId;
  setLoading(true);
  try {
    const res = await api.list<HynCrudRow>(buildListParams());
    if (requestId !== listRequestId) {
      return;
    }
    rows.value = res.data?.rows ?? [];
    total.value = res.data?.total ?? 0;
    refreshSelectedRows();
  } catch {
    // 请求拦截器已经展示错误信息，这里只保证 loading 复位并保留现有数据。
  } finally {
    if (requestId === listRequestId) {
      setLoading(false);
    }
  }
};

/** 受控选中主键；跨页选择以它为准，表格每次只回放当前页的选中态。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const { ids, selectedRows, single, multiple, handleSelectionChange, clearSelection } = useTableSelection<HynCrudRow>(
  row => row[props.schema.rowKey]
);

/** 同时清空表格内部选择和受控主键，避免两套状态不同步。 */
function resetSelection(): void {
  clearSelection();
  selectedRowKeys.value = [];
}

/** 列表刷新后把当前页的新行对象合并回选择缓存，避免自定义动作读到旧数据。 */
function refreshSelectedRows(): void {
  if (selectedRowKeys.value.length === 0) {
    return;
  }
  const selectedKeys = new Set(selectedRowKeys.value.map(String));
  handleSelectionChange({
    selectedRows: rows.value.filter(row => selectedKeys.has(String(row[props.schema.rowKey]))),
    selectedRowKeys: selectedRowKeys.value
  });
}

/** 返回行主键，保持 HynTable 选择和高亮协议。 */
const resolveRowKey = (row: HynCrudRow): HynTableKey => row[props.schema.rowKey];

/** 同步选中结果到批量按钮状态。 */
function handleTableSelectionChange(payload: HynTableSelectionChange<HynCrudRow>): void {
  handleSelectionChange(payload);
}

/** 构建动作条件上下文；工具栏没有行数据，行内动作带上当前行。 */
function buildActionContext(row?: HynCrudRow): HynCrudActionContext<HynCrudRow> {
  return {
    row,
    selectedRowKeys: [...selectedRowKeys.value],
    selectedRows: [...selectedRows.value]
  };
}

/** 可见性允许布尔或函数；只有显式 false 才隐藏。 */
function resolveActionVisible(
  visible: HynCrudActionConfig['visible'],
  context: HynCrudActionContext<HynCrudRow>
): boolean {
  try {
    return typeof visible === 'function' ? visible(context) : visible !== false;
  } catch (error) {
    console.warn('[HynCrudPage] visible 执行失败，按可见处理', error);
    return true;
  }
}

/** 禁用态允许布尔或函数；只有显式 true 才禁用。 */
function resolveActionDisabled(
  disabled: HynCrudActionConfig['disabled'],
  context: HynCrudActionContext<HynCrudRow>
): boolean {
  try {
    return typeof disabled === 'function' ? disabled(context) : disabled === true;
  } catch (error) {
    console.warn('[HynCrudPage] disabled 执行失败，按可用处理', error);
    return false;
  }
}

/** 排序交给后端，参数遵循 RuoYi 的 `orderByColumn` / `isAsc` 协议。 */
function handleSortChange(payload: HynTableSortChange<HynCrudRow>): void {
  const nextSort = {
    prop: payload.order ? payload.prop : '',
    order: payload.order
  };
  // 通过方法恢复默认排序时也会派发事件，状态没变就不重复请求。
  if (nextSort.prop === sortState.value.prop && nextSort.order === sortState.value.order) {
    return;
  }
  sortState.value = nextSort;
  queryParams.pageNum = 1;
  void getList();
}

/** 搜索区占位文案：优先使用 schema，其次复用 HYN 表单通用文案。 */
function resolveSearchPlaceholder(field: { label: string; placeholder?: string; type?: string }): string {
  if (field.placeholder) {
    return t(field.placeholder);
  }
  const label = t(field.label);
  return field.type === 'select' || field.type === 'date'
    ? t('app.hynForm.selectPlaceholder', { label })
    : t('app.hynForm.inputPlaceholder', { label });
}

/** 搜索按钮和回车：回到第一页并重新请求列表。 */
function handleQuery(): void {
  queryParams.pageNum = 1;
  void getList();
}

/** 重置搜索条件、分页和排序，再重新查询。 */
function resetQuery(): void {
  queryFormRef.value?.resetFields();
  (props.schema.search ?? []).forEach(field => {
    queryParams[field.prop] = field.defaultValue ?? '';
    if (field.type === 'dateRange') {
      rangeValues[field.prop] = ['', ''];
    }
  });
  queryParams.pageNum = 1;
  // 表头箭头和请求参数必须一起恢复：有默认排序就重新应用，没有才清空。
  const defaultSort = props.schema.defaultSort;
  sortState.value = {
    prop: defaultSort?.prop ?? '',
    order: defaultSort?.order ?? null
  };
  if (defaultSort) {
    crudTableRef.value?.sort(defaultSort.prop, defaultSort.order);
  } else {
    crudTableRef.value?.clearSort();
  }
  void getList();
}

/** 推导标准动作权限；自定义动作必须显式写 permission。 */
function resolveActionPermission(action: HynCrudActionConfig): string | undefined {
  if (action.permission) {
    return action.permission;
  }
  if (action.key === 'detail' && props.schema.detail?.permission) {
    return props.schema.detail.permission;
  }
  const suffix = lookupStandard(standardActionPermissionKeys, action.key);
  if (!suffix) {
    return undefined;
  }
  return props.schema.permissions?.[suffix] ?? `${props.schema.resource.replace(/\//g, ':')}:${suffix}`;
}

/** 默认工具栏：有表单才有新增/编辑，有选择才有编辑/删除。 */
function defaultToolbarActions(): HynCrudActionConfig[] {
  const actions: HynCrudActionConfig[] = [];
  if (hasForm.value) {
    actions.push({ key: 'add' });
  }
  if (selectionEnabled.value) {
    if (hasForm.value) {
      actions.push({ key: 'edit' });
    }
    actions.push({ key: 'delete' });
  }
  actions.push({ key: 'export' });
  return actions;
}

/** 过滤掉当前 schema 无法执行的标准动作，避免出现永远禁用的按钮。 */
const toolbarActions = computed(() =>
  (props.schema.toolbar ?? defaultToolbarActions()).filter(action => {
    if ((action.key === 'add' || action.key === 'edit') && !hasForm.value) {
      return false;
    }
    // 查看需要行数据，只允许出现在行内动作里。
    if (action.key === 'detail') {
      return false;
    }
    if ((action.key === 'edit' || action.key === 'delete') && !selectionEnabled.value) {
      return false;
    }
    return true;
  })
);

/** 去掉当前用户没有权限、或当前上下文不可见的工具栏动作。 */
const visibleToolbarActions = computed(() => {
  const context = buildActionContext();
  return toolbarActions.value.filter(action => {
    if (!resolveActionVisible(action.visible, context)) {
      return false;
    }
    const permission = resolveActionPermission(action);
    // 未配置权限视为不需要权限；显式配置了权限就必须通过校验。
    return permission === undefined || permission === '' || checkPermi([permission]);
  });
});

/** 解析动作文案：自定义文案优先，标准动作回退到多语言默认值。 */
function resolveActionLabel(action: HynCrudActionConfig): string {
  return t(action.label ?? lookupStandard(standardActionLabels, action.key) ?? action.key);
}

/** 解析动作图标：schema 配置优先，标准动作使用内置图标。 */
function resolveActionIcon(action: HynCrudActionConfig): string | Component | undefined {
  return action.icon ?? lookupStandard(standardActionIcons, action.key);
}

/** 解析工具栏按钮的视觉类型；标准动作有默认颜色。 */
function resolveToolbarType(
  action: HynCrudActionConfig
): 'primary' | 'success' | 'warning' | 'danger' | 'info' | '' {
  return action.type ?? lookupStandard(standardActionTypes, action.key) ?? '';
}

/** 工具栏编辑要求正好选中一行，删除要求至少选中一行；显式 disabled 只能加严，不能放宽。 */
function isToolbarActionDisabled(action: HynCrudActionConfig): boolean {
  const context = buildActionContext();
  let defaultDisabled = false;
  if (action.key === 'edit') {
    defaultDisabled = single.value;
  } else if (action.key === 'delete') {
    defaultDisabled = multiple.value;
  }
  if (action.disabled === undefined) {
    return defaultDisabled;
  }
  return defaultDisabled || resolveActionDisabled(action.disabled, context);
}

/** 默认行内动作：有表单才有编辑。 */
function defaultRowActions(): HynCrudActionConfig[] {
  const actions: HynCrudActionConfig[] = [];
  if (hasForm.value) {
    actions.push({ key: 'edit' });
  }
  actions.push({ key: 'delete' });
  return actions;
}

/** 把 schema 动作翻译成 HynTable 行内按钮。 */
const tableRowActions = computed<HynTableAction<HynCrudRow>[]>(() =>
  (props.schema.rowActions ?? defaultRowActions())
    .filter(action => !(action.key === 'edit' && !hasForm.value))
    .map(action => {
      const permission = resolveActionPermission(action);
      return {
        key: action.key,
        label: resolveActionLabel(action),
        icon: resolveActionIcon(action) ?? MoreFilled,
        type: action.type ?? lookupStandard(standardActionTypes, action.key),
        permissions: permission ? [permission] : undefined,
        visible:
          action.visible === undefined
            ? undefined
            : (row: HynCrudRow) => resolveActionVisible(action.visible, buildActionContext(row)),
        disabled:
          action.disabled === undefined
            ? undefined
            : (row: HynCrudRow) => resolveActionDisabled(action.disabled, buildActionContext(row)),
        onClick: (row: HynCrudRow) => handleRowAction(action.key, row)
      };
    })
);

/** 本地参数错误直接提示；网络错误由请求拦截器统一提示。 */
function reportLocalError(error: unknown): void {
  if (error instanceof ResourceApiValidationError) {
    modal.msgError(error.message);
  }
}

/** 自定义动作优先走 schema 处理函数，未注册时向调用页面抛事件。 */
async function runCustomAction(key: string, row?: HynCrudRow): Promise<void> {
  const payload: HynCrudActionPayload = {
    key,
    row,
    selectedRowKeys: [...selectedRowKeys.value],
    selectedRows: buildActionContext(row).selectedRows,
    refresh: getList,
    clearSelection: resetSelection
  };
  const handler = props.schema.handlers?.[key];
  if (handler) {
    try {
      await handler(payload);
    } catch (error) {
      // 自定义动作失败必须给用户反馈，不能只留下一条控制台日志。
      console.error(`[HynCrudPage] 动作 ${key} 执行失败`, error);
      modal.msgError(t('app.crud.actionFailed'));
    }
    return;
  }
  try {
    emit('action', payload);
  } catch (error) {
    // 同步抛错时兜底；wrapper 里的异步错误由 wrapper 自己处理。
    console.error(`[HynCrudPage] 动作 ${key} 未处理或执行失败`, error);
    modal.msgError(t('app.crud.actionFailed'));
  }
}

/** 分发工具栏动作：标准动作走内置流程，其余交给自定义处理函数。 */
async function handleToolbarAction(action: HynCrudActionConfig): Promise<void> {
  switch (action.key) {
    case 'add':
      openCreate();
      return;
    case 'edit':
      await openEdit(ids.value[0]);
      return;
    case 'delete':
      await handleDelete([...ids.value]);
      return;
    case 'export':
      await handleExport();
      return;
    default:
      await runCustomAction(action.key);
  }
}

/** 分发行内动作：标准动作针对当前行执行，其余连同行数据抛给处理函数。 */
async function handleRowAction(key: string, row: HynCrudRow): Promise<void> {
  switch (key) {
    case 'edit':
      await openEdit(row[props.schema.rowKey]);
      return;
    case 'delete':
      await handleDelete([row[props.schema.rowKey]]);
      return;
    case 'export':
      await handleExport();
      return;
    case 'detail':
      await openDetail(row);
      return;
    default:
      await runCustomAction(key, row);
  }
}

/** 查看弹窗的显隐和标题复用通用弹窗状态，数据单独存放。 */
const { dialog: detailDialog, dialogLoading: detailLoading, openDialog: openDetailDialog } = useDialogState();
/** 查看弹窗的原始行和详情数据；fetch 后 data 替换为完整对象，row 保留列表行。 */
const detailData = reactive<{ row?: HynCrudRow; data?: HynCrudRow }>({
  row: undefined,
  data: undefined
});
/** 查看详情请求序号，避免迟到的详情响应覆盖后打开的弹窗。 */
let detailRequestId = 0;

/** 查看内容形态；显式 descriptions 优先，其余情况有表单就用表单。 */
const detailMode = computed<HynCrudDetailMode>(() => {
  if (props.schema.detail?.mode === 'descriptions') {
    return 'descriptions';
  }
  return hasForm.value ? 'form' : 'descriptions';
});

/** 查看弹窗是否用禁用表单展示；wrapper 的 #detail 插槽优先级最高。 */
const detailFormVisible = computed(() => !hasDetailSlot.value && detailMode.value === 'form');

/** 查看弹窗是否用描述列表展示。 */
const detailDescriptionsVisible = computed(() => !hasDetailSlot.value && detailMode.value === 'descriptions');

/** 查看弹窗列数；表单模式跟随 form，描述列表默认单列。 */
const detailDialogColumns = computed<1 | 2>(() => {
  if (detailFormVisible.value) {
    return props.schema.detail?.columns ?? props.schema.form?.columns ?? 2;
  }
  return props.schema.detail?.columns ?? 1;
});

/** 查看弹窗宽度；表单模式跟随 form.width，描述列表默认 700px。 */
const detailDialogWidth = computed<string | undefined>(() => {
  if (detailFormVisible.value) {
    return props.schema.detail?.width ?? props.schema.form?.width;
  }
  return props.schema.detail?.width ?? '700px';
});

/** 描述列表字段：显式配置优先，否则复用表格列的可读投影。 */
const detailFields = computed<HynCrudDetailField<HynCrudRow>[]>(() => {
  if (props.schema.detail?.fields?.length) {
    return props.schema.detail.fields;
  }
  return (props.schema.columns ?? [])
    .filter(column => column.type !== 'index')
    .map(
      (column): HynCrudDetailField<HynCrudRow> => ({
        prop: column.prop,
        label: column.label,
        dict: column.dict,
        type: column.type === 'date' ? 'date' : 'text',
        dateFormat: column.dateFormat,
        formatter: column.formatter
      })
    );
});

/** 打开查看弹窗；fetch 时按主键查询完整详情。 */
async function openDetail(row: HynCrudRow): Promise<void> {
  const rawId = row[props.schema.rowKey];
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const shouldFetch = props.schema.detail?.fetch === true;
  if (shouldFetch && (id === undefined || id === null || id === '')) {
    modal.msgWarning(t('app.crud.invalidRowKey'));
    return;
  }
  const requestId = ++detailRequestId;
  const configuredTitle = props.schema.detail?.title;
  detailData.row = row;
  detailData.data = row;
  openDetailDialog(
    configuredTitle ? t(configuredTitle) : t('app.crud.detailTitle', { title: t(props.schema.title) })
  );
  if (!shouldFetch) {
    return;
  }
  detailLoading.value = true;
  try {
    const res = await api.get<HynCrudRow>(id);
    if (requestId !== detailRequestId || !detailDialog.visible) {
      return;
    }
    // 详情接口约定返回完整对象，直接替换摘要行；不要在这里做增量合并。
    detailData.data = res.data ?? row;
  } catch (error) {
    // 请求层负责网络错误提示；主键等本地参数错误在这里给出。
    reportLocalError(error);
  } finally {
    if (requestId === detailRequestId) {
      detailLoading.value = false;
    }
  }
}

/** 关闭后清掉上一行的数据，避免下次打开闪一下旧内容。 */
function handleDetailClosed(): void {
  // 关闭动画结束前用户可能已经重新打开弹窗，此时不能清掉新一轮的详情状态。
  if (detailDialog.visible) {
    return;
  }
  detailRequestId += 1;
  detailLoading.value = false;
  detailData.row = undefined;
  detailData.data = undefined;
}

/** 编辑详情请求序号，避免慢响应覆盖后打开的弹窗。 */
let editRequestId = 0;

/** 弹窗标题优先使用 schema 专用 key，其次用通用“新增/编辑 + 页面标题”。 */
function resolveFormTitle(kind: 'add' | 'edit'): string {
  const configured = kind === 'add' ? props.schema.form?.addTitle : props.schema.form?.editTitle;
  if (configured) {
    return t(configured);
  }
  return t(kind === 'add' ? 'app.crud.addTitle' : 'app.crud.editTitle', { title: t(props.schema.title) });
}

/** 打开新增弹窗，表单模型由 schema 初始值重置。 */
function openCreate(): void {
  if (!hasForm.value) {
    return;
  }
  editRequestId += 1;
  openDialog(resolveFormTitle('add'));
}

/** 打开编辑弹窗；详情接口负责补齐列表未返回的字段。 */
async function openEdit(id?: string | number): Promise<void> {
  if (!hasForm.value) {
    return;
  }
  if (id === undefined || id === null || id === '') {
    modal.msgWarning(t('app.crud.selectFirst'));
    return;
  }
  const requestId = ++editRequestId;
  openDialog(resolveFormTitle('edit'));
  try {
    await withDialogLoading(async () => {
      const res = await api.get<HynCrudRow>(id);
      if (requestId !== editRequestId || !dialog.visible) {
        return;
      }
      Object.assign(form.value, res.data ?? {});
    });
  } catch (error) {
    reportLocalError(error);
    // 只关闭仍然对应当前请求的弹窗，避免迟到的失败响应关掉新打开的弹窗。
    if (requestId === editRequestId) {
      closeDialog();
    }
  }
}

/** 提交新增或修改；主键存在时走更新。 */
async function submitForm(): Promise<void> {
  const recordId = form.value[props.schema.rowKey];
  try {
    await withDialogLoading(async () => {
      if (recordId !== undefined && recordId !== null && recordId !== '') {
        await api.update({ ...form.value });
      } else {
        await api.add({ ...form.value });
      }
    });
  } catch (error) {
    reportLocalError(error);
    return;
  }
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
}

/** 删除选中或指定主键，成功后清空选择并刷新列表。 */
async function handleDelete(targetIds: Array<string | number>): Promise<void> {
  if (targetIds.length === 0) {
    modal.msgWarning(t('app.crud.selectFirst'));
    return;
  }
  try {
    await modal.confirm(t('app.crud.deleteConfirm', { count: targetIds.length }));
  } catch {
    return;
  }
  try {
    await api.remove(targetIds);
  } catch (error) {
    reportLocalError(error);
    return;
  }
  modal.msgSuccess(t('app.common.success'));
  resetSelection();
  await getList();
}

/** 导出当前查询结果，文件名由 schema 决定。 */
async function handleExport(): Promise<void> {
  const fileName = props.schema.exportFileName ?? `${props.schema.code}_${Date.now()}.xlsx`;
  try {
    await api.export(buildListParams(), fileName);
  } catch {
    // 下载失败的错误提示由请求层处理。
  }
}

onMounted(() => {
  void getList();
});

defineExpose({
  refresh: getList,
  openCreate,
  openEdit,
  openDetail,
  selectedRowKeys
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
