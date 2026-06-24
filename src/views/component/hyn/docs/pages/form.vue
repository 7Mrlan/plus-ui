<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Entry / Form Protocol</span>
        <h1>HynForm</h1>
        <p>
          HynForm 不是 Element Plus Form 的替代品，而是项目标准表单协议：统一 label 宽度、字段栅格、控件宽度、
          select 多选 tag 对齐、数字输入框右侧按钮和错误滚动。普通表单只声明字段，页面不再散落表单 CSS。
        </p>
        <div class="hyn-doc-pill-row">
          <span>field schema</span>
          <span>label contract</span>
          <span>control alignment</span>
          <span>form expose</span>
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
        <h2 data-doc-heading>标准表单协议</h2>
        <p>重点观察 label 与控件垂直居中、多选首个 tag 不贴边、数字输入框右侧上下按钮保持半高结构。</p>
      </div>
      <div class="hyn-doc-demo-frame">
        <hyn-form
          ref="demoFormRef"
          :model="demoForm"
          :fields="demoFields"
          :rules="demoRules"
          label-width="96px"
          :columns="2"
        >
          <template #owner="{ disabled }">
            <el-select v-model="demoForm.owner" filterable clearable placeholder="请选择负责人" :disabled="disabled">
              <el-option label="平台管理员" value="platform" />
              <el-option label="业务负责人" value="business" />
            </el-select>
          </template>
        </hyn-form>
        <div class="hyn-form-doc-actions">
          <el-button type="primary" plain @click="validateDemoForm">校验</el-button>
          <el-button @click="resetDemoForm">重置</el-button>
          <span class="hyn-doc-status" :class="validationPassed ? 'is-success' : 'is-muted'">{{ validationMessage }}</span>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>普通表单模板</h2>
        <p>独立表单、抽屉表单、非弹窗配置表单复制这个结构；新增/编辑弹窗仍优先使用 HynDialog。</p>
      </div>
      <doc-code-block title="HynForm" :code="formExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>组件 API</h2>
        <p>字段类型复用 HynDialog 既有 renderer 能力，HynDialogField 作为兼容别名保留。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynForm API">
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
        <span class="hyn-doc-kicker">Boundary</span>
        <h2 data-doc-heading>和 HynDialog 的边界</h2>
        <p>HynForm 负责表单协议，HynDialog 负责弹窗壳。复杂选项编辑器不要硬塞 fields。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>普通新增、编辑弹窗继续使用 HynDialog + fields。</li>
            <li>非弹窗标准表单直接使用 HynForm。</li>
            <li>复杂区域用 HynForm slot 承载业务子组件，但不在页面 deep 覆盖 Element Plus。</li>
            <li>Cron 这类选项编辑器抽成专属组件，radio label 和输入控件分离布局。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要在页面新增 `.dialog-form`、`.dialog-grid-form`、`.permission-dialog-form`。</li>
            <li>不要在页面写 `:deep(.el-form-item)` 或 `:deep(.el-input-number)`。</li>
            <li>不要把 radio 的 label 当作整行 flex 容器并塞入额外交互控件。</li>
            <li>不要为了一个页面把 HynDialog 再维护一套表单 CSS。</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Complex Editor</span>
        <h2 data-doc-heading>Cron 示例边界</h2>
        <p>配置化字段适合 label/value 表单；Cron 可视化编辑器是行级选项编辑器，应使用专属组件。</p>
      </div>
      <doc-code-block title="Cron visual editor boundary" :code="cronBoundaryExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Acceptance</span>
        <h2 data-doc-heading>验收清单</h2>
        <p>表单治理完成后按这些客观指标检查，不再依赖页面局部补丁。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>视觉验收</h2>
          <ul class="hyn-doc-check-list">
            <li>label 与输入控件在 32px 控件高度内垂直居中。</li>
            <li>select 多选首个 tag 与左边框保持正常内边距。</li>
            <li>input-number `controls-position="right"` 的上下按钮仍是半高结构。</li>
            <li>两列字段在窄屏自动收敛为单列，内容不重叠。</li>
          </ul>
        </article>
        <doc-code-block title="Style Guard" :code="styleGuardExample" />
      </div>
    </section>
  </div>
</template>

<script setup name="HynFormDoc" lang="ts">
import type { FormRules } from 'element-plus';
import HynForm from '@/components/HynForm/index.vue';
import type { HynFormExpose, HynFormField } from '@/components/HynForm/types';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoForm {
  appName: string;
  appCode: string;
  priority: number;
  status: 'enabled' | 'disabled';
  tags: string[];
  owner: string;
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

/** 创建文档示例表单的初始值，避免重置时复用同一个对象引用。 */
function createInitialDemoForm(): DemoForm {
  return {
    appName: '',
    appCode: '',
    priority: 1,
    status: 'enabled',
    tags: ['core'],
    owner: '',
    remark: ''
  };
}

const demoFormRef = ref<HynFormExpose>();
const demoForm = ref<DemoForm>(createInitialDemoForm());
const validationPassed = ref(false);
const validationMessage = ref('未校验');

const demoRules: FormRules<DemoForm> = {
  appName: [{ required: true, message: '应用名称不能为空', trigger: 'blur' }],
  appCode: [{ required: true, message: '应用编码不能为空', trigger: 'blur' }]
};

const demoFields: HynFormField<DemoForm>[] = [
  { key: 'appName', label: '应用名称', prop: 'appName', type: 'input', placeholder: '请输入应用名称', required: true },
  {
    key: 'appCode',
    label: '应用编码',
    prop: 'appCode',
    type: 'input',
    placeholder: '请输入应用编码',
    tooltip: '编码保存后通常不建议随意修改'
  },
  { key: 'priority', label: '显示排序', prop: 'priority', type: 'number', min: 0, step: 1 },
  {
    key: 'status',
    label: '状态',
    prop: 'status',
    type: 'radio',
    options: [
      { label: '启用', value: 'enabled' },
      { label: '停用', value: 'disabled' }
    ]
  },
  {
    key: 'tags',
    label: '标签',
    prop: 'tags',
    type: 'select',
    multiple: true,
    options: [
      { label: '核心系统', value: 'core' },
      { label: '外部接入', value: 'external' },
      { label: '高频操作', value: 'frequent' }
    ]
  },
  { key: 'owner', label: '负责人', prop: 'owner', type: 'slot', slot: 'owner' },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', span: 'full', rows: 3 }
];

const metrics: DocMetric[] = [
  { label: 'Scope', value: 'Protocol', note: '只收敛项目表单协议，不重写 Element Plus 控件。' },
  { label: 'Dialog', value: 'Composed', note: 'HynDialog 内部组合 HynForm，旧 fields API 保持兼容。' },
  { label: 'Guard', value: 'Linted', note: '危险 deep 覆盖和旧弹窗表单 class 已纳入 lint 守卫。' }
];

const apiRows: DocApiRow[] = [
  { name: 'model', type: 'object', description: '表单数据模型，由调用方持有。' },
  { name: 'fields', type: 'HynFormField<TModel>[]', description: '字段配置数组，普通 label/value 表单的唯一布局入口。' },
  { name: 'rules', type: 'FormRules', description: 'Element Plus 表单校验规则，字段 required 会自动补基础规则。' },
  { name: 'labelWidth', type: 'string | number', description: '统一 label 宽度，默认 96px。' },
  { name: 'columns', type: '1 | 2', description: '表单列数，默认两列；移动端自动单列。' },
  { name: 'loading', type: 'boolean', description: '表单加载态，加载时字段统一禁用。' },
  { name: 'validate()', type: 'Promise<boolean>', description: '暴露给 HynDialog 或调用方的校验方法，失败时按配置滚动到首个错误字段。' },
  { name: 'getFormRef()', type: 'ElFormInstance | undefined', description: '少数复杂场景访问底层 Element Plus Form 实例。' }
];

const scriptCloseTag = ['</', 'script>'].join('');
const formExample = `<script setup lang="ts">
import type { FormRules } from 'element-plus';
import HynForm from '@/components/HynForm/index.vue';
import type { HynFormField } from '@/components/HynForm/types';

interface PostForm {
  postName: string;
  postCode: string;
  postSort: number;
  status: '0' | '1';
}

const form = ref<PostForm>({ postName: '', postCode: '', postSort: 0, status: '0' });
const rules: FormRules<PostForm> = {
  postName: [{ required: true, message: '岗位名称不能为空', trigger: 'blur' }]
};

const fields = computed<HynFormField<PostForm>[]>(() => [
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', required: true },
  { key: 'postCode', label: '岗位编码', prop: 'postCode', type: 'input' },
  { key: 'postSort', label: '显示排序', prop: 'postSort', type: 'number', min: 0 },
  {
    key: 'status',
    label: '状态',
    prop: 'status',
    type: 'radio',
    options: [
      { label: '正常', value: '0' },
      { label: '停用', value: '1' }
    ]
  }
]);
${scriptCloseTag}

<template>
  <hyn-form :model="form" :fields="fields" :rules="rules" label-width="96px" :columns="2" />
</template>`;

const cronBoundaryExample = `<hyn-dialog v-model="visible" title="Cron 表达式" width="900px" @confirm="confirmExpression">
  <div class="quartz-cron-dialog">
    <el-input v-model="draftExpression" />
    <quartz-cron-visual-editor
      v-model:active-tab="activeTab"
      :model="cronModel"
      :disabled="!visualEditable"
    />
  </div>
</hyn-dialog>

<!-- 关键点：
1. HynDialog 只做弹窗壳。
2. Cron 可视化编辑器不是普通 label/value 表单，不硬塞 HynForm fields。
3. radio 文案和 input/select 是 sibling，由专属组件行级布局控制。 -->`;

const styleGuardExample = `pnpm run lint:hyn-form

# 守卫会阻止新增：
src/views/** :deep(.el-form-item)
src/views/** :deep(.el-input-number)
src/views/** .dialog-form / .dialog-grid-form / .permission-dialog-form
src/views/** <el-dialog>`;

/** 触发表单校验并在文档页展示结果。 */
async function validateDemoForm(): Promise<void> {
  const valid = (await demoFormRef.value?.validate()) ?? false;
  validationPassed.value = valid;
  validationMessage.value = valid ? '校验通过' : '请补齐必填项';
}

/** 重置文档示例表单，清理校验状态。 */
function resetDemoForm(): void {
  demoForm.value = createInitialDemoForm();
  validationPassed.value = false;
  validationMessage.value = '未校验';
  nextTick(() => {
    demoFormRef.value?.clearValidate();
  });
}
</script>

<style lang="scss" scoped>
.hyn-form-doc-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
</style>
