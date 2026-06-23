<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Feedback</span>
        <h1>HynDialog</h1>
        <p>
          普通新增、编辑、详情和确认类弹窗默认入口，底层复用 Element Plus Dialog。它统一 header、body、footer、 按钮
          loading、最大高度和滚动区域，普通表单通过字段配置生成。
        </p>
        <div class="hyn-doc-pill-row">
          <span>普通弹窗</span>
          <span>统一 footer</span>
          <span>内部滚动</span>
          <span>配置化表单</span>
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
        <h2>新增/编辑弹窗示例</h2>
        <p>普通表单只声明字段配置，HynDialog 统一渲染表单、校验、loading、取消、关闭和 footer 间距。</p>
      </div>
      <el-button type="primary" plain @click="openDemoDialog">打开普通表单弹窗</el-button>
      <hyn-dialog
        ref="demoDialogRef"
        v-model="dialogVisible"
        title="维护岗位"
        width="520px"
        :model="demoForm"
        :fields="demoFields"
        :rules="demoRules"
        label-width="88px"
        :form-loading="confirmLoading"
        :confirm-loading="confirmLoading"
        @submit="handleSubmit"
        @cancel="handleCancel"
        @closed="resetDemoForm"
      />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2>基础用法</h2>
        <p>普通 CRUD 弹窗使用 `HynDialog + fields`，复杂实体选择继续用 HynEntityPicker，不塞进 HynDialog。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>生成规则</h2>
          <p>
            AI 新建普通新增/编辑弹窗时默认使用 HynDialog 字段配置。不要新增 HynInput、HynButton、普通 HynFormItem；
            输入、选择、校验由 HynDialog 内部复用 Element Plus。
          </p>
        </article>
        <div class="hyn-doc-code">
          <div class="hyn-doc-code__bar">Vue Template</div>
          <pre><code>{{ dialogTemplateExample }}</code></pre>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2>字段说明</h2>
        <p>HynDialog 接管普通表单字段渲染，但不接管权限树、导入、预览和复杂业务状态。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="HynDialog API">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>字段</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in dialogApiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Visual Contract</span>
        <h2>弹窗视觉契约</h2>
        <p>所有普通弹窗应当让用户感到是同一个系统，而不是每个页面一套弹窗。</p>
      </div>
      <div class="hyn-doc-grid">
        <article v-for="item in visualRules" :key="item.title" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.kind }}</span>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynDialogDoc" lang="ts">
import type { FormRules } from 'element-plus';
import type { HynDialogField } from '@/components/HynDialog/types';
import HynDialog from '@/components/HynDialog/index.vue';
import modal from '@/plugins/modal';

interface DemoDialogForm {
  postName: string;
  postCode: string;
  postSort: number;
  status: '0' | '1';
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

const createInitialDemoForm = (): DemoDialogForm => ({
  postName: '',
  postCode: '',
  postSort: 0,
  status: '0',
  remark: ''
});

const dialogVisible = ref(false);
const confirmLoading = ref(false);
const demoDialogRef = ref<InstanceType<typeof HynDialog>>();
const demoForm = ref<DemoDialogForm>(createInitialDemoForm());

const demoRules: FormRules<DemoDialogForm> = {
  postName: [{ required: true, message: '岗位名称不能为空', trigger: 'blur' }],
  postCode: [{ required: true, message: '岗位编码不能为空', trigger: 'blur' }],
  postSort: [{ required: true, message: '岗位顺序不能为空', trigger: 'blur' }]
};

const metrics: DocMetric[] = [
  { label: '默认宽度', value: '560px', note: '普通表单弹窗可按业务传入 500px、640px 等稳定宽度。' },
  { label: 'Footer', value: 'Unified', note: '确认、取消、loading、间距和顺序统一。' },
  { label: '字段', value: 'Typed', note: '新增/编辑表单通过 TS 字段配置生成。' }
];

const dialogApiRows: DocApiRow[] = [
  { name: 'v-model', type: 'boolean', description: '控制弹窗显示隐藏。' },
  { name: 'title', type: 'string', description: '弹窗标题，新增、编辑、详情应使用清晰业务名。' },
  { name: 'width', type: 'string', description: '弹窗宽度，默认 560px；复杂表单由调用方显式放宽。' },
  {
    name: 'top',
    type: 'string',
    description: '透传 Element Plus Dialog 顶部距离，默认沿用 Element Plus；宽预览或日志弹窗可显式使用 5vh。'
  },
  { name: 'confirmText / cancelText', type: 'string', description: '底部按钮文案，默认“确定 / 取消”。' },
  { name: 'confirmLoading', type: 'boolean', description: '确认按钮 loading 状态，提交期间必须由业务页控制。' },
  { name: 'showFooter', type: 'boolean', description: '详情弹窗或完全自定义 footer 时可关闭默认 footer。' },
  { name: 'destroyOnClose', type: 'boolean', description: '透传 Element Plus destroy-on-close。' },
  {
    name: 'closeOnClickModal',
    type: 'boolean',
    description: '透传 Element Plus close-on-click-modal，默认保持 Element Plus 行为。'
  },
  {
    name: 'model / fields / rules',
    type: 'object / HynDialogField[] / FormRules',
    description: '配置化表单入口，普通新增编辑弹窗必须优先使用。'
  },
  {
    name: '@submit / @confirm',
    type: 'event',
    description: '配置化表单校验通过后触发 submit；slot 弹窗继续使用 confirm。'
  }
];

const visualRules: VisualRule[] = [
  { kind: 'Header', title: '标题和关闭按钮', description: '标题、关闭按钮位置和大小统一继承全局 el-dialog 样式。' },
  { kind: 'Body', title: '内容区滚动', description: '内容超高时 body 内部滚动，不撑破视口。' },
  { kind: 'Footer', title: '按钮间距', description: '确认、取消按钮顺序和间距稳定，提交 loading 时取消按钮仍可预测。' },
  {
    kind: 'Form',
    title: '字段配置',
    description: '普通表单使用 fields 配置，label、grid、控件宽度和校验错误滚动由 HynDialog 管。'
  },
  {
    kind: 'Boundary',
    title: '不做大而全',
    description: '不新增普通 HynInput、HynButton、HynFormItem，不把权限树塞进字段类型。'
  },
  { kind: 'Picker', title: '复杂选择外置', description: '用户、角色等跨页实体选择继续使用 HynEntityPicker。' }
];

const demoFields: HynDialogField<DemoDialogForm>[] = [
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称' },
  { key: 'postCode', label: '岗位编码', prop: 'postCode', type: 'input', placeholder: '请输入岗位编码' },
  { key: 'postSort', label: '岗位顺序', prop: 'postSort', type: 'number', min: 0 },
  {
    key: 'status',
    label: '状态',
    prop: 'status',
    type: 'radio',
    options: [
      { label: '启用', value: '0' },
      { label: '停用', value: '1' }
    ]
  },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', rows: 4, placeholder: '请输入备注' }
];

const dialogTemplateExample = `<hyn-dialog
  ref="dialogRef"
  v-model="dialog.visible"
  :title="dialog.title"
  width="500px"
  :model="form"
  :fields="formFields"
  :rules="rules"
  label-width="80px"
  :form-loading="dialogLoading"
  :confirm-loading="dialogLoading"
  @submit="submitForm"
  @cancel="cancel"
  @closed="resetForm"
/>`;

/** 打开文档示例弹窗并重置 loading，避免多次演示时残留提交状态。 */
function openDemoDialog(): void {
  confirmLoading.value = false;
  dialogVisible.value = true;
}

/** 文档示例模拟提交闭环，真实页面应在这里调用新增或修改接口。 */
async function handleSubmit(): Promise<void> {
  confirmLoading.value = true;
  await new Promise<void>(resolve => {
    window.setTimeout(resolve, 360);
  });
  confirmLoading.value = false;
  dialogVisible.value = false;
  modal.msgSuccess('表单校验通过');
}

/** 取消时只关闭弹窗，表单重置统一放到 closed，保持过渡动画稳定。 */
function handleCancel(): void {
  dialogVisible.value = false;
}

/** 弹窗完全关闭后重置示例表单，避免下次打开看到上次输入。 */
function resetDemoForm(): void {
  demoForm.value = createInitialDemoForm();
  demoDialogRef.value?.clearValidate();
}
</script>
