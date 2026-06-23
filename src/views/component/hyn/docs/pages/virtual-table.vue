<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Display</span>
        <h1>HynVirtualTable</h1>
        <p>
          面向大数据平铺列表、授权弹窗、日志和审计表。它只渲染视口附近行，减少大量 DOM 带来的滚动和切换成本；
          视觉上必须继续对齐普通 HynTable。
        </p>
        <div class="hyn-doc-pill-row">
          <span>虚拟滚动</span>
          <span>平铺大数据</span>
          <span>跨页选择</span>
          <span>统一视觉协议</span>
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
      <div class="hyn-doc-section__heading is-row">
        <div>
          <span class="hyn-doc-kicker">Live Sample</span>
          <h2 data-doc-heading>大数据平铺表示例</h2>
          <p>示例保留 1000 行数据，DOM 行数由视口和 overscan 决定，不随总行数线性增长。</p>
        </div>
        <el-segmented v-model="demoSize" :options="demoSizeOptions" @change="handleDemoSizeChange" />
      </div>
      <div class="hyn-doc-demo-frame is-virtual-table-demo">
        <hyn-virtual-table
          v-model:selected-row-keys="selectedRowKeys"
          :rows="tableRows"
          :columns="tableColumns"
          :row-key="getDemoRowKey"
          selection
          empty-text="暂无虚拟表数据"
          @selection-change="handleSelectionChange"
          @select-all-change="handleSelectAllChange"
        >
          <template #status="{ row }">
            <span class="hyn-doc-status" :class="row.status === '正常' ? 'is-success' : 'is-muted'">{{ row.status }}</span>
          </template>
        </hyn-virtual-table>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2 data-doc-heading>基础用法</h2>
        <p>虚拟表沿用旧虚拟列协议 `title/field`，避免和普通 HynTable 的 `label/prop` 混用。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>使用边界</h2>
          <p>
            只有客户可感知的大数据平铺场景才使用 HynVirtualTable。不要把排序、合并单元格、复杂原生 table 能力强塞进虚拟表；
            普通分页 CRUD 默认回到 HynTable。
          </p>
        </article>
        <doc-code-block title="Vue Template" :code="virtualTableTemplateExample" language="vue" />
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>虚拟表标准模板</h2>
        <p>授权弹窗、审计日志、实体候选等大数据平铺场景复制这个模式。</p>
      </div>
      <doc-code-block title="HynVirtualTable template" :code="aiVirtualTableExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Recipes</span>
        <h2 data-doc-heading>性能和交互 recipes</h2>
        <p>虚拟表的列宽、行高、rowKey 必须稳定，否则滚动测量会抖。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article v-for="recipe in virtualRecipes" :key="recipe.title" class="hyn-doc-card">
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
        <p>虚拟表 API 服务性能场景，列宽和行高要稳定，避免滚动时测量抖动。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynVirtualTable API">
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
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>使用边界</h2>
        <p>虚拟表解决大量 DOM 的滚动成本，不是普通表格的万能替代品。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>用于几百行以上平铺列表、授权弹窗、日志审计和实体选择。</li>
            <li>总是提供稳定 `rowKey`，不要用数组索引。</li>
            <li>列宽使用 `width/minWidth`，操作列使用 `actions`。</li>
            <li>大数据切换后调用 expose 的 `measure()` 重新测量。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要把普通分页 CRUD 默认改成虚拟表。</li>
            <li>不要强塞排序、合并单元格、复杂原生 table 能力。</li>
            <li>不要让行高随内容变化，否则虚拟滚动体验会抖。</li>
            <li>不要在页面里手写操作列按钮样式。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynVirtualTableDoc" lang="ts">
import HynVirtualTable from '@/components/HynVirtualTable/index.vue';
import type {
  HynVirtualTableColumn,
  HynVirtualTableKey,
  HynVirtualTableSelectAllChange,
  HynVirtualTableSelectionChange
} from '@/components/HynVirtualTable/types';
import { Delete, Edit } from '@element-plus/icons-vue';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoVirtualRow {
  id: number;
  userName: string;
  roleName: string;
  status: '正常' | '停用';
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

interface VirtualRecipe {
  kind: string;
  focus: string;
  tagClass: string;
  title: string;
  description: string;
  code: string;
}

const demoSizeOptions = [100, 1000, 5000];
const demoSize = ref(1000);
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const tableRows = shallowRef<DemoVirtualRow[]>([]);
const demoRowsCache = new Map<number, DemoVirtualRow[]>();

const metrics: DocMetric[] = [
  { label: '渲染方式', value: 'Virtual', note: '基于 TanStack Virtual，只渲染视口附近行。' },
  { label: '默认行高', value: '48px', note: '必须和普通表、树表的视觉行高保持一致。' },
  { label: '适用场景', value: 'Large', note: '授权弹窗、日志、审计和实体选择等大数据平铺场景。' }
];

const tableColumns: HynVirtualTableColumn<DemoVirtualRow>[] = [
  { key: 'id', title: '编号', field: 'id', width: 90, align: 'center' },
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 180 },
  { key: 'roleName', title: '角色名称', field: 'roleName', minWidth: 180 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'remark', title: '说明', field: 'remark', minWidth: 280 },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:user:edit'], onClick: row => handleDemoAction(row) },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:user:remove'], onClick: row => handleDemoAction(row) }
    ]
  }
];

const tableApiRows: DocApiRow[] = [
  { name: 'rows', type: 'TRow[]', description: '大数据平铺行数据，DOM 渲染量由视口高度和 overscan 决定。' },
  { name: 'columns', type: 'HynVirtualTableColumn<TRow>[]', description: '虚拟表列配置，使用 title、field、width、minWidth、slot、actions。' },
  { name: 'rowKey', type: '(row) => string | number', description: '稳定主键，用于虚拟行复用、选择状态和当前行判断。' },
  { name: 'visibleRowCount', type: 'number', description: '默认可见行数，默认 10；父容器没有固定高度时用它生成稳定 viewport，避免一次渲染全部行。' },
  { name: 'height', type: 'string | number', description: '显式表格高度，传入后优先于 visibleRowCount；需要填满父容器时可传 100%。' },
  { name: 'rowHeight', type: 'number', description: '虚拟行预估高度，默认 48，必须与视觉行高接近。' },
  { name: 'overscan', type: 'number', description: '视口外额外渲染行数，越大滚动越稳但 DOM 越多。' },
  { name: 'selection / multiple', type: 'boolean', description: '开启选择列和多选能力，禁用行通过 rowDisabled 控制。' },
  { name: 'fit', type: 'boolean', description: '默认开启，列宽参与剩余空间分配；关闭后按列宽总和渲染横向滚动。' },
  { name: 'columns[].actions', type: 'HynTableAction<TRow>[]', description: '复用 HYN 统一操作列按钮，不在业务页手写按钮样式。' }
];

const virtualTableTemplateExample = `<hyn-virtual-table
  v-model:selected-row-keys="selectedUserKeys"
  :rows="userRows"
  :columns="userTableColumns"
  :row-key="getUserRowKey"
  :visible-row-count="10"
  selection
  empty-text="暂无用户数据"
  @selection-change="handleUserSelectionChange"
/>

const userTableColumns: HynVirtualTableColumn<UserVO>[] = [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 180 },
  { key: 'nickName', title: '用户昵称', field: 'nickName', minWidth: 160 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' }
];`;

const aiVirtualTableExample = `<hyn-virtual-table
  ref="tableRef"
  v-model:selected-row-keys="selectedUserKeys"
  :rows="userRows"
  :columns="userTableColumns"
  :row-key="getUserRowKey"
  :visible-row-count="10"
  :row-height="48"
  :overscan="12"
  selection
  empty-text="暂无用户数据"
  @selection-change="handleUserSelectionChange"
  @select-all-change="handleSelectAllChange"
/>

const userTableColumns: HynVirtualTableColumn<UserVO>[] = [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 180 },
  { key: 'nickName', title: '用户昵称', field: 'nickName', minWidth: 160 },
  { key: 'phonenumber', title: '手机号码', field: 'phonenumber', minWidth: 150 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  {
    key: 'action',
    title: '操作',
    sticky: 'right',
    align: 'center',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:user:edit'], onClick: handleUpdate }
    ]
  }
];`;

const virtualRecipes: VirtualRecipe[] = [
  {
    kind: 'rowKey',
    focus: 'required',
    tagClass: 'is-mint',
    title: '稳定主键',
    description: '虚拟行复用、选择状态和滚动定位都依赖稳定 key。',
    code: `const getUserRowKey = (row: UserVO): HynVirtualTableKey => {
  return row.userId;
};`
  },
  {
    kind: 'height',
    focus: '10 rows',
    tagClass: 'is-mint',
    title: '稳定 viewport',
    description: '普通场景默认显示 10 行；弹窗、详情或嵌入容器可用 visibleRowCount 或 height 调整。',
    code: `<hyn-virtual-table :visible-row-count="8" :row-height="48" :overscan="12" />`
  },
  {
    kind: 'selection',
    focus: 'controlled',
    tagClass: '',
    title: '受控选择',
    description: '用 selectedRowKeys 保存选择主键，不把选择状态绑死在 DOM 行上。',
    code: `<hyn-virtual-table
  v-model:selected-row-keys="selectedRowKeys"
  selection
  @selection-change="handleSelectionChange"
  @select-all-change="handleSelectAllChange"
/>`
  },
  {
    kind: 'actions',
    focus: 'shared cell',
    tagClass: 'is-amber',
    title: '统一操作列',
    description: '虚拟表操作列同样使用 HYN action cell，保证和普通表格一致。',
    code: `{
  key: 'action',
  title: '操作',
  sticky: 'right',
  align: 'center',
  actions: [
    { key: 'edit', label: '修改', icon: Edit, permissions: ['system:user:edit'], onClick: handleUpdate }
  ]
}`
  }
];

const getDemoRowKey = (row: DemoVirtualRow): HynVirtualTableKey => {
  return row.id;
};

/** 生成文档示例的大数据行，避免把真实业务接口耦合进组件文档。 */
function createDemoRows(size: number): DemoVirtualRow[] {
  const cachedRows = demoRowsCache.get(size);
  if (cachedRows) {
    return cachedRows;
  }
  const rows: DemoVirtualRow[] = Array.from({ length: size }, (_, index): DemoVirtualRow => ({
    id: index + 1,
    userName: `演示用户 ${index + 1}`,
    roleName: index % 3 === 0 ? '系统管理员' : '普通角色',
    status: index % 9 === 0 ? '停用' : '正常',
    remark: `第 ${index + 1} 行虚拟表数据，用于验证滚动、tooltip 和操作列视觉。`
  }));
  demoRowsCache.set(size, rows);
  return rows;
}

/** 切换示例数据量后重置选择，保证演示状态稳定可复现。 */
function handleDemoSizeChange(): void {
  tableRows.value = createDemoRows(Number(demoSize.value));
  selectedRowKeys.value = [];
}

/** 文档示例只保留选择事件闭环，真实业务页可在这里同步按钮状态。 */
function handleSelectionChange(_payload: HynVirtualTableSelectionChange<DemoVirtualRow>): void {}

/** 文档示例只保留全选事件闭环，真实业务页可在这里同步跨页选择状态。 */
function handleSelectAllChange(_payload: HynVirtualTableSelectAllChange<DemoVirtualRow>): void {}

/** 文档示例操作不触发接口，只验证 action cell 的视觉和点击闭环。 */
function handleDemoAction(_row: DemoVirtualRow): void {}

onMounted(() => {
  handleDemoSizeChange();
});
</script>
