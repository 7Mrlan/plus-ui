<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">HYN Component System</span>
        <h1>给人和 AI 共用的组件地图</h1>
        <p>
          这套文档只在本地开发环境使用，目标是把组件选型、配置示例、视觉契约和 AI 禁止项放到同一个可验证入口。
          生产远端不携带文档页，也不依赖文档路由。
        </p>
        <div class="hyn-doc-pill-row">
          <span>Local only</span>
          <span>AI copyable</span>
          <span>Typed examples</span>
          <span>Visual contract</span>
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
        <span class="hyn-doc-kicker">Component Docs</span>
        <h2 data-doc-heading>组件入口</h2>
        <p>每个组件页都包含结论、适用边界、live demo、复制代码、API、recipes、AI 规则和验收清单。</p>
      </div>
      <div class="hyn-doc-grid">
        <router-link
          v-for="entry in docEntries"
          :key="entry.slug"
          class="hyn-doc-link-card"
          :to="`/component/hyn/${entry.slug}`"
        >
          <span class="hyn-doc-kicker">{{ entry.category }}</span>
          <strong>{{ entry.title }}</strong>
          <p>{{ entry.caption }}</p>
          <div class="hyn-doc-pill-row">
            <span>{{ resolveStatusLabel(entry.status) }}</span>
            <span>{{ entry.slug }}</span>
          </div>
        </router-link>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Decision Matrix</span>
        <h2 data-doc-heading>组件选型矩阵</h2>
        <p>新建页面时先按业务场景选组件，不按“哪个更熟”选组件。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HYN 组件选型矩阵">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>场景</span>
          <span>默认组件</span>
          <span>原因和边界</span>
        </div>
        <div v-for="item in matrixRows" :key="item.scene" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.scene }}</code>
          <span>{{ item.component }}</span>
          <p>{{ item.reason }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>默认生成规则</h2>
        <p>把这段放进新建 CRUD 任务里，AI 应直接按公司级组件模板生成，不再回退裸 Element Plus 表格和弹窗。</p>
      </div>
      <doc-code-block title="AI Prompt Snippet" :code="aiCopyExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Docs Design</span>
        <h2 data-doc-heading>文档设计原则</h2>
        <p>参考多家成熟组件库，但只吸收对本项目有用的部分。</p>
      </div>
      <div class="hyn-doc-grid is-four">
        <article v-for="item in principles" :key="item.title" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.kind }}</span>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Local Only</span>
        <h2 data-doc-heading>本地化隔离</h2>
        <p>组件文档是本地开发资产，生产远端不应包含文档源码、文档 markdown 或文档路由。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>远端边界</h2>
          <ul class="hyn-doc-check-list">
            <li>文档页位于 `src/views/component/hyn/`，已加入 gitignore。</li>
            <li>文档路由位于 `src/router/modules/*.local.ts`，只在 Vite dev server 下加载。</li>
            <li>生产代码不静态 import HYN 文档文件。</li>
            <li>markdown 组件文档也只保留在本地，不进入远端。</li>
          </ul>
        </article>
        <doc-code-block title="Grep Acceptance" :code="grepExample" />
      </div>
    </section>
  </div>
</template>

<script setup name="HynComponentDocsHome" lang="ts">
import DocCodeBlock from './docs/DocCodeBlock.vue';
import type { HynComponentDocEntry } from './docs/catalog';
import { getSortedHynComponentDocEntries } from './docs/catalog';

interface HomeMetric {
  label: string;
  value: string;
  note: string;
}

interface DocPrinciple {
  kind: string;
  title: string;
  description: string;
}

interface MatrixRow {
  scene: string;
  component: string;
  reason: string;
}

const docEntries = getSortedHynComponentDocEntries();

const metrics: HomeMetric[] = [
  { label: 'Route Mode', value: 'Dev only', note: '通过本地 .local.ts 路由访问，远端生产不携带。' },
  { label: 'Doc Shape', value: 'Recipes', note: '每页都有可复制模板、字段 recipes 和验收清单。' },
  { label: 'Design Goal', value: 'Useful', note: '服务真实编码，不做只有展示价值的漂亮壳。' }
];

const matrixRows: MatrixRow[] = [
  {
    scene: '普通分页 CRUD',
    component: 'HynTable + HynDialog',
    reason: '默认入口。表格列配置和弹窗字段配置都用 TS 描述，样式和 tooltip 由 HYN 层统一。'
  },
  {
    scene: '大数据平铺列表',
    component: 'HynVirtualTable',
    reason: '适合授权弹窗、日志、审计、实体候选等几百行以上列表；不要强塞原生表格复杂能力。'
  },
  {
    scene: '组织、部门、权限树表',
    component: 'HynVirtualTreeTable',
    reason: '用 hook 管树索引、展开和懒加载状态，避免页面重复写树算法。'
  },
  {
    scene: '表单内实体选择',
    component: 'HynRemoteSelect / remoteSelect field',
    reason: '用户、角色、岗位等实体必须支持远程搜索和稳定回显，不能简单堆全量 el-select。'
  },
  {
    scene: '弹窗式跨页实体选择',
    component: 'HynEntityPicker',
    reason: '适合授权用户、跨页多选、搜索后确认；内部复用虚拟表。'
  }
];

const principles: DocPrinciple[] = [
  { kind: 'Element Plus', title: '保留 API 分层', description: '保留 props、events、slots 的基础结构，但补足业务边界和 AI 示例。' },
  { kind: 'Ant Design', title: '场景优先', description: '按真实业务任务组织示例，而不是只按控件属性堆 demo。' },
  { kind: 'MUI X', title: '数据模型清楚', description: '把 rows、columns、adapter、field config 的数据结构讲明白。' },
  { kind: 'Polaris', title: 'Do / Don’t', description: '明确使用建议和禁止项，减少 AI 生成时误走旧路。' }
];

const aiCopyExample = `新建普通分页 CRUD 页面时：
- 主表必须使用 HynTable，不直接堆 el-table-column。
- 新增/编辑弹窗必须使用 HynDialog + fields，不手写 el-row/el-col/el-form-item 表单网格。
- 大数据平铺列表使用 HynVirtualTable。
- 树表使用 HynVirtualTreeTable + useHynVirtualTreeTable。
- 用户、角色、岗位等实体选择使用 HynRemoteSelect 或 HynEntityPicker。
- 页面不得写 .hyn-table、.hyn-dialog、.data-table、:deep(.el-table*)、:deep(.el-form-item) 覆盖样式。
- 完成后运行 vue-tsc、lint、build:dev，并用浏览器检查表格 tooltip、弹窗边框、滚动和 footer。`;

const grepExample = `git check-ignore -v HYN_COMPONENT_SYSTEM.md \\
  .codex/skills/frontend-crud-coding/references/hyn-components.md \\
  src/views/component/hyn/index.vue \\
  src/router/modules/hyn-component-docs.local.ts

rg "<el-table|<el-dialog" src/views
rg "dialog-form|dialog-grid-form|permission-dialog-form" src/views
rg ":deep\\(\\.el-form-item|:deep\\(\\.el-input-number|:deep\\(\\.el-table" src/views`;

const statusLabelMap: Record<HynComponentDocEntry['status'], string> = {
  stable: '稳定',
  preview: '预览',
  planned: '规划'
};

/** 将文档状态枚举转换成中文展示标签。 */
const resolveStatusLabel = (status: HynComponentDocEntry['status']): string => {
  return statusLabelMap[status];
};
</script>
