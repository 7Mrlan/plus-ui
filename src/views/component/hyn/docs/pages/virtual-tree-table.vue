<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Display</span>
        <h1>HynVirtualTreeTable</h1>
        <p>
          面向部门、组织、区域、分类、权限等大树场景。它只渲染视口附近行，展开状态和懒加载状态由
          useHynVirtualTreeTable 管理，避免业务页堆叠树算法和大量 DOM。
        </p>
        <div class="hyn-doc-pill-row">
          <span>虚拟滚动</span>
          <span>树索引</span>
          <span>懒加载</span>
          <span>内部滚动</span>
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
          <h2 data-doc-heading>运行示例</h2>
          <p>展开一级不会创建全量 DOM，真实 DOM 行数仍由视口高度和 overscan 决定。</p>
          <p class="hyn-doc-muted">当前已选 {{ selectedTreeRowCount }} 个可操作节点。</p>
        </div>
        <el-button type="primary" plain :loading="expanding" @click="handleToggleTreeRows">{{ expandToggleText }}</el-button>
      </div>
      <div class="hyn-doc-demo-frame is-virtual-table-demo">
        <hyn-virtual-tree-table
          v-model:selected-row-keys="selectedTreeRowKeys"
          :rows="visibleRows"
          :columns="treeColumns"
          :busy="expanding"
          :busy-text="expandBusyText"
          :progress="expandProgress"
          :row-disabled="isDemoTreeRowDisabled"
          selection
          empty-text="暂无组织数据"
          @selection-change="handleTreeSelectionChange"
          @toggle-row="toggleRow"
        >
          <template #status="{ row }">
            <span class="hyn-doc-status" :class="row.status === '启用' ? 'is-success' : 'is-muted'">{{ row.status }}</span>
          </template>
        </hyn-virtual-tree-table>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2 data-doc-heading>基础用法</h2>
        <p>模板只绑定 hook 返回的可见行，列配置里把树主列标记为 tree: true。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>模板</h2>
          <p>rows 必须是 visibleRows，不要传后端原始数组。toggle-row 通常直接绑定 hook 的 toggleRow。</p>
        </article>
        <doc-code-block title="Vue Template" :code="treeTemplateExample" language="vue" />
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>Hook</h2>
          <p>getRowKey 和 getParentKey 是树索引核心。batchSize 控制批量展开时每帧处理多少根节点。</p>
        </article>
        <doc-code-block title="Composition API" :code="treeHookExample" language="typescript" />
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>树表标准模板</h2>
        <p>部门、组织、权限树表优先复制这个组合：组件只渲染可见行，hook 管树索引和展开状态。</p>
      </div>
      <doc-code-block title="HynVirtualTreeTable + hook" :code="aiTreeExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>组件 API</h2>
        <p>组件 API 保持少而稳定，复杂状态集中在 hook。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynVirtualTreeTable API">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in treeApiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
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
        <p>HynVirtualTreeTable 必须和 HynTable、HynVirtualTable 保持一致的用户可见表格体验。</p>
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
        <span class="hyn-doc-kicker">Lazy Loading</span>
        <h2 data-doc-heading>懒加载配置</h2>
        <p>懒加载解决的是接口传输体和前端内存，不只是减少 DOM。不传 lazy 时保持全量模式。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>启用条件</h2>
          <p>后端必须能返回子节点标记，并提供按父节点查询直接子节点的接口。</p>
          <div class="hyn-doc-pill-row">
            <span>hasChildren</span>
            <span>childCount</span>
            <span>leaf === false</span>
            <span>isParent</span>
          </div>
        </article>
        <doc-code-block title="Lazy Hook" :code="lazyExample" language="typescript" />
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="lazy 配置说明">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in lazyApiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Backend Contract</span>
        <h2 data-doc-heading>后端返回契约</h2>
        <p>全量模式一次性返回所有节点；懒加载模式根接口和子接口分开，子接口只返回当前父节点的直接子节点。</p>
      </div>
      <div class="hyn-doc-two-column is-even">
        <article>
          <h3>全量模式</h3>
          <p class="hyn-doc-muted">适合几百到几千节点。前端通过 deptId / parentId 构建树。</p>
          <doc-code-block title="GET /system/dept/list" :code="fullBackendExample" language="json" />
        </article>
        <article>
          <h3>懒加载模式</h3>
          <p class="hyn-doc-muted">适合几千到几万节点。父节点必须携带 hasChildren 或等价字段。</p>
          <doc-code-block title="GET /system/dept/children?parentId=100" :code="lazyBackendExample" language="json" />
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>树表生成规则</h2>
        <p>树表的关键不是组件标签，而是可见行、稳定父子 key 和懒加载失败状态。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>列表 API 返回数组时优先用 `useHynVirtualTreeTable` 构建可见行。</li>
            <li>树主列必须设置 `tree: true`。</li>
            <li>选择状态用 `v-model:selected-row-keys` 保存主键。</li>
            <li>懒加载必须保留 loading、loaded、error 状态。</li>
            <li>操作列继续使用 `actions`，不要手写按钮样式。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要生成 `el-table tree-props + default-expand-all` 作为默认方案。</li>
            <li>不要用数组索引当 row key 或 parent key。</li>
            <li>不要为树表选择生成最左独立选择列。</li>
            <li>不要默认展开几千节点。</li>
            <li>不要静默吞掉懒加载接口失败。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynVirtualTreeTableDoc" lang="ts">
import type {
  HynVirtualTreeTableColumn,
  HynVirtualTreeTableKey,
  HynVirtualTreeTableSelectionChange
} from '@/components/Hyn/types';
import { useHynVirtualTreeTable } from '@/components/Hyn/composables/useHynVirtualTreeTable';
import { Delete, Edit, Plus } from '@element-plus/icons-vue';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoTreeRow {
  id: number;
  parentId: number;
  name: string;
  owner: string;
  status: '启用' | '停用';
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

interface DocVisualRule {
  kind: string;
  title: string;
  description: string;
}

const metrics: DocMetric[] = [
  { label: '真实 DOM', value: '视口 + overscan', note: '展开节点数量不会线性增加 DOM。' },
  { label: '展开状态', value: 'Set', note: '展开 key 独立维护，离场成本低。' },
  { label: '数据模式', value: 'Full / Lazy', note: '按后端能力选择全量或懒加载。' }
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
const selectedTreeRowKeys = ref<HynVirtualTreeTableKey[]>([]);
const selectedTreeRowCount = computed(() => selectedTreeRowKeys.value.length);

const treeColumns: HynVirtualTreeTableColumn<DemoTreeRow>[] = [
  { key: 'name', title: '组织名称', field: 'name', minWidth: 260, tree: true },
  { key: 'owner', title: '负责人', field: 'owner', width: 160, align: 'center' },
  { key: 'status', title: '状态', field: 'status', width: 120, align: 'center', slot: 'status' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:dept:edit'], onClick: row => handleDemoAction(row) },
      { key: 'add', label: '新增', icon: Plus, permissions: ['system:dept:add'], onClick: row => handleDemoAction(row) },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['system:dept:remove'],
        onClick: row => handleDemoAction(row)
      }
    ]
  }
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

const treeApiRows: DocApiRow[] = [
  { name: 'rows', type: 'HynVirtualTreeTableRow[]', description: 'hook 返回的可见行，不是后端原始数组。' },
  { name: 'columns', type: 'HynVirtualTreeTableColumn[]', description: '列配置，树形主列必须设置 tree: true。' },
  { name: 'columns[].actions', type: 'HynTableAction[]', description: '推荐的标准操作区配置，组件内置 Element Plus Tooltip/Button 和权限判断。' },
  { name: 'columns[].width/minWidth', type: 'number', description: '特殊操作列宽度可显式配置；默认由 actions.length 自动推导。' },
  { name: 'loading', type: 'boolean', description: '首次查询或全表刷新加载态；空数据加载时显示骨架屏。' },
  { name: 'busy', type: 'boolean', description: '批量展开、分帧任务等非接口主加载态。' },
  { name: 'busyText', type: 'string', description: '顶部细进度条旁的任务说明，例如“正在展开一级 60%”。' },
  { name: 'progress', type: 'number', description: '0 到 1 的进度值，用于顶部细进度条。' },
  { name: 'visibleRowCount', type: 'number', description: '默认可见行数，默认 10；父容器没有固定高度时用它生成稳定 viewport，避免展开后一次渲染全部可见行。' },
  { name: 'height', type: 'string | number', description: '显式树表高度，传入后优先于 visibleRowCount；标准 table-panel 可继续由页面壳控制 100% 高度。' },
  { name: 'rowHeight', type: 'number', description: '虚拟行预估高度，默认 48，必须与视觉行高接近。' },
  { name: 'overscan', type: 'number', description: '视口外额外渲染行数，默认 12，越大滚动越稳但 DOM 越多。' },
  { name: 'selectedRowKeys', type: 'string[] | number[]', description: '受控选择主键，可通过 v-model:selected-row-keys 使用；祖先半选态只用于视觉，不写入该数组。' },
  { name: 'selection / multiple', type: 'boolean', description: '开启树列内选择框和多选能力；单选场景传 multiple=false。' },
  { name: 'rowDisabled', type: '(row) => boolean', description: '按业务行禁用选择，禁用行不会参与表头批量选择。' },
  { name: 'selection-change', type: 'event', description: '单行选择变化时触发，返回当前行、选中状态和全部已选主键。' },
  { name: 'select-all-change', type: 'event', description: '多选表头选择变化时触发，只作用于当前可见且未禁用的树行。' },
  { name: 'toggle-row', type: 'event', description: '点击展开按钮时触发，通常直接绑定 hook 的 toggleRow。' }
];

const lazyApiRows: DocApiRow[] = [
  { name: 'lazy', type: 'object | undefined', description: '不传时保持全量模式；传入时启用点击父节点后加载子节点。' },
  { name: 'lazy.hasChildren', type: '(row) => boolean', description: '常映射 hasChildren、childCount > 0、leaf === false。' },
  { name: 'lazy.loadChildren', type: '(row) => Promise<TRow[]>', description: '点击展开时调用，必须返回当前节点的直接子节点数组。' },
  { name: 'loadedKeys', type: 'Set<string>', description: 'hook 内部维护，节点加载成功后记录，避免重复请求同一父节点。' },
  { name: 'loadingKeys', type: 'Set<string>', description: 'hook 内部维护，当前正在加载的节点显示行内转圈状态。' },
  { name: 'loadErrorByKey', type: 'Map<string, string>', description: 'hook 内部维护，加载失败会显示“加载失败”，完整错误在 title 中。' }
];

const visualRules: DocVisualRule[] = [
  { kind: 'Rows', title: '统一行高', description: '普通表、虚拟表和虚拟树表行高、字体、hover、current 背景保持一致。' },
  { kind: 'Actions', title: '统一操作列', description: '树表操作按钮继续复用 HynTableActionCell，不在页面内手写按钮尺寸和 tooltip。' },
  { kind: 'Selection', title: '树列选择', description: '选择框属于树主列，放在展开按钮右侧；选中态由 selectedRowKeys 主键驱动，可见祖先随子节点选中展示半选态。' },
  { kind: 'Fixed', title: '固定列不透底', description: '横向滚动时 sticky 操作列必须有稳定背景，并继承 hover 与选中态。' },
  { kind: 'Tooltip', title: '省略有提示', description: '树主列和普通文本列被省略时要保留 tooltip 策略，未溢出内容不弹无意义提示。' }
];

const expandToggleText = computed(() => (rootLevelExpanded.value ? '收起全部' : '展开一级'));

const treeTemplateExample = `<hyn-virtual-tree-table
  v-model:selected-row-keys="selectedDeptKeys"
  :rows="visibleDeptRows"
  :columns="deptTableColumns"
  :loading="loading && deptList.length === 0"
  :busy="expanding"
  :busy-text="expandBusyText"
  :progress="expandProgress"
  :visible-row-count="10"
  selection
  :multiple="false"
  empty-text="暂无部门数据"
  @toggle-row="handleToggleDeptRow"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-virtual-tree-table>

const deptTableColumns = computed<HynVirtualTreeTableColumn<DeptVO>[]>(() => [
  { key: 'deptName', title: '部门名称', field: 'deptName', minWidth: 280, tree: true },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      { key: 'edit', label: '修改', icon: Edit, permissions: ['system:dept:edit'], onClick: handleUpdate },
      { key: 'add', label: '新增', icon: Plus, permissions: ['system:dept:add'], onClick: handleAdd },
      { key: 'delete', label: '删除', icon: Delete, type: 'danger', permissions: ['system:dept:remove'], onClick: handleDelete }
    ]
  }
]);

const selectedDeptKeys = ref<HynVirtualTreeTableKey[]>([]);`;

const treeHookExample = `const deptList = ref<DeptVO[]>([]);

const {
  expanding,
  expandProgress,
  visibleRows: visibleDeptRows,
  rootLevelExpanded,
  expandBusyText,
  setRows: setDeptRows,
  toggleRow: handleToggleDeptRow,
  toggleRootLevel: handleToggleRootLevel,
  cancelPendingExpand
} = useHynVirtualTreeTable<DeptVO>(deptList, {
  getRowKey: row => row.deptId,
  getParentKey: row => row.parentId,
  batchSize: 64
});`;

const lazyExample = `const {
  visibleRows: visibleDeptRows,
  toggleRow: handleToggleDeptRow
} = useHynVirtualTreeTable<DeptVO>(deptList, {
  getRowKey: row => row.deptId,
  getParentKey: row => row.parentId,
  batchSize: 32,
  lazy: {
    hasChildren: row => row.hasChildren === true,
    loadChildren: async row => {
      const res = await listDeptChildren(row.deptId);
      return res.data;
    }
  }
});`;

const aiTreeExample = `<hyn-virtual-tree-table
  v-model:selected-row-keys="selectedDeptKeys"
  :rows="visibleDeptRows"
  :columns="deptTableColumns"
  :loading="loading && deptList.length === 0"
  :busy="expanding"
  :busy-text="expandBusyText"
  :progress="expandProgress"
  :visible-row-count="10"
  selection
  :multiple="false"
  empty-text="暂无部门数据"
  @toggle-row="handleToggleDeptRow"
>
  <template #status="{ row }">
    <dict-tag :options="sys_normal_disable" :value="row.status" />
  </template>
</hyn-virtual-tree-table>

const {
  expanding,
  expandProgress,
  visibleRows: visibleDeptRows,
  rootLevelExpanded,
  expandBusyText,
  setRows: setDeptRows,
  toggleRow: handleToggleDeptRow,
  toggleRootLevel: handleToggleRootLevel,
  cancelPendingExpand
} = useHynVirtualTreeTable<DeptVO>(deptList, {
  getRowKey: row => row.deptId,
  getParentKey: row => row.parentId,
  batchSize: 64
});

const deptTableColumns = computed<HynVirtualTreeTableColumn<DeptVO>[]>(() => [
  { key: 'deptName', title: '部门名称', field: 'deptName', minWidth: 280, tree: true },
  { key: 'orderNum', title: '排序', field: 'orderNum', width: 100, align: 'center' },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  { key: 'action', title: '操作', sticky: 'right', align: 'center', actions: deptActions }
]);

const selectedDeptKeys = ref<HynVirtualTreeTableKey[]>([]);`;

const fullBackendExample = `[
  {
    "deptId": 100,
    "parentId": 0,
    "deptName": "总部",
    "orderNum": 1,
    "status": "0"
  },
  {
    "deptId": 101,
    "parentId": 100,
    "deptName": "研发中心",
    "orderNum": 1,
    "status": "0"
  }
]`;

const lazyBackendExample = `[
  {
    "deptId": 101,
    "parentId": 100,
    "deptName": "研发中心",
    "hasChildren": true
  },
  {
    "deptId": 102,
    "parentId": 100,
    "deptName": "交付中心",
    "hasChildren": false
  }
]`;

const handleToggleTreeRows = (): void => {
  void toggleRootLevel();
};

/** 文档示例中停用节点不可选，验证选择框禁用态和表头批量选择边界。 */
const isDemoTreeRowDisabled = (row: DemoTreeRow): boolean => {
  return row.status === '停用';
};

/** 文档示例保留事件闭环，业务页可在这里同步按钮禁用态或统计信息。 */
const handleTreeSelectionChange = (payload: HynVirtualTreeTableSelectionChange<DemoTreeRow>): void => {
  void payload;
};

/** 文档演示操作只保留点击闭环，真实业务页在 onClick 中调用弹窗或接口。 */
const handleDemoAction = (_row: DemoTreeRow): void => {};
</script>
