<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Entry / Cron Field</span>
        <h1>HynCronExpression</h1>
        <p>
          HynCronExpression 是 Quartz Cron 表达式字段组件。普通表单只把它当成一个字段使用，输入框保持轻量；
          可视化生成器、Cron 解析和执行时间预览不进入普通表单主路径，字段挂载后会在空闲期预加载。
        </p>
        <div class="hyn-doc-pill-row">
          <span>HynForm field</span>
          <span>lazy dialog</span>
          <span>visual builder</span>
          <span>summary chip</span>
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
        <h2 data-doc-heading>表单内 Cron 字段</h2>
        <p>字段本身只展示输入框和生成按钮；复杂编辑器在弹窗内部完成，不占普通表单布局。</p>
      </div>
      <div class="hyn-doc-demo-frame">
        <hyn-form :model="demoForm" :fields="demoFields" label-width="120px" :columns="2" />
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>字段配置</h2>
        <p>业务页不要再手写 Cron slot；普通新增/编辑弹窗通过 `type:'cron'` 接入全局组件。</p>
      </div>
      <doc-code-block title="HynForm cron field" :code="fieldExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>字段配置说明</h2>
        <p>`type:'cron'` 是表单字段协议，不是可视化编辑器协议；业务页只声明表达式字段和少量文案。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynCronExpression 字段配置说明">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in fieldRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Internals</span>
        <h2 data-doc-heading>内部组件职责</h2>
        <p>这些组件是 `HynCronExpression` 的私有实现细节，业务页不要直接引用；文档列出它们是为了让人和 AI 后续维护时知道边界。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article v-for="part in componentParts" :key="part.name" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ part.layer }}</span>
          <h2>{{ part.name }}</h2>
          <p>{{ part.description }}</p>
          <ul class="hyn-doc-check-list">
            <li v-for="point in part.points" :key="point">{{ point }}</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Core Code</span>
        <h2 data-doc-heading>关键代码</h2>
        <p>AI 需要改 Cron 时先看这三段：对外字段、弹窗懒加载、可视化行协议。不要从业务页复制旧 slot 写法。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <doc-code-block title="Field type" :code="fieldTypeExample" language="typescript" />
        <doc-code-block title="Lazy dialog" :code="lazyDialogExample" language="typescript" />
      </div>
      <doc-code-block title="Visual row protocol" :code="rowProtocolExample" language="vue" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Boundary</span>
        <h2 data-doc-heading>为什么内部不用 HynForm</h2>
        <p>Cron 秒/分/时/天配置是互斥选项编辑器，不是 label/value 表单；内部用专门行协议避免嵌套表单、重复 label 和滚动冲突。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>岗位、任务等普通表单使用 `type:'cron'`。</li>
            <li>可视化行固定为 radio、选项标题、参数区三列。</li>
            <li>参数控件必须带短标签，例如“间隔 5 分钟”。</li>
            <li>提交前动态导入 `getQuartzCronSummary` 做最终校验。</li>
            <li>高级历史表达式保持解析兼容，不能可视化编辑时显示原始模式提示。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要在业务页手写 Cron 输入框 append 按钮。</li>
            <li>不要把 Cron 编辑器每一行包装成 HynForm 字段。</li>
            <li>不要把“指定值”退回成长 `el-select multiple`。</li>
            <li>不要在 Cron 弹窗内部自建新的纵向滚动容器。</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Documentation Rule</span>
        <h2 data-doc-heading>文档维护规则</h2>
        <p>新增或调整 HYN 组件时，组件文档必须和代码一起更新；文档不是展示页，是人和 AI 的共同开发协议。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Required</span>
          <ul class="hyn-doc-check-list">
            <li>写清组件边界：什么时候用，什么时候不用。</li>
            <li>写清字段配置或 props/emits/slots/expose。</li>
            <li>列出内部关键组件或关键函数的职责。</li>
            <li>提供 AI 可复制的最小真实代码。</li>
            <li>写明视觉协议、性能边界和验收方式。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Forbidden</span>
          <ul class="hyn-doc-check-list">
            <li>不能只放一个 demo，不解释字段。</li>
            <li>不能只写“参考源码”，让下一个人重新读全量实现。</li>
            <li>不能遗漏私有子组件的职责边界。</li>
            <li>不能新增组件后不维护 `catalog.ts` 和 HYN reference。</li>
            <li>不能把过时页面写法保留成示例。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynCronExpressionDoc" lang="ts">
import HynForm from '@/components/HynForm/index.vue';
import type { HynFormField } from '@/components/HynForm/types';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoForm {
  jobName: string;
  cronExpression: string;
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

interface ComponentPart {
  layer: string;
  name: string;
  description: string;
  points: string[];
}

const demoForm = ref<DemoForm>({
  jobName: '同步组织架构',
  cronExpression: '0 0/5 * * * ?'
});

const demoFields: HynFormField<DemoForm>[] = [
  { key: 'jobName', label: '任务名称', prop: 'jobName', type: 'input' },
  {
    key: 'cronExpression',
    label: 'Cron 表达式',
    prop: 'cronExpression',
    type: 'cron',
    span: 'full',
    contentLayout: 'inline'
  }
];

const metrics: DocMetric[] = [
  { label: 'Form', value: 'field', note: '表单只关心表达式字符串，不关心生成器内部状态。' },
  { label: 'Bundle', value: 'split', note: '生成器和 croner/cronstrue 保持独立 chunk，Cron 字段空闲预加载。' },
  { label: 'Scroll', value: 'single', note: '弹窗滚动归 HynDialog body 管理，内部区域不抢滚动。' }
];

const fieldRows: DocApiRow[] = [
  { name: 'key', type: 'string', description: '字段唯一标识，通常和 prop 保持一致。' },
  { name: 'label', type: 'string', description: 'HynForm 左侧 label，例如“Cron 表达式”。' },
  { name: 'prop', type: 'keyof TModel', description: '绑定模型字段，值必须是 Quartz Cron 表达式字符串。' },
  { name: 'type', type: "'cron'", description: '启用 HynCronExpression renderer；业务页不要改成 slot 手写。' },
  { name: 'span', type: "1 | 2 | 'full'", description: 'Cron 字段建议使用 full，避免表达式输入框被两列挤压。' },
  { name: 'contentLayout', type: "'control' | 'inline' | 'section'", description: '推荐 inline，让输入框和按钮保持普通控件行语义。' },
  { name: 'placeholder', type: 'string | undefined', description: '覆盖输入框占位文案；不传时使用全局 i18n 默认值。' },
  { name: 'buttonText', type: 'string | undefined', description: '覆盖生成按钮文案；不传时使用“生成 / Generate”。' },
  { name: 'rules', type: 'FormItemRule[]', description: '普通必填规则写在 HynForm rules；Quartz 语义校验提交前动态导入 getQuartzCronSummary。' },
  { name: 'disabled', type: 'boolean | (model) => boolean', description: '禁用字段时输入框和生成按钮都会禁用。' }
];

const componentParts: ComponentPart[] = [
  {
    layer: 'Public Field',
    name: 'index.vue',
    description: '表单内轻量输入组件，只负责 v-model、生成按钮、失焦规范空白和弹窗懒加载。',
    points: ['对外公开入口是 `<hyn-cron-expression>`。', '弹窗组件通过 `defineAsyncComponent` 加载。', 'hover、focus 和空闲期会复用同一个预加载 Promise。']
  },
  {
    layer: 'Dialog Shell',
    name: 'HynCronExpressionDialog.vue',
    description: '使用 HynDialog 作为弹窗壳，负责解析外部表达式、同步可视化模型、展示生成结果和最近执行时间。',
    points: ['可视化区域和说明区域都不自建额外滚动。', '复杂表达式进入原始模式提示，不强行改写。', '复制按钮保留在生成结果 chip 内。']
  },
  {
    layer: 'Visual Builder',
    name: 'HynCronVisualEditor.vue',
    description: 'Cron 可视化编辑器入口，组织秒、分、时、天、月、年 tab 和 Quartz 常用模式。',
    points: ['所有行走同一套三列协议。', '日规则和星期规则分组但仍共享行结构。', '只改 QuartzCronModel，不直接提交表单字段。']
  },
  {
    layer: 'Row Protocol',
    name: 'CronOptionRow.vue',
    description: '统一 radio、选项标题、参数区三列布局，整行点击只切换模式，参数控件不塞进 radio label。',
    points: ['固定 `24px / 156px / minmax(0, 1fr)`。', 'active 行使用克制状态色和左侧细线。', '移动端折成 radio + 内容单列。']
  },
  {
    layer: 'Parameter Control',
    name: 'CronNumberUnit.vue',
    description: '数字参数控件，强制展示“短标签 + 数字框 + 单位”，解决裸数字框语义不明的问题。',
    points: ['用于间隔、起始、结束、第几个等数字字段。', '清空数字时回到合法下限，避免生成 undefined。', '统一 input-number 右侧 controls 宽度。']
  },
  {
    layer: 'Parameter Control',
    name: 'CronValuePicker.vue',
    description: '网格多选 picker，替代过长的 `el-select multiple`，用于指定秒、分、时、日期、星期、月份、年份。',
    points: ['触发器固定宽度，摘要显示“请选择/单值/已选 N 项”。', 'popover 内用 chip 网格选择，tooltip 展示完整选择。', '输出按 options 顺序排序，保证表达式稳定。']
  },
  {
    layer: 'Pure Logic',
    name: 'quartzCron.ts',
    description: 'Quartz Cron 模型、生成、解析、说明和最近执行时间预览的纯逻辑入口。',
    points: ['业务提交前只动态导入 `getQuartzCronSummary`。', '可视化只覆盖常用模式，高级合法表达式保持原始模式。', 'Croner/cronstrue 不进入普通表单主路径。']
  }
];

const fieldExample = `const fields = computed<HynFormField<JobForm>[]>(() => [
  { key: 'jobName', label: '任务名称', prop: 'jobName', type: 'input' },
  {
    key: 'cronExpression',
    label: 'Cron 表达式',
    prop: 'cronExpression',
    type: 'cron',
    span: 'full',
    contentLayout: 'inline'
  }
]);

const validateCronExpressionBeforeSubmit = async (): Promise<boolean> => {
  const { getQuartzCronSummary } = await import('@/components/HynCronExpression/quartzCron');
  const summary = getQuartzCronSummary(form.value.cronExpression);
  if (!summary.valid) {
    modal.msgError(summary.errorMessage ?? 'Cron 表达式无效');
    dialogRef.value?.scrollToField('cronExpression');
    return false;
  }
  form.value.cronExpression = summary.expression;
  return true;
};`;

const fieldTypeExample = `export interface HynFormCronField<TModel extends object> extends HynFormModelField<TModel> {
  type: 'cron';
  placeholder?: string;
  buttonText?: string;
}`;

const lazyDialogExample = `type CronDialogModule = typeof import('./HynCronExpressionDialog.vue');

let cronDialogModulePromise: Promise<CronDialogModule> | undefined;

function loadCronDialogModule(): Promise<CronDialogModule> {
  if (!cronDialogModulePromise) {
    cronDialogModulePromise = import('./HynCronExpressionDialog.vue');
  }
  return cronDialogModulePromise;
}

const HynCronExpressionDialog = defineAsyncComponent(loadCronDialogModule);`;

const rowProtocolExample = `<cron-option-row
  value="interval"
  :title="t('quartzCron.simple.intervalLabel')"
  :active="model[tab.key].mode === 'interval'"
  :disabled="disabled"
  @select="setSimpleMode(tab.key, 'interval')"
>
  <cron-number-unit
    v-model="model[tab.key].intervalStep"
    label="间隔"
    unit="分钟"
  />
  <cron-number-unit
    v-model="model[tab.key].intervalStart"
    label="起始分钟"
    unit="分钟"
  />
</cron-option-row>`;
</script>
