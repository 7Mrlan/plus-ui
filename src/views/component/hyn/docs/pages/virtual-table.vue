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
          <h2>大数据平铺表示例</h2>
          <p>示例保留 1000 行数据，DOM 行数由视口和 overscan 决定，不随总行数线性增长。</p>
        </div>
        <el-segmented v-model="demoSize" :options="demoSizeOptions" @change="handleDemoSizeChange" />
      </div>
      <div class="hyn-doc-demo-frame">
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
        <h2>基础用法</h2>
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
        <div class="hyn-doc-code">
          <div class="hyn-doc-code__bar">Vue Template</div>
          <pre><code>{{ virtualTableTemplateExample }}</code></pre>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2>字段说明</h2>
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

const demoSizeOptions = [100, 1000, 5000];
const demoSize = ref(1000);
const selectedRowKeys = ref<HynVirtualTableKey[]>([]);
const tableRows = ref<DemoVirtualRow[]>([]);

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
  selection
  empty-text="暂无用户数据"
  @selection-change="handleUserSelectionChange"
/>

const userTableColumns: HynVirtualTableColumn<UserVO>[] = [
  { key: 'userName', title: '用户名称', field: 'userName', minWidth: 180 },
  { key: 'nickName', title: '用户昵称', field: 'nickName', minWidth: 160 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' }
];`;

const getDemoRowKey = (row: DemoVirtualRow): HynVirtualTableKey => {
  return row.id;
};

/** 生成文档示例的大数据行，避免把真实业务接口耦合进组件文档。 */
function createDemoRows(size: number): DemoVirtualRow[] {
  return Array.from({ length: size }, (_, index) => ({
    id: index + 1,
    userName: `演示用户 ${index + 1}`,
    roleName: index % 3 === 0 ? '系统管理员' : '普通角色',
    status: index % 9 === 0 ? '停用' : '正常',
    remark: `第 ${index + 1} 行虚拟表数据，用于验证滚动、tooltip 和操作列视觉。`
  }));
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
