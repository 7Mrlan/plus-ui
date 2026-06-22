<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Feedback</span>
        <h1>HynDialog</h1>
        <p>
          普通新增、编辑、详情和确认类弹窗默认入口，底层复用 Element Plus Dialog。它统一 header、body、footer、
          按钮 loading、最大高度和滚动区域，表单内容继续使用 el-form。
        </p>
        <div class="hyn-doc-pill-row">
          <span>普通弹窗</span>
          <span>统一 footer</span>
          <span>内部滚动</span>
          <span>el-form 友好</span>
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
        <p>表单继续使用 Element Plus，外层弹窗统一按钮、loading、取消、关闭和 footer 间距。</p>
      </div>
      <el-button type="primary" plain @click="openDemoDialog">打开普通表单弹窗</el-button>
      <hyn-dialog
        v-model="dialogVisible"
        title="维护岗位"
        width="520px"
        :confirm-loading="confirmLoading"
        @confirm="handleConfirm"
        @cancel="handleCancel"
        @closed="resetDemoForm"
      >
        <el-form ref="demoFormRef" :model="demoForm" :rules="demoRules" label-width="88px" class="dialog-form">
          <el-form-item label="岗位名称" prop="postName">
            <el-input v-model="demoForm.postName" placeholder="请输入岗位名称" />
          </el-form-item>
          <el-form-item label="岗位编码" prop="postCode">
            <el-input v-model="demoForm.postCode" placeholder="请输入岗位编码" />
          </el-form-item>
          <el-form-item label="岗位顺序" prop="postSort">
            <el-input-number v-model="demoForm.postSort" controls-position="right" :min="0" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="demoForm.status">
              <el-radio value="0">启用</el-radio>
              <el-radio value="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="demoForm.remark" type="textarea" :rows="4" placeholder="请输入备注" />
          </el-form-item>
        </el-form>
      </hyn-dialog>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">How-to</span>
        <h2>基础用法</h2>
        <p>普通 CRUD 弹窗使用 `HynDialog + el-form`，复杂实体选择继续用 HynEntityPicker，不塞进 HynDialog。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>生成规则</h2>
          <p>
            AI 新建普通新增/编辑弹窗时默认使用 HynDialog。不要新增 HynInput、HynButton、普通 HynFormItem；
            输入、选择、校验仍然沿用 Element Plus 和项目现有 hooks。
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
        <p>HynDialog 只封装普通弹窗壳，不接管表单字段和复杂业务状态。</p>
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
import HynDialog from '@/components/HynDialog/index.vue';
import modal from '@/plugins/modal';
import type { FormRules } from 'element-plus';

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
const demoFormRef = ref<ElFormInstance>();
const demoForm = ref<DemoDialogForm>(createInitialDemoForm());

const demoRules: FormRules<DemoDialogForm> = {
  postName: [{ required: true, message: '岗位名称不能为空', trigger: 'blur' }],
  postCode: [{ required: true, message: '岗位编码不能为空', trigger: 'blur' }],
  postSort: [{ required: true, message: '岗位顺序不能为空', trigger: 'blur' }]
};

const metrics: DocMetric[] = [
  { label: '默认宽度', value: '560px', note: '普通表单弹窗可按业务传入 500px、640px 等稳定宽度。' },
  { label: 'Footer', value: 'Unified', note: '确认、取消、loading、间距和顺序统一。' },
  { label: '内容', value: 'Slot', note: '表单、详情、确认内容都由默认 slot 自定义。' }
];

const dialogApiRows: DocApiRow[] = [
  { name: 'v-model', type: 'boolean', description: '控制弹窗显示隐藏。' },
  { name: 'title', type: 'string', description: '弹窗标题，新增、编辑、详情应使用清晰业务名。' },
  { name: 'width', type: 'string', description: '弹窗宽度，默认 560px；复杂表单由调用方显式放宽。' },
  { name: 'top', type: 'string', description: '透传 Element Plus Dialog 顶部距离，默认沿用 Element Plus；宽预览或日志弹窗可显式使用 5vh。' },
  { name: 'confirmText / cancelText', type: 'string', description: '底部按钮文案，默认“确定 / 取消”。' },
  { name: 'confirmLoading', type: 'boolean', description: '确认按钮 loading 状态，提交期间必须由业务页控制。' },
  { name: 'showFooter', type: 'boolean', description: '详情弹窗或完全自定义 footer 时可关闭默认 footer。' },
  { name: 'destroyOnClose', type: 'boolean', description: '透传 Element Plus destroy-on-close。' },
  { name: 'closeOnClickModal', type: 'boolean', description: '透传 Element Plus close-on-click-modal，默认保持 Element Plus 行为。' },
  { name: '@confirm / @cancel / @close', type: 'event', description: '确认、取消和关闭事件，表单提交走 confirm，清理可走 closed。' }
];

const visualRules: VisualRule[] = [
  { kind: 'Header', title: '标题和关闭按钮', description: '标题、关闭按钮位置和大小统一继承全局 el-dialog 样式。' },
  { kind: 'Body', title: '内容区滚动', description: '内容超高时 body 内部滚动，不撑破视口。' },
  { kind: 'Footer', title: '按钮间距', description: '确认、取消按钮顺序和间距稳定，提交 loading 时取消按钮仍可预测。' },
  { kind: 'Form', title: '表单协议', description: '普通表单使用 .dialog-form，label 宽度由业务页按字段长度设置。' },
  { kind: 'Boundary', title: '不封装字段', description: '不新增普通 HynInput、HynButton、HynFormItem。' },
  { kind: 'Picker', title: '复杂选择外置', description: '用户、角色等跨页实体选择继续使用 HynEntityPicker。' }
];

const dialogTemplateExample = `<hyn-dialog
  v-model="dialog.visible"
  :title="dialog.title"
  width="500px"
  :confirm-loading="dialogLoading"
  @confirm="submitForm"
  @cancel="cancel"
  @closed="resetForm"
>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="80px" class="dialog-form">
    <el-form-item label="岗位名称" prop="postName">
      <el-input v-model="form.postName" placeholder="请输入岗位名称" />
    </el-form-item>
  </el-form>
</hyn-dialog>`;

/** 打开文档示例弹窗并重置 loading，避免多次演示时残留提交状态。 */
function openDemoDialog(): void {
  confirmLoading.value = false;
  dialogVisible.value = true;
}

/** 文档示例模拟提交闭环，真实页面应在这里调用新增或修改接口。 */
function handleConfirm(): void {
  void demoFormRef.value?.validate(async valid => {
    if (!valid) {
      return;
    }
    confirmLoading.value = true;
    await new Promise<void>(resolve => {
      window.setTimeout(resolve, 360);
    });
    confirmLoading.value = false;
    dialogVisible.value = false;
    modal.msgSuccess('表单校验通过');
  });
}

/** 取消时只关闭弹窗，表单重置统一放到 closed，保持过渡动画稳定。 */
function handleCancel(): void {
  dialogVisible.value = false;
}

/** 弹窗完全关闭后重置示例表单，避免下次打开看到上次输入。 */
function resetDemoForm(): void {
  demoForm.value = createInitialDemoForm();
  demoFormRef.value?.clearValidate();
}
</script>
