<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Feedback / Data Workflow</span>
        <h1>HynTableDialog</h1>
        <p>
          面向日志、审计、授权、选择器等“筛选 + 批量操作 + 表格 + 分页”弹窗。它只负责弹窗壳和区域协议，
          表格内容通过具名插槽接入，避免业务页复用主页面 toolbar 样式。
        </p>
        <div class="hyn-doc-pill-row">
          <span>filters slot</span>
          <span>action row</span>
          <span>table viewport</span>
          <span>pagination slot</span>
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
        <h2 data-doc-heading>日志表格弹窗</h2>
        <p>示例展示筛选区、批量操作、普通分页表格和分页区域的标准组合。</p>
      </div>
      <el-button type="primary" plain @click="dialogVisible = true">打开表格弹窗</el-button>

      <hyn-table-dialog
        v-model="dialogVisible"
        title="调度日志"
        :total="demoRows.length"
        :selected-count="selectedRowKeys.length"
      >
        <template #filters>
          <el-form :model="queryParams" :inline="true" class="query-form">
            <el-form-item label="任务名称" prop="jobName">
              <el-input v-model="queryParams.jobName" placeholder="请输入任务名称" clearable />
            </el-form-item>
            <el-form-item label="执行状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="请选择执行状态" clearable>
                <el-option label="成功" value="0" />
                <el-option label="失败" value="1" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search">搜索</el-button>
              <el-button icon="Refresh">重置</el-button>
            </el-form-item>
          </el-form>
        </template>

        <template #actions>
          <el-button type="danger" plain icon="Delete" :disabled="selectedRowKeys.length === 0">删除</el-button>
          <el-button type="warning" plain icon="Download">导出</el-button>
        </template>

        <template #table>
          <hyn-table
            v-model:selected-row-keys="selectedRowKeys"
            :rows="pagedDemoRows"
            :columns="tableColumns"
            :row-key="getDemoRowKey"
            selection
            empty-text="暂无日志数据"
          >
            <template #status="{ row }">
              <span class="hyn-doc-status" :class="row.status === '成功' ? 'is-success' : 'is-muted'">
                {{ row.status }}
              </span>
            </template>
          </hyn-table>
        </template>

        <template #pagination>
          <pagination v-model:page="pageNum" v-model:limit="pageSize" :total="demoRows.length" @pagination="handlePageChange" />
        </template>
      </hyn-table-dialog>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>标准表格弹窗模板</h2>
        <p>日志、审计和授权弹窗复制这个结构；普通新增编辑仍使用 HynDialog + fields。</p>
      </div>
      <doc-code-block title="HynTableDialog" :code="tableDialogExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>组件 API</h2>
        <p>组件只定义区域协议，不接管业务查询、选择和分页数据流。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynTableDialog API">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in apiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>边界规则</h2>
        <p>表格弹窗的价值是收敛布局协议，不是把业务逻辑塞进全局组件。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>日志、审计、授权、选择器等列表弹窗使用 HynTableDialog。</li>
            <li>`#filters` 内继续使用项目统一 `query-form`。</li>
            <li>`#table` 默认接入 HynTable；只有前端驻留大列表才切换 HynVirtualTable。</li>
            <li>选中主键由业务页受控，批量按钮从 selectedCount 或本地 computed 派生。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要用 HynDialog 裸 slot 拼日志、审计这类表格弹窗。</li>
            <li>不要在弹窗里复用主页面 `.toolbar-actions`。</li>
            <li>不要在业务页覆盖 `.hyn-table-dialog`、`.hyn-table` 或 `.data-table` 全局协议。</li>
            <li>不要把新增、编辑表单迁移到 HynTableDialog。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynTableDialogDoc" lang="ts">
import { View } from '@element-plus/icons-vue';
import HynTableDialog from '@/components/HynTableDialog/index.vue';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoLogRow {
  id: number;
  jobName: string;
  invokeTarget: string;
  status: '成功' | '失败';
  createTime: string;
}

interface DemoQuery {
  jobName: string;
  status: string;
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

const dialogVisible = ref(false);
const selectedRowKeys = ref<HynTableKey[]>([]);
const pageNum = ref(1);
const pageSize = ref(10);
const queryParams = reactive<DemoQuery>({
  jobName: '',
  status: ''
});

const metrics: DocMetric[] = [
  { label: 'Default width', value: '1120px', note: '默认使用 min(1120px, calc(100vw - 32px))，避免 90% 大弹窗失控。' },
  { label: 'Layout', value: 'Vertical', note: '筛选、操作、表格和分页各自占位，表格区域吃剩余高度。' },
  { label: 'Use case', value: 'Table modal', note: '日志、审计、授权和选择器类列表弹窗。' }
];

const demoRows: DemoLogRow[] = Array.from({ length: 36 }, (_, index): DemoLogRow => ({
  id: index + 1,
  jobName: index % 2 === 0 ? '系统默认' : '数据同步',
  invokeTarget: index % 2 === 0 ? 'ryTask.RyNoParams' : 'syncTask.execute',
  status: index % 7 === 0 ? '失败' : '成功',
  createTime: `2026-06-23 10:${String(index).padStart(2, '0')}:00`
}));

const pagedDemoRows = computed<DemoLogRow[]>(() => {
  const startIndex = (pageNum.value - 1) * pageSize.value;
  return demoRows.slice(startIndex, startIndex + pageSize.value);
});

const tableColumns: HynTableColumn<DemoLogRow>[] = [
  { key: 'id', label: '日志编号', prop: 'id', width: 100 },
  { key: 'jobName', label: '任务名称', prop: 'jobName', minWidth: 160 },
  { key: 'invokeTarget', label: '调用目标字符串', prop: 'invokeTarget', minWidth: 240 },
  { key: 'status', label: '执行状态', prop: 'status', width: 110, slot: 'status' },
  { key: 'createTime', label: '执行时间', prop: 'createTime', width: 180 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [{ key: 'view', label: '详情', icon: View, onClick: handleView }]
  }
];

const apiRows: DocApiRow[] = [
  { name: 'v-model', type: 'boolean', description: '控制弹窗显示隐藏。' },
  { name: 'title', type: 'string', description: '弹窗标题，建议使用业务对象名称。' },
  { name: 'width', type: 'string', description: '弹窗宽度，默认 min(1120px, calc(100vw - 32px))。' },
  { name: 'loading', type: 'boolean', description: '整块表格弹窗 loading，用于刷新期间屏蔽重复操作。' },
  { name: 'total / selectedCount', type: 'number', description: '摘要区默认展示总数和已选数量，也会透传给 actions、summary、footer slot。' },
  { name: 'showFooter', type: 'boolean', description: '默认 false；需要确认/取消闭环的选择器弹窗可开启。' },
  { name: '#filters', type: 'slot', description: '筛选表单区域，通常放 query-form。' },
  { name: '#summary', type: 'slot props', description: '自定义摘要区域，参数包含 total、selectedCount、loading。' },
  { name: '#actions', type: 'slot props', description: '批量操作按钮区域，不复用主页面 toolbar-actions。' },
  { name: '#table', type: 'slot', description: '表格视口区域。后端分页和小页默认放 HynTable，前端驻留大列表才放 HynVirtualTable。' },
  { name: '#pagination', type: 'slot', description: '分页区域，建议直接放项目 pagination 组件。' },
  { name: '#footer', type: 'slot props', description: '覆盖默认 footer，开启 showFooter 后生效。' }
];

const tableDialogExample = `<hyn-table-dialog
  v-model="logDialog.visible"
  title="调度日志"
  width="min(1240px, calc(100vw - 48px))"
  :loading="logLoading"
  :total="logTotal"
  :selected-count="selectedLogRowKeys.length"
>
  <template #filters>
    <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
      <!-- 查询字段 -->
    </el-form>
  </template>

  <template #actions>
    <el-button type="danger" plain icon="Delete" :disabled="selectedLogRowKeys.length === 0">删除</el-button>
    <el-button type="warning" plain icon="Download">导出</el-button>
  </template>

  <template #table>
    <hyn-table
      v-model:selected-row-keys="selectedLogRowKeys"
      :rows="rows"
      :columns="columns"
      :row-key="getRowKey"
      selection
    />
  </template>

  <template #pagination>
    <pagination v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="logTotal" />
  </template>
</hyn-table-dialog>`;

const getDemoRowKey = (row: DemoLogRow): HynTableKey => row.id;

/** 分页变化后清理当前示例选择，避免跨页演示时旧选择造成误解。 */
function handlePageChange(): void {
  selectedRowKeys.value = [];
}

/** 文档示例操作只验证操作列点击闭环，不调用真实业务接口。 */
function handleView(_row: DemoLogRow): void {}
</script>
