<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Display</span>
        <h1>HynTable</h1>
        <p>
          面向大数据平铺列表、用户/角色选择器、日志和审计表。它不是为了替换所有 Element Plus Table，
          而是在客户可感知的大数据场景里稳定 DOM 数量和离场成本。
        </p>
        <div class="hyn-doc-pill-row">
          <span>虚拟滚动</span>
          <span>轻量列配置</span>
          <span>选择器友好</span>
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
        <h2>运行示例</h2>
        <p>示例数据很少，但组件路径和大数据表一致。真实大数据时 DOM 行数仍由视口决定。</p>
      </div>
      <div class="hyn-doc-demo-frame">
        <hyn-table :rows="tableRows" :columns="tableColumns" :row-key="getDemoRowKey" empty-text="暂无组件数据">
          <template #type="{ row }">
            <span class="hyn-doc-status" :class="row.type === '核心' ? 'is-success' : 'is-info'">{{ row.type }}</span>
          </template>
        </hyn-table>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2>基础用法</h2>
        <p>业务页声明 rows、columns 和 row-key，复杂单元格通过 slot 实现。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>使用建议</h2>
          <p>高频切换、大数据、选择器弹窗、日志审计页优先使用 HynTable。普通小数据 CRUD 可以继续用 Element Plus Table。</p>
        </article>
        <div class="hyn-doc-code">
          <div class="hyn-doc-code__bar">Vue Template</div>
          <pre><code>{{ tableTemplateExample }}</code></pre>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2>字段说明</h2>
        <p>当前 HynTable 保持最小可用 API，后续排序、筛选、列配置会在 HYN 内统一扩展。</p>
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
        <span class="hyn-doc-kicker">Comparison</span>
        <h2>相比 Element Plus Table</h2>
        <p>HynTable 的价值在于高数据量和高频交互，不应为了“统一”替换低风险稳定页面。</p>
      </div>
      <div class="hyn-doc-grid">
        <article v-for="item in comparisons" :key="item.title" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.kind }}</span>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynTableDoc" lang="ts">
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import { Delete, Edit } from '@element-plus/icons-vue';

interface DemoTableRow {
  id: number;
  name: string;
  type: '核心' | '过渡';
  scenario: string;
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

interface ComparisonItem {
  kind: string;
  title: string;
  description: string;
}

const metrics: DocMetric[] = [
  { label: 'DOM 成本', value: '稳定', note: '行数增长不线性增加 DOM。' },
  { label: '渲染方式', value: 'Virtual', note: '基于 TanStack Virtual。' },
  { label: '适用场景', value: '大数据', note: '选择器、日志、审计、用户列表。' }
];

const tableRows = ref<DemoTableRow[]>(
  Array.from({ length: 72 }, (_, index) => ({
    id: index + 1,
    name: index % 2 === 0 ? 'HYN 表格底座' : 'Element Plus 保留场景',
    type: index % 2 === 0 ? '核心' : '过渡',
    scenario: index % 2 === 0 ? '大数据、选择器、日志、审计' : '小数据 CRUD、基础控件、历史稳定页面'
  }))
);

const tableColumns: HynTableColumn<DemoTableRow>[] = [
  { key: 'id', title: '编号', field: 'id', width: 90, align: 'center' },
  { key: 'name', title: '组件路线', field: 'name', minWidth: 180 },
  { key: 'type', title: '定位', field: 'type', width: 120, align: 'center', slot: 'type' },
  { key: 'scenario', title: '适用场景', field: 'scenario', minWidth: 280 },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:user:edit'], onClick: row => handleDemoAction(row) },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['system:user:remove'],
        onClick: row => handleDemoAction(row)
      }
    ]
  }
];

const tableApiRows: DocApiRow[] = [
  { name: 'rows', type: 'TRow[]', description: '表格原始行数组。大数据时 DOM 仍只渲染视口附近行。' },
  { name: 'columns', type: 'HynTableColumn[]', description: '列配置，包含 key、title、field、width、slot 等。' },
  { name: 'columns[].width', type: 'number', description: '固定列宽，对齐 el-table-column width。' },
  { name: 'columns[].minWidth', type: 'number', description: '最小列宽，默认 fit 时参与剩余宽度分配；总最小宽度超过容器才出现横向滚动。' },
  { name: 'columns[].actions', type: 'HynTableAction[]', description: '推荐的标准操作区配置，组件内置 Element Plus Tooltip/Button 和权限判断。' },
  { name: 'columns[].actionCount', type: 'number', description: '操作列按钮数量，HYN 自动计算列宽，避免页面手写固定宽度。' },
  { name: 'rowKey', type: '(row) => string | number', description: '返回稳定行主键，用于虚拟行复用和选择状态。' },
  { name: 'rowDisabled', type: '(row) => boolean', description: '禁用行选择，全选会跳过禁用行，适合实体选择中不可选状态。' },
  { name: 'fit', type: 'boolean', description: '默认开启，列宽计算对齐 Element Plus Table；关闭后按列宽总和渲染。' },
  { name: 'currentRowKey', type: 'string | number | null', description: '当前业务上下文行高亮，例如字典类型点击后高亮当前字典。' },
  { name: 'loading', type: 'boolean', description: '加载态。' },
  { name: 'emptyText', type: 'string', description: '空数据文本。' },
  { name: 'rowHeight', type: 'number', description: '虚拟行预估高度，默认与视觉行高保持一致。' },
  { name: 'overscan', type: 'number', description: '视口外额外渲染行数，越大滚动越稳但 DOM 越多。' }
];

const comparisons: ComparisonItem[] = [
  { kind: 'Performance', title: '大数据更稳', description: 'HynTable 不随总行数线性创建 DOM，适合客户可感知的大表。' },
  { kind: 'Visual', title: '继承 Element 视觉协议', description: '字体、行高、hover、checkbox、tooltip 和列宽计算必须对齐 el-table.data-table。' },
  { kind: 'Maintainability', title: '业务更轻', description: '业务页只维护列配置和 slot，复杂表格能力沉淀到 HYN。' },
  { kind: 'Boundary', title: '不盲目替换', description: '小数据 CRUD、历史稳定页面、Element Plus 复杂特性依赖页面可以继续保留。' }
];

const tableTemplateExample = `<hyn-table
  :rows="userRows"
  :columns="userColumns"
  :row-key="row => row.userId"
  :loading="loading"
  empty-text="暂无用户数据"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-table>

const userColumns = computed<HynTableColumn<UserVO>[]>(() => [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 160 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:user:edit'], onClick: handleUpdate },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:user:remove'], onClick: handleDelete }
    ]
  }
]);`;

const getDemoRowKey = (row: DemoTableRow): HynTableKey => {
  return row.id;
};

/** 文档演示操作只保留点击闭环，真实业务页在 onClick 中调用弹窗或接口。 */
const handleDemoAction = (_row: DemoTableRow): void => {};
</script>
