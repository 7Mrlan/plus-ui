<template>
  <div class="p-2 app-container hyn-component-doc-page">
    <section class="doc-hero">
      <div class="doc-hero__copy">
        <span class="doc-kicker">HYN Component System</span>
        <h1>公司级高性能表格组件</h1>
        <p>
          HYN 表格体系用于承接客户可感知性能要求：大数据列表、树表、选择器和未来复杂表格都优先走公司封装，
          小数据和基础控件继续复用 Element Plus。
        </p>
        <div class="doc-hero__actions">
          <a href="https://tanstack.com/virtual/latest/docs/introduction" target="_blank" rel="noreferrer">TanStack Virtual</a>
          <a href="https://vuejs.org/guide/best-practices/performance.html" target="_blank" rel="noreferrer">Vue Performance</a>
          <a href="https://element-plus.org/en-US/component/table-v2.html" target="_blank" rel="noreferrer">Element Plus Table V2</a>
        </div>
      </div>
      <div class="doc-hero__metrics" aria-label="性能指标">
        <div v-for="metric in metrics" :key="metric.label" class="metric-tile">
          <strong>{{ metric.value }}</strong>
          <span>{{ metric.label }}</span>
        </div>
      </div>
    </section>

    <section class="doc-grid">
      <article v-for="component in components" :key="component.name" class="doc-panel">
        <span class="doc-kicker">{{ component.tag }}</span>
        <h2>{{ component.name }}</h2>
        <p>{{ component.description }}</p>
        <ul>
          <li v-for="item in component.points" :key="item">{{ item }}</li>
        </ul>
      </article>
    </section>

    <section class="doc-section">
      <div class="section-heading">
        <span class="doc-kicker">Live Sample</span>
        <h2>HynVirtualTreeTable</h2>
        <button class="doc-action" type="button" @click="handleToggleTreeRows">{{ expandToggleText }}</button>
      </div>
      <div class="demo-frame">
        <hyn-virtual-tree-table
          :rows="visibleRows"
          :columns="treeColumns"
          :busy="expanding"
          :busy-text="expandBusyText"
          :progress="expandProgress"
          empty-text="暂无组织数据"
          @toggle-row="toggleRow"
        >
          <template #status="{ row }">
            <span class="status-pill" :class="row.status === '启用' ? 'is-success' : 'is-muted'">{{ row.status }}</span>
          </template>
        </hyn-virtual-tree-table>
      </div>
    </section>

    <section class="doc-section">
      <div class="section-heading">
        <span class="doc-kicker">Table Sample</span>
        <h2>HynTable 对比 Element Plus Table</h2>
      </div>
      <div class="comparison-layout">
        <div class="comparison-copy">
          <p>
            HynTable 不是为了替代所有 Element Plus Table，而是把大数据和高频交互场景里的 DOM 压力移出业务页。
            业务代码只关心列、行 key、slot 和选择事件，滚动窗口由 TanStack Virtual 维护。
          </p>
          <ul>
            <li>DOM 行数随视口变化，不随总数据量线性增长。</li>
            <li>操作列使用轻量 sticky，减少固定列布局成本。</li>
            <li>选择器、日志、审计、用户列表可逐步迁移，不影响低风险页面。</li>
          </ul>
        </div>
        <div class="table-demo">
          <hyn-table :rows="tableRows" :columns="tableColumns" :row-key="getDemoRowKey" empty-text="暂无组件数据">
            <template #type="{ row }">
              <span class="status-pill" :class="row.type === '核心' ? 'is-success' : 'is-info'">{{ row.type }}</span>
            </template>
          </hyn-table>
        </div>
      </div>
    </section>

    <section class="doc-section">
      <div class="section-heading">
        <span class="doc-kicker">Roadmap</span>
        <h2>后续技术引入边界</h2>
      </div>
      <div class="roadmap">
        <div v-for="item in roadmap" :key="item.name" class="roadmap-item">
          <strong>{{ item.name }}</strong>
          <span>{{ item.reason }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup name="HynComponentDoc" lang="ts">
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import HynVirtualTreeTable from '@/components/HynVirtualTreeTable/index.vue';
import type { HynVirtualTreeTableColumn } from '@/components/HynVirtualTreeTable/types';
import { useHynVirtualTreeTable } from '@/hooks/table/useHynVirtualTreeTable';

interface DemoTreeRow {
  id: number;
  parentId: number;
  name: string;
  owner: string;
  status: '启用' | '停用';
}

interface DemoTableRow {
  id: number;
  name: string;
  type: '核心' | '过渡';
  scenario: string;
}

const metrics = [
  { label: '虚拟树表节点 smoke', value: '5050+' },
  { label: '真实 DOM 行', value: '≈23' },
  { label: '统一前缀', value: 'hyn-' }
];

const components = [
  {
    name: 'HynTable',
    tag: '<hyn-table>',
    description: '面向大数据平铺列表、选择器、日志和审计表的轻量虚拟表格。',
    points: ['只渲染视口附近行', '支持列 slot 与选择事件', '适合逐步替换高频大表']
  },
  {
    name: 'HynVirtualTreeTable',
    tag: '<hyn-virtual-tree-table>',
    description: '面向部门、组织、区域、分类、权限等树形数据的高性能虚拟树表。',
    points: ['展开状态由 Set 维护', '可见行由纯函数扁平化', '默认展开一级，避免深度全展开阻塞']
  },
  {
    name: 'useHynVirtualTreeTable',
    tag: 'hook',
    description: '沉淀树索引、展开、收起、分帧批量展开和取消任务，业务页不再手写树算法。',
    points: ['树索引复用', '展开任务可取消', '离场时清理成本低']
  }
];

const treeRows = ref<DemoTreeRow[]>([
  { id: 1, parentId: 0, name: '总部组织', owner: '平台组', status: '启用' },
  { id: 11, parentId: 1, name: '研发中心', owner: '前端组', status: '启用' },
  { id: 12, parentId: 1, name: '交付中心', owner: '交付组', status: '启用' },
  { id: 111, parentId: 11, name: '组件平台', owner: '体验组', status: '启用' },
  { id: 112, parentId: 11, name: '性能治理', owner: '架构组', status: '启用' },
  { id: 2, parentId: 0, name: '区域组织', owner: '运营组', status: '启用' },
  { id: 21, parentId: 2, name: '华东区域', owner: '区域一组', status: '启用' },
  { id: 22, parentId: 2, name: '历史归档', owner: '数据组', status: '停用' }
]);

const treeColumns: HynVirtualTreeTableColumn<DemoTreeRow>[] = [
  { key: 'name', title: '组织名称', field: 'name', minWidth: 260, tree: true },
  { key: 'owner', title: '负责人', field: 'owner', width: 160, align: 'center' },
  { key: 'status', title: '状态', field: 'status', width: 120, align: 'center', slot: 'status' }
];

const {
  expanding,
  expandProgress,
  visibleRows,
  rootLevelExpanded,
  expandBusyText,
  toggleRow,
  toggleRootLevel
} = useHynVirtualTreeTable<DemoTreeRow>(treeRows, {
  getRowKey: row => row.id,
  getParentKey: row => row.parentId,
  batchSize: 16
});

const tableRows = ref<DemoTableRow[]>(
  Array.from({ length: 36 }, (_, index) => ({
    id: index + 1,
    name: index % 2 === 0 ? 'HYN 表格底座' : 'Element Plus 保留场景',
    type: index % 2 === 0 ? '核心' : '过渡',
    scenario: index % 2 === 0 ? '大数据、树表、选择器、日志' : '小数据 CRUD、基础控件、历史稳定页面'
  }))
);

const tableColumns: HynTableColumn<DemoTableRow>[] = [
  { key: 'id', title: '编号', field: 'id', width: 90, align: 'center' },
  { key: 'name', title: '组件路线', field: 'name', minWidth: 180 },
  { key: 'type', title: '定位', field: 'type', width: 120, align: 'center', slot: 'type' },
  { key: 'scenario', title: '适用场景', field: 'scenario', minWidth: 280 }
];

const roadmap = [
  { name: 'TanStack Table', reason: '当 HynTable 需要排序、筛选、列配置和服务端 row model 时引入。' },
  { name: 'Reka UI', reason: '当弹窗、Popover、Tabs、Tooltip 需要统一可访问性底座时引入。' },
  { name: 'FormKit / VeeValidate + Zod', reason: '当 Swagger 生成复杂 schema 表单成为主线后再决策。' },
  { name: 'AG Grid', reason: '仅在 Excel 级复杂表格需求出现并确认授权后评估。' }
];

const expandToggleText = computed(() => (rootLevelExpanded.value ? '收起全部' : '展开一级'));

const handleToggleTreeRows = (): void => {
  void toggleRootLevel();
};

const getDemoRowKey = (row: DemoTableRow): HynTableKey => {
  return row.id;
};
</script>

<style lang="scss" scoped>
.hyn-component-doc-page {
  --doc-ink: #172033;
  --doc-muted: #64748b;
  --doc-panel: var(--el-bg-color);
  --doc-line: var(--app-surface-border);
  display: flex;
  min-height: 100%;
  flex-direction: column;
  gap: 16px;
  color: var(--doc-ink);
}

.doc-hero,
.doc-panel,
.doc-section {
  border: 1px solid var(--doc-line);
  border-radius: var(--app-radius-lg);
  background: var(--doc-panel);
  box-shadow: var(--app-shadow-card);
}

.doc-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.6fr);
  gap: 20px;
  padding: 28px;
  overflow: hidden;
}

.doc-hero__copy h1,
.section-heading h2,
.doc-panel h2 {
  margin: 0;
  color: var(--app-text-title);
  letter-spacing: 0;
}

.doc-hero__copy h1 {
  margin-top: 8px;
  font-size: 32px;
  line-height: 1.2;
}

.doc-hero__copy p,
.comparison-copy p,
.doc-panel p,
.roadmap-item span {
  color: var(--doc-muted);
  line-height: 1.7;
}

.doc-kicker {
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

.doc-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.doc-hero__actions a,
.doc-action {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  padding: 0 12px;
  border: 1px solid var(--doc-line);
  border-radius: var(--app-radius-base);
  background: var(--app-surface-muted);
  color: var(--app-text-title);
  font-size: 13px;
  text-decoration: none;
  transition:
    border-color 0.16s ease,
    color 0.16s ease,
    transform 0.16s ease;
}

.doc-hero__actions a:hover,
.doc-action:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  transform: translateY(-1px);
}

.doc-hero__metrics {
  display: grid;
  gap: 10px;
}

.metric-tile {
  display: flex;
  min-height: 84px;
  flex-direction: column;
  justify-content: center;
  padding: 16px;
  border: 1px solid var(--doc-line);
  border-radius: var(--app-radius-base);
  background: var(--app-surface-muted);
}

.metric-tile strong {
  color: var(--el-color-primary);
  font-size: 28px;
}

.metric-tile span {
  color: var(--doc-muted);
  font-size: 13px;
}

.doc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.doc-panel {
  padding: 20px;
  animation: panel-rise 0.36s ease both;
}

.doc-panel ul,
.comparison-copy ul {
  margin: 14px 0 0;
  padding-left: 18px;
  color: var(--doc-muted);
  line-height: 1.8;
}

.doc-section {
  padding: 20px;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.demo-frame,
.table-demo {
  height: 340px;
  min-height: 0;
}

.comparison-layout {
  display: grid;
  grid-template-columns: minmax(260px, 0.45fr) minmax(0, 0.55fr);
  gap: 16px;
  align-items: stretch;
}

.comparison-copy {
  padding: 18px;
  border: 1px solid var(--doc-line);
  border-radius: var(--app-radius-base);
  background: var(--app-surface-muted);
}

.status-pill {
  display: inline-flex;
  min-width: 48px;
  justify-content: center;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.status-pill.is-success {
  background: #dcfce7;
  color: #166534;
}

.status-pill.is-info {
  background: #dbeafe;
  color: #1d4ed8;
}

.status-pill.is-muted {
  background: #f1f5f9;
  color: #64748b;
}

.roadmap {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.roadmap-item {
  display: flex;
  min-height: 120px;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--doc-line);
  border-radius: var(--app-radius-base);
  background: var(--app-surface-muted);
}

.roadmap-item strong {
  color: var(--app-text-title);
}

html.dark .hyn-component-doc-page {
  --doc-ink: var(--app-text-title);
  --doc-muted: var(--el-text-color-secondary);
}

html.dark .status-pill.is-success {
  background: rgba(34, 197, 94, 0.14);
  color: #86efac;
}

html.dark .status-pill.is-info {
  background: rgba(59, 130, 246, 0.16);
  color: #93c5fd;
}

html.dark .status-pill.is-muted {
  background: rgba(148, 163, 184, 0.16);
  color: #cbd5e1;
}

@keyframes panel-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1100px) {
  .doc-hero,
  .comparison-layout {
    grid-template-columns: 1fr;
  }

  .doc-grid,
  .roadmap {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .doc-hero {
    padding: 20px;
  }

  .doc-hero__copy h1 {
    font-size: 26px;
  }

  .doc-grid,
  .roadmap {
    grid-template-columns: 1fr;
  }

  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
