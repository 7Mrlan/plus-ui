<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Feedback / Form Schema</span>
        <h1>HynDialog</h1>
        <p>
          普通新增、编辑弹窗默认只写 TS 字段配置。HynDialog 负责弹窗壳、footer、内部滚动、表单网格、
          label tooltip、控件宽度、校验和错误滚动，页面不再手写表单布局样式。
        </p>
        <div class="hyn-doc-pill-row">
          <span>fields schema</span>
          <span>typed renderers</span>
          <span>internal validate</span>
          <span>slot escape hatch</span>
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
        <h2 data-doc-heading>普通新增/编辑弹窗</h2>
        <p>点击打开示例，重点看数字输入框右边框、两列布局、textarea 整行、footer loading 和 label tooltip。</p>
      </div>
      <el-button type="primary" plain @click="openDemoDialog">打开配置化表单弹窗</el-button>
      <hyn-dialog
        ref="demoDialogRef"
        v-model="dialogVisible"
        title="维护岗位"
        width="640px"
        :model="demoForm"
        :fields="demoFields"
        :rules="demoRules"
        label-width="92px"
        :form-loading="confirmLoading"
        :confirm-loading="confirmLoading"
        @submit="handleSubmit"
        @cancel="handleCancel"
        @closed="resetDemoForm"
      />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>标准 CRUD 弹窗模板</h2>
        <p>普通新增/编辑页面复制这个结构即可；标准两列表单使用 640px / 92px，小型单列表单才显式收窄。</p>
      </div>
      <doc-code-block title="HynDialog + fields" :code="crudDialogExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Field Recipes</span>
        <h2 data-doc-heading>字段 type 配置示例</h2>
        <p>每种 field type 都有独立类型，不使用一个巨大的 componentProps:any 兜底。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article v-for="recipe in fieldRecipes" :key="recipe.type" class="hyn-doc-card">
          <div class="hyn-doc-tag-row">
            <span class="hyn-doc-tag">{{ recipe.type }}</span>
            <span class="hyn-doc-tag" :class="recipe.tagClass">{{ recipe.span }}</span>
          </div>
          <h2>{{ recipe.title }}</h2>
          <p>{{ recipe.description }}</p>
          <doc-code-block :title="`${recipe.type} field`" :code="recipe.code" />
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>组件 API</h2>
        <p>HynDialog 只封装普通弹窗和普通表单，不接管权限树、导入、预览、代码查看等复杂业务内容。</p>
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
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>边界规则</h2>
        <p>配置化不是把所有业务都塞进 HynDialog，而是把高频普通表单收归统一。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>普通新增/编辑弹窗使用 `model + fields + rules + @submit`。</li>
            <li>label 辅助说明使用字段 `tooltip`，不要手写 label slot。</li>
            <li>简单导入使用 `filePicker` 暂存本地文件，再在 `@submit` 中构造 `FormData`。</li>
            <li>详情、复杂导入、权限树、代码预览继续 slot，但不能覆盖 HYN 弹窗壳样式。</li>
            <li>需要复杂业务区域时抽子组件，slot 只承载内容，不写全局 deep 样式。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要在普通表单里手写 `el-row/el-col/el-form-item` 网格。</li>
            <li>不要新增 `.dialog-form`、`.dialog-grid-form`、`.permission-dialog-form`。</li>
            <li>不要在页面里写 `:deep(.el-form-item)` 或 `:deep(.el-input-number)` 覆盖。</li>
            <li>不要把角色权限树、复杂导入流程做成 HynDialog 字段 type。</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Acceptance</span>
        <h2 data-doc-heading>验收清单</h2>
        <p>弹窗改造完成后按下面的客观指标验收，不靠“看着还行”。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>人工验收</h2>
          <ul class="hyn-doc-check-list">
            <li>数字输入框右边框完整，controls-position 为 right。</li>
            <li>两列字段宽度稳定，小屏自动一列。</li>
            <li>textarea、editor、imageUpload、fileUpload、filePicker、treeSelect 默认整行。</li>
            <li>内容超高时 body 内部滚动，不撑破视口。</li>
            <li>submit loading 期间确认按钮 loading，取消按钮行为稳定。</li>
          </ul>
        </article>
        <doc-code-block title="Style Guard" :code="styleGuardExample" />
      </div>
    </section>
  </div>
</template>

<script setup name="HynDialogDoc" lang="ts">
import type { FormRules } from 'element-plus';
import type { HynDialogField, HynDialogExpose } from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import DocCodeBlock from '../DocCodeBlock.vue';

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

interface FieldRecipe {
  type: string;
  title: string;
  span: string;
  tagClass: string;
  description: string;
  code: string;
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
const demoDialogRef = ref<HynDialogExpose>();
const demoForm = ref<DemoDialogForm>(createInitialDemoForm());

const demoRules: FormRules<DemoDialogForm> = {
  postName: [{ required: true, message: '岗位名称不能为空', trigger: 'blur' }],
  postCode: [{ required: true, message: '岗位编码不能为空', trigger: 'blur' }],
  postSort: [{ required: true, message: '岗位顺序不能为空', trigger: 'blur' }]
};

const metrics: DocMetric[] = [
  { label: 'Default mode', value: 'Form', note: '传入 model 和 fields 后进入配置化表单模式。' },
  { label: 'Submit flow', value: 'Validate first', note: '确认按钮先调用内部 validate，通过后触发 submit。' },
  { label: 'Escape hatch', value: 'Slot', note: '详情、导入、权限树等非标准内容继续用 slot。' }
];

const demoFields: HynDialogField<DemoDialogForm>[] = [
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称', maxlength: 30 },
  {
    key: 'postCode',
    label: '岗位编码',
    prop: 'postCode',
    type: 'input',
    placeholder: '请输入岗位编码',
    tooltip: '保存后通常不建议随意修改编码'
  },
  { key: 'postSort', label: '显示排序', prop: 'postSort', type: 'number', min: 0, step: 1 },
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

const dialogApiRows: DocApiRow[] = [
  { name: 'v-model', type: 'boolean', description: '控制弹窗显示隐藏。' },
  { name: 'title', type: 'string', description: '弹窗标题，新增、编辑、详情应使用清晰业务名。' },
  {
    name: 'width / top',
    type: 'string',
    description:
      '弹窗宽度和顶部距离；配置化表单默认 640px，纯 slot 弹窗默认 560px。小型单列表单可显式收窄，复杂内容由调用方显式放宽。'
  },
  { name: 'confirmText / cancelText', type: 'string', description: '底部按钮文案，默认“确定 / 取消”。' },
  { name: 'confirmLoading', type: 'boolean', description: '确认按钮 loading 状态，提交期间必须由业务页控制。' },
  { name: 'showFooter', type: 'boolean', description: '详情弹窗或完全自定义 footer 时可关闭默认 footer。' },
  { name: 'model', type: 'TModel', description: '配置化表单的数据对象。传入 model 和 fields 后，确认按钮会先执行表单校验。' },
  { name: 'fields', type: 'HynDialogField<TModel>[]', description: '字段配置数组，每个 type 有自己的 props 类型。' },
  { name: 'rules', type: 'FormRules<TModel>', description: 'Element Plus 表单校验规则，继续复用官方 Form 能力。' },
  { name: 'columns', type: '1 | 2', description: '表单列数，默认两列；小屏由 HYN 样式自动收敛为一列。小型弹窗收窄时必须显式使用一列。' },
  { name: 'labelWidth', type: 'string | number', description: '统一 label 宽度，配置化弹窗默认 92px，不在页面写局部 label 样式。' },
  { name: '@submit', type: '(model) => void', description: '配置化表单校验通过后触发。普通新增/编辑优先使用这个事件。' },
  { name: '@confirm', type: '() => void', description: 'slot 弹窗使用的确认事件，不做内部表单校验。' },
  { name: 'expose', type: 'validate/resetFields/clearValidate/scrollToField/getFormRef', description: '替代页面直接拿 el-form ref。' }
];

const fieldRecipes: FieldRecipe[] = [
  {
    type: 'input',
    title: '单行文本',
    span: 'span: 1',
    tagClass: '',
    description: '适合名称、编码、邮箱、手机号等短文本。密码字段使用 showPassword。',
    code: `{ key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称', maxlength: 30 }`
  },
  {
    type: 'textarea',
    title: '多行文本',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合备注、说明、公告摘要。默认应整行，避免两列里高度不一致。',
    code: `{ key: 'remark', label: '备注', prop: 'remark', type: 'textarea', rows: 4, showWordLimit: true, maxlength: 200 }`
  },
  {
    type: 'number',
    title: '数字输入',
    span: 'span: 1',
    tagClass: '',
    description: '适合排序、阈值、数量。HYN 层统一 controls-position 和右边框。',
    code: `{ key: 'orderNum', label: '显示排序', prop: 'orderNum', type: 'number', min: 0, step: 1, precision: 0 }`
  },
  {
    type: 'select',
    title: '枚举下拉',
    span: 'span: 1',
    tagClass: '',
    description: '适合公告类型、系统内小枚举。用户/角色等实体不要用它，要用 remoteSelect。',
    code: `{
  key: 'noticeType',
  label: '公告类型',
  prop: 'noticeType',
  type: 'select',
  clearable: true,
  options: [
    { label: '通知', value: '1' },
    { label: '公告', value: '2' }
  ]
}`
  },
  {
    type: 'radio',
    title: '少量互斥选项',
    span: 'span: 1',
    tagClass: '',
    description: '适合启停状态、是否外链等 2 到 4 个互斥项。',
    code: `{
  key: 'status',
  label: '状态',
  prop: 'status',
  type: 'radio',
  options: [
    { label: '启用', value: '0' },
    { label: '停用', value: '1' }
  ]
}`
  },
  {
    type: 'checkbox',
    title: '小集合多选',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合少量固定权限、开关集合。大量实体多选使用 remoteSelect 或 EntityPicker。',
    code: `{
  key: 'menuTypes',
  label: '菜单类型',
  prop: 'menuTypes',
  type: 'checkbox',
  options: [
    { label: '目录', value: 'M' },
    { label: '菜单', value: 'C' },
    { label: '按钮', value: 'F' }
  ]
}`
  },
  {
    type: 'switch',
    title: '布尔或状态开关',
    span: 'span: 1',
    tagClass: '',
    description: '适合是否启用、是否缓存、是否外链。值可以映射成后端字符串。',
    code: `{ key: 'visible', label: '显示状态', prop: 'visible', type: 'switch', activeValue: '0', inactiveValue: '1' }`
  },
  {
    type: 'date',
    title: '单日期/时间',
    span: 'span: 1',
    tagClass: '',
    description: '适合开始时间、截止时间。统一 valueFormat，避免页面各自处理 Date/string。',
    code: `{ key: 'startTime', label: '开始时间', prop: 'startTime', type: 'date', dateType: 'datetime', valueFormat: 'YYYY-MM-DD HH:mm:ss' }`
  },
  {
    type: 'dateRange',
    title: '日期范围',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合有效期、查询范围编辑。范围控件默认整行。',
    code: `{ key: 'validRange', label: '有效期', prop: 'validRange', type: 'dateRange', dateType: 'daterange', valueFormat: 'YYYY-MM-DD' }`
  },
  {
    type: 'treeSelect',
    title: '小型树选择',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合部门、上级菜单等规模可控的树选择。大树能力后续应沉淀 HYN 树选择。',
    code: `{
  key: 'parentId',
  label: '上级菜单',
  prop: 'parentId',
  type: 'treeSelect',
  data: menuOptions,
  props: { label: 'label', children: 'children', value: 'id' },
  checkStrictly: true,
  clearable: true
}`
  },
  {
    type: 'remoteSelect',
    title: '远程实体选择',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合用户、角色、岗位等可增长实体，必须提供 adapter 和 fetchByKeys 稳定回显。',
    code: `{
  key: 'roleIds',
  label: '角色',
  prop: 'roleIds',
  type: 'remoteSelect',
  adapter: roleEntityAdapter,
  searchParam: 'roleName',
  multiple: true,
  collapseTags: true,
  maxCollapseTags: 2
}`
  },
  {
    type: 'iconSelect',
    title: '图标选择',
    span: 'span: 1',
    tagClass: '',
    description: '适合菜单图标字段。图标选择器仍由现有组件承载。',
    code: `{ key: 'icon', label: '菜单图标', prop: 'icon', type: 'iconSelect' }`
  },
  {
    type: 'editor',
    title: '富文本',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合公告内容。默认整行，避免编辑器被两列网格压窄。',
    code: `{ key: 'noticeContent', label: '公告内容', prop: 'noticeContent', type: 'editor', minHeight: 240 }`
  },
  {
    type: 'imageUpload',
    title: '图片上传',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合封面、头像、图片资料。图片预览弹窗不要塞进 HynDialog 字段。',
    code: `{ key: 'coverUrl', label: '封面图', prop: 'coverUrl', type: 'imageUpload', limit: 1, fileSize: 5, fileType: ['png', 'jpg', 'jpeg'] }`
  },
  {
    type: 'fileUpload',
    title: '文件上传',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合附件上传并写回后端文件路径，不用于导入前暂存本地文件。',
    code: `{ key: 'attachment', label: '附件', prop: 'attachment', type: 'fileUpload', limit: 3, fileSize: 20, fileType: ['pdf', 'doc', 'docx', 'xlsx'] }`
  },
  {
    type: 'filePicker',
    title: '本地文件选择',
    span: 'full',
    tagClass: 'is-mint',
    description: '适合简单导入。只把 File 写入模型，提交时由页面构造 FormData 调业务接口。',
    code: `{ key: 'file', label: '上传文件', prop: 'file', type: 'filePicker', drag: true, fileType: ['xls', 'xlsx'], buttonText: '点击选择' }`
  },
  {
    type: 'display',
    title: '只读展示',
    span: 'span: 1',
    tagClass: 'is-amber',
    description: '适合详情弹窗中展示创建人、创建时间、系统生成编号。',
    code: `{ key: 'createTime', label: '创建时间', type: 'display', formatter: model => String(model.createTime ?? '-') }`
  },
  {
    type: 'slot',
    title: '受控逃生口',
    span: 'full',
    tagClass: 'is-amber',
    description: '适合 HYN 统一包 form-item，但内容必须由业务子组件承载的场景。',
    code: `{ key: 'permissionTree', label: '菜单权限', type: 'slot', slot: 'permissionTree', span: 'full' }`
  }
];

const crudDialogExample = `<hyn-dialog
  ref="dialogRef"
  v-model="dialog.visible"
  :title="dialog.title"
  width="640px"
  :model="form"
  :fields="formFields"
  :rules="rules"
  label-width="92px"
  :form-loading="buttonLoading"
  :confirm-loading="buttonLoading"
  @submit="submitForm"
  @cancel="cancel"
  @closed="resetForm"
/>

const formFields = computed<HynDialogField<PostForm>[]>(() => [
  { key: 'postName', label: '岗位名称', prop: 'postName', type: 'input', placeholder: '请输入岗位名称', maxlength: 30 },
  { key: 'postCode', label: '岗位编码', prop: 'postCode', type: 'input', placeholder: '请输入岗位编码', maxlength: 64 },
  { key: 'postSort', label: '显示排序', prop: 'postSort', type: 'number', min: 0, step: 1 },
  {
    key: 'status',
    label: '状态',
    prop: 'status',
    type: 'radio',
    options: sys_normal_disable.value.map(item => ({ label: item.label, value: item.value }))
  },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', rows: 4, maxlength: 200, showWordLimit: true }
]);`;

const styleGuardExample = `rg "dialog-form|dialog-grid-form|permission-dialog-form" src/views
rg ":deep\\(\\.el-form-item|:deep\\(\\.el-input-number|:deep\\(\\.hyn-dialog" src/views
rg "<el-dialog" src/views`;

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
