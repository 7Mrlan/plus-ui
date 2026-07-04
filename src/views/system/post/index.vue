<template>
  <div class="p-2 app-container system-post-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemPost.searchKicker') }}</span>
              <h3>{{ t('app.systemPost.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemPost.field.postCode')" prop="postCode">
            <el-input
              v-model="queryParams.postCode"
              :placeholder="t('app.systemPost.placeholder.postCode')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemPost.field.postName')" prop="postName">
            <el-input
              v-model="queryParams.postName"
              :placeholder="t('app.systemPost.placeholder.postName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemPost.field.status')" prop="status">
            <el-select v-model="queryParams.status" :placeholder="t('app.systemPost.placeholder.status')" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{ t('app.systemPost.listKicker') }}</span>
            <h3>{{ t('app.systemPost.listTitle') }}</h3>
            <p>{{ t('app.systemPost.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:post:add']" type="primary" plain icon="Plus" @click="handleAdd">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:post:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:post:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <el-button v-hasPermi="['system:post:export']" type="warning" plain icon="Download" @click="handleExport">
              {{ t('app.common.export') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="postList"
        :columns="postTableColumns"
        :row-key="getPostRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemPost.emptyText')"
        @selection-change="handlePostSelectionChange"
      >
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
      </hyn-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <hyn-dialog
      ref="postDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="640px"
      :model="form"
      :fields="postFormFields"
      :rules="rules"
      label-width="92px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />
  </div>
</template>

<script setup name="Post" lang="ts">
import { Delete, Edit } from '@element-plus/icons-vue';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { listPost, addPost, delPost, getPost, updatePost } from '@/api/system/post';
import { PostForm, PostQuery, PostVO } from '@/api/system/post/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { download as requestDownload } from '@/utils/request';

const { t } = useAppI18n();
const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

// 岗位列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const postList = ref<PostVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, single, multiple, handleSelectionChange } = useTableSelection<PostVO>(item => item.postId);
/** HynTable 的受控选中键，批量删除和工具栏编辑依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const total = ref(0);
const postDialogRef = ref<HynDialogExpose>();
// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();

const initFormData: PostForm = {
  postId: undefined,
  postCode: '',
  postName: '',
  postSort: 0,
  status: '0',
  remark: ''
};

// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<PostForm, PostQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    postCode: '',
    postName: '',
    status: ''
  },
  rules: {
    postName: [{ required: true, message: t('app.systemPost.rule.postName'), trigger: 'blur' }],
    postCode: [{ required: true, message: t('app.systemPost.rule.postCode'), trigger: 'blur' }],
    postSort: [{ required: true, message: t('app.systemPost.rule.postSort'), trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<PostForm, PostQuery>>(data);
const { dialog, dialogLoading, resetForm, openDialog, showDialog, closeDialog, withDialogLoading } = useFormDialog({
  form,
  formRef: postDialogRef,
  initialFormData: initFormData
});
// 岗位表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const postFormFields = computed<HynDialogField<PostForm>[]>(() => [
  {
    key: 'postName',
    label: t('app.systemPost.field.postName'),
    prop: 'postName',
    type: 'input',
    placeholder: t('app.systemPost.placeholder.postName')
  },
  {
    key: 'postCode',
    label: t('app.systemPost.field.postCode'),
    prop: 'postCode',
    type: 'input',
    placeholder: t('app.systemPost.placeholder.postCode')
  },
  { key: 'postSort', label: t('app.systemPost.field.postSort'), prop: 'postSort', type: 'number', min: 0 },
  {
    key: 'status',
    label: t('app.systemPost.field.postStatus'),
    prop: 'status',
    type: 'radio',
    options: sys_normal_disable.value
  },
  {
    key: 'remark',
    label: t('app.systemPost.field.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.systemPost.placeholder.remark')
  }
]);
// 岗位表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const postTableColumns = computed<HynTableColumn<PostVO>[]>(() => [
  { key: 'postId', label: t('app.systemPost.field.postId'), prop: 'postId', width: 110 },
  { key: 'postCode', label: t('app.systemPost.field.postCode'), prop: 'postCode', minWidth: 150 },
  { key: 'postName', label: t('app.systemPost.field.postName'), prop: 'postName', minWidth: 150 },
  { key: 'postSort', label: t('app.systemPost.field.postSortOrder'), prop: 'postSort', width: 110 },
  { key: 'status', label: t('app.systemPost.field.status'), prop: 'status', width: 100, slot: 'status' },
  { key: 'createTime', label: t('app.systemPost.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:post:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:post:remove'],
        onClick: handleDelete
      }
    ]
  }
]);
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => {
    handleQuery();
  }
});

/**
 * 查询岗位列表。
 *
 * @remarks
 * 岗位是用户表单的基础字典数据，本页刷新只更新 rows/total，避免弹窗编辑状态被列表请求覆盖。
 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listPost(queryParams.value);
    postList.value = res.data.rows;
    total.value = res.data.total;
  });
};

/** 返回岗位列表稳定主键，供 HynTable 维护选择和行复用。 */
const getPostRowKey = (row: PostVO): HynTableKey => row.postId;

/** 同步 HynTable 选择结果到批量按钮状态。 */
const handlePostSelectionChange = (payload: HynTableSelectionChange<PostVO>): void => {
  handleSelectionChange(payload.selectedRows);
};

const cancel = () => {
  closeDialog();
};

/** 按当前筛选条件重新查询岗位，并从第一页开始展示结果。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 打开新增岗位弹窗，表单初始值由 `useFormDialog` 统一重置。 */
const handleAdd = () => {
  openDialog(t('app.systemPost.dialog.create'));
};

/**
 * 打开编辑岗位弹窗。
 *
 * @remarks
 * 行内编辑直接使用当前行主键，工具栏编辑使用单选主键；详情接口回填完整表单，避免列表字段不全。
 */
const handleUpdate = async (row?: Partial<PostVO>) => {
  resetForm();
  const postId = row?.postId || ids.value[0];
  showDialog(t('app.systemPost.dialog.edit'));
  await withDialogLoading(async () => {
    const res = await getPost(postId);
    Object.assign(form.value, res.data);
  });
};

/** 提交岗位表单，新增和修改共用同一个后端表单契约。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.postId ? await updatePost(form.value) : await addPost(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};

/**
 * 删除岗位。
 *
 * @remarks
 * 单行和批量删除共用该入口，成功后刷新当前筛选结果，避免已删除岗位继续处于选中态。
 */
const handleDelete = async (row?: Partial<PostVO>) => {
  const postIds = row?.postId || ids.value;
  await modal.confirm(t('app.systemPost.deleteConfirm', { ids: postIds }));
  await delPost(postIds);
  await getList();
  modal.msgSuccess(t('app.systemPost.deleteSuccess'));
};

/** 按当前筛选条件导出岗位数据，文件名使用时间戳避免覆盖本地下载。 */
const handleExport = () => {
  requestDownload(
    'system/post/export',
    {
      ...queryParams.value
    },
    `post_${new Date().getTime()}.xlsx`
  );
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
