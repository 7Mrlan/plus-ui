<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Display</span>
        <h1>HynTable</h1>
        <p>
          面向普通分页 CRUD 的公司级表格入口，底层使用 Element Plus Table。业务页只维护行数据、列配置、slot
          和分页，把文本溢出 tooltip、时间列宽度、操作按钮权限和表格视觉协议沉淀到组件内部。
        </p>
        <div class="hyn-doc-pill-row">
          <span>普通 CRUD</span>
          <span>默认 tooltip</span>
          <span>统一操作列</span>
          <span>Element Plus 内核</span>
        </div>
      </div>
      <div class="hyn-doc-grid">
        <article v-for="metric in metrics" :key="metric.label" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ metric.label }}</span>
          <h2>{{ metric.value }}</h2>
          <p>{{ metric.note }}</p>
        </article>
      </div>
    </header>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Live Sample</span>
        <h2>普通表格示例</h2>
        <p>
          文本列和时间列默认开启真实溢出 tooltip。状态列使用 slot，操作列复用统一按钮尺寸、hover、权限和禁用态。
        </p>
      </div>
      <div class="hyn-doc-demo-frame">
        <hyn-table
          v-model:selected-row-keys="selectedRowKeys"
          :rows="tableRows"
          :columns="tableColumns"
          :row-key="getDemoRowKey"
          selection
          empty-text="暂无组件数据"
          @selection-change="handleSelectionChange"
        >
          <template #status="{ row }">
            <span class="hyn-doc-status" :class="row.status === '启用' ? 'is-success' : 'is-muted'">{{ row.status }}</span>
          </template>
        </hyn-table>
        <p class="hyn-doc-muted">当前已选 {{ selectedRowCount }} 行。</p>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2 data-doc-heading>基础用法</h2>
        <p>普通业务页声明 `HynTableColumn&lt;VO&gt;[]`，复杂展示列用 slot，标准修改/删除按钮放在 `actions`。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>适用边界</h2>
          <p>
            普通分页 CRUD、生成器新页面、少量数据维护页默认使用 HynTable。日志、授权弹窗、几百行以上平铺列表应使用
            HynVirtualTable；树表继续使用 HynVirtualTreeTable。
          </p>
        </article>
        <doc-code-block title="Vue Template" :code="tableTemplateExample" language="vue" />
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>普通 CRUD 表格模板</h2>
        <p>新建普通分页页面直接复制这个模式，分页、搜索、导出仍由页面保持原有闭环。</p>
      </div>
      <doc-code-block title="HynTable standard CRUD" :code="aiTableExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Column Recipes</span>
        <h2 data-doc-heading>列配置 recipes</h2>
        <p>列配置要表达语义，不要回退到页面里堆 `el-table-column` 和 deep 样式。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article v-for="recipe in tableRecipes" :key="recipe.title" class="hyn-doc-card">
          <div class="hyn-doc-tag-row">
            <span class="hyn-doc-tag">{{ recipe.kind }}</span>
            <span class="hyn-doc-tag" :class="recipe.tagClass">{{ recipe.focus }}</span>
          </div>
          <h2>{{ recipe.title }}</h2>
          <p>{{ recipe.description }}</p>
          <doc-code-block :title="recipe.title" :code="recipe.code" />
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>字段说明</h2>
        <p>首期 API 保持小而稳定，优先覆盖普通 CRUD 真实高频用法。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynTable API">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in tableApiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Visual Contract</span>
        <h2 data-doc-heading>表格视觉契约</h2>
        <p>HynTable、HynVirtualTable 和 HynVirtualTreeTable 的用户可见表格体验必须一致。</p>
      </div>
      <div class="hyn-doc-grid">
        <article v-for="item in visualRules" :key="item.title" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.kind }}</span>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>AI 生成规则</h2>
        <p>普通表格迁移时要保留权限、导出、分页、排序、slot 和选择状态，不只替换标签名。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>文本列默认依赖 HYN 溢出 tooltip，不逐列手写 tooltip。</li>
            <li>时间列用 `type: 'date'` 或显式稳定宽度。</li>
            <li>操作列用 `actions`，权限写 `permissions`，禁用态写 `disabled`。</li>
            <li>slot 列如果单行省略，必须有 tooltip 策略。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要新增普通 CRUD 主表裸 `el-table`。</li>
            <li>不要在业务页 deep 覆盖 HYN 表头、行高、固定列背景。</li>
            <li>不要把几千行日志列表硬塞给普通 HynTable。</li>
            <li>不要为了 slot 展示破坏 `.data-table` 的单元格视觉协议。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynTableDoc" lang="ts">
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/HynTable/types';
import { Delete, Edit } from '@element-plus/icons-vue';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoTableRow {
  id: number;
  name: string;
  code: string;
  status: '启用' | '停用';
  createTime: string;
  remark: string;
}

interface DocMetric {
  label: string;
  value: string;
  note: string;
}

interface DocApiRow {
  name: string;
  type: string;
  description: string;
}

interface VisualRule {
  kind: string;
  title: string;
  description: string;
}

interface TableRecipe {
  kind: string;
  focus: string;
  tagClass: string;
  title: string;
  description: string;
  code: string;
}

const selectedRowKeys = ref<HynTableKey[]>([]);
const selectedRowCount = ref(0);

const metrics: DocMetric[] = [
  { label: '默认入口', value: 'CRUD', note: '普通分页列表默认使用，不再手写大量 el-table-column。' },
  { label: 'Tooltip', value: 'Auto', note: '文本列和时间列默认按真实溢出触发 tooltip。' },
  { label: '操作列', value: 'Unified', note: '按钮尺寸、tooltip、权限判断和禁用态统一。' }
];

const tableRows: DemoTableRow[] = [
  {
    id: 1,
    name: '标准岗位维护',
    code: 'POST_ADMIN',
    status: '启用',
    createTime: '2026-06-22 09:30:00',
    remark: '这是一段用于验证文本溢出后才出现 tooltip 的较长备注内容。'
  },
  {
    id: 2,
    name: '普通公告配置',
    code: 'NOTICE_EDITOR',
    status: '启用',
    createTime: '2026-06-20 18:45:12',
    remark: '短备注'
  },
  {
    id: 3,
    name: '历史数据归档',
    code: 'ARCHIVE_VIEWER',
    status: '停用',
    createTime: '2026-05-11 12:00:00',
    remark: '时间列即使被固定宽度截断，也必须保留 tooltip 策略。'
  }
];

const tableColumns: HynTableColumn<DemoTableRow>[] = [
  { key: 'id', label: '编号', prop: 'id', width: 90 },
  { key: 'name', label: '名称', prop: 'name', minWidth: 160 },
  { key: 'code', label: '编码', prop: 'code', minWidth: 150 },
  { key: 'status', label: '状态', prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date' },
  { key: 'remark', label: '备注', prop: 'remark', minWidth: 240 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:post:edit'], onClick: row => handleDemoAction(row) },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        disabled: row => row.status === '停用',
        permissions: ['system:post:remove'],
        onClick: row => handleDemoAction(row)
      }
    ]
  }
];

const tableApiRows: DocApiRow[] = [
  { name: 'rows', type: 'TRow[]', description: '当前页行数据，普通分页由业务页继续配合 pagination 使用。' },
  { name: 'columns', type: 'HynTableColumn<TRow>[]', description: '列配置，使用 label、prop、type、slot、formatter、actions 表达展示逻辑。' },
  { name: 'rowKey', type: '(row) => string | number', description: '稳定行主键，用于选择状态、当前行和 Element Plus reserve-selection。' },
  { name: 'selectedRowKeys', type: 'string[] | number[]', description: '受控选择主键，可通过 v-model:selected-row-keys 使用。' },
  { name: 'showSelection / selection', type: 'boolean', description: '开启复选列，selection 是模板里更短的别名。' },
  { name: 'currentRowKey', type: 'string | number | null', description: '当前业务上下文行高亮。' },
  { name: 'height', type: 'string | number', description: '需要内部滚动时传入固定高度；普通页面可不传。' },
  { name: 'maxHeight', type: 'string | number', description: '需要保持最大高度但不固定空白高度时使用，适合内联编辑表或弹窗表格。' },
  { name: 'defaultSort', type: `{ prop: string; order: 'ascending' | 'descending' | null }`, description: '后端排序列表的默认排序状态，可配合 useTableSortQuery 使用。' },
  { name: 'columns[].type', type: `'text' | 'date' | 'index' | 'actions'`, description: '日期列默认稳定宽度并继承 tooltip，操作列复用统一 action cell。' },
  { name: 'columns[].sortable', type: `boolean | 'custom'`, description: '透传 Element Plus 排序能力；后端排序使用 sortable: custom。' },
  { name: 'columns[].sortOrders', type: 'HynTableSortOrder[]', description: '自定义排序顺序，配合 sortable 使用。' },
  { name: 'columns[].tooltip', type: 'boolean', description: '文本列默认开启；slot 列如需单行省略 tooltip，应显式传 true。' },
  { name: 'actions', type: 'HynTableAction<TRow>[]', description: '可作为 props 追加右侧操作列，也可写在 columns 中。' }
];

const visualRules: VisualRule[] = [
  { kind: 'Row', title: '行高和 hover', description: '普通表、虚拟表、树表必须使用相同字号、行高、hover 和 current row 颜色。' },
  { kind: 'Tooltip', title: '真实溢出', description: '被省略内容必须有 tooltip，未溢出内容不应弹出无意义 tooltip。' },
  { kind: 'Actions', title: '统一按钮', description: '操作列必须复用 HynTableActionCell，按钮尺寸、间距、权限、禁用态一致。' },
  { kind: 'Fixed', title: '固定列背景', description: '横向滚动时固定操作列背景不能透底，边框和阴影必须保持稳定。' },
  { kind: 'Empty', title: '空态和 loading', description: '空数据、loading、分页位置跟现有 data-table 视觉协议一致。' },
  { kind: 'Slot', title: 'slot 不破坏协议', description: '自定义列要继承单元格内边距、单行省略和 tooltip 策略。' }
];

const tableRecipes: TableRecipe[] = [
  {
    kind: 'text',
    focus: 'tooltip',
    tagClass: 'is-mint',
    title: '普通文本列',
    description: '默认单行省略并按真实溢出触发 tooltip。只需要声明 label、prop 和宽度。',
    code: `{ key: 'postName', label: '岗位名称', prop: 'postName', minWidth: 150 }`
  },
  {
    kind: 'date',
    focus: 'stable width',
    tagClass: 'is-mint',
    title: '时间列',
    description: '时间列默认稳定宽度并继承 tooltip，避免截断后没有悬浮提示。',
    code: `{ key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date' }`
  },
  {
    kind: 'slot',
    focus: 'dict',
    tagClass: '',
    title: '字典状态列',
    description: '复杂展示用 slot，但列宽和视觉仍由 HYN 表格协议控制。',
    code: `{ key: 'status', label: '状态', prop: 'status', width: 100, align: 'center', slot: 'status' }

<template #status="{ row }">
  <dict-tag :options="sys_normal_disable" :value="row.status" />
</template>`
  },
  {
    kind: 'actions',
    focus: 'permission',
    tagClass: 'is-amber',
    title: '统一操作列',
    description: '按钮尺寸、tooltip、权限和禁用态由 HYN action cell 统一处理。',
    code: `{
  key: 'action',
  label: '操作',
  align: 'center',
  fixed: 'right',
  actions: [
    { key: 'edit', label: '修改', icon: Edit, permissions: ['system:post:edit'], onClick: handleUpdate },
    { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:post:remove'], disabled: row => row.status === '1', onClick: handleDelete }
  ]
}`
  },
  {
    kind: 'sort',
    focus: 'backend',
    tagClass: '',
    title: '后端排序列',
    description: '后端排序继续使用 custom，不要因为迁移丢掉重置后的默认排序。',
    code: `{ key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date', sortable: 'custom', sortOrders: ['descending', 'ascending', null] }

<hyn-table :default-sort="defaultSort" @sort-change="handleSortChange" />`
  },
  {
    kind: 'selection',
    focus: 'rowKey',
    tagClass: 'is-mint',
    title: '选择列',
    description: '选择状态用主键数组受控，保留跨刷新稳定性。',
    code: `<hyn-table
  v-model:selected-row-keys="selectedRowKeys"
  :rows="postList"
  :columns="postTableColumns"
  :row-key="getPostRowKey"
  selection
  @selection-change="handleSelectionChange"
/>`
  },
  {
    kind: 'fixed',
    focus: 'right',
    tagClass: '',
    title: '固定操作列',
    description: '固定列背景、hover/current 颜色由 HYN 样式保证，页面不要 deep 覆盖。',
    code: `{ key: 'action', label: '操作', align: 'center', fixed: 'right', actions: rowActions }`
  },
  {
    kind: 'height',
    focus: 'scroll',
    tagClass: '',
    title: '弹窗或内联表格高度',
    description: '普通页面不传高度；弹窗或内联编辑表需要稳定滚动边界时传 maxHeight。',
    code: `<hyn-table :rows="rows" :columns="columns" :row-key="getRowKey" max-height="420px" />`
  }
];

const aiTableExample = `<hyn-table
  v-model:selected-row-keys="selectedRowKeys"
  :rows="postList"
  :columns="postTableColumns"
  :row-key="getPostRowKey"
  :loading="loading"
  selection
  empty-text="暂无岗位数据"
  @selection-change="handleSelectionChange"
  @sort-change="handleSortChange"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-table>

const postTableColumns = computed<HynTableColumn<PostVO>[]>(() => [
  { key: 'postCode', label: '岗位编码', prop: 'postCode', minWidth: 150 },
  { key: 'postName', label: '岗位名称', prop: 'postName', minWidth: 150 },
  { key: 'status', label: '状态', prop: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date', sortable: 'custom' },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:post:edit'], onClick: handleUpdate },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:post:remove'], onClick: handleDelete }
    ]
  }
]);`;

const tableTemplateExample = `<hyn-table
  v-model:selected-row-keys="selectedRowKeys"
  :rows="postList"
  :columns="postTableColumns"
  :row-key="getPostRowKey"
  :loading="loading"
  selection
  empty-text="暂无岗位数据"
  @selection-change="handlePostSelectionChange"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-table>

const postTableColumns = computed<HynTableColumn<PostVO>[]>(() => [
  { key: 'postCode', label: '岗位编码', prop: 'postCode', minWidth: 150 },
  { key: 'postName', label: '岗位名称', prop: 'postName', minWidth: 150 },
  { key: 'status', label: '状态', prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date' },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:post:edit'], onClick: handleUpdate },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:post:remove'], onClick: handleDelete }
    ]
  }
]);`;

const getDemoRowKey = (row: DemoTableRow): HynTableKey => {
  return row.id;
};

/** 同步文档示例选择数量，验证 v-model:selected-row-keys 与 selection-change 闭环。 */
function handleSelectionChange(payload: HynTableSelectionChange<DemoTableRow>): void {
  selectedRowCount.value = payload.selectedRowKeys.length;
}

/** 文档示例只保留点击闭环，真实业务页在 onClick 中调用弹窗或接口。 */
function handleDemoAction(_row: DemoTableRow): void {}
</script>
