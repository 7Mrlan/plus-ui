<template>
  <div class="p-2 app-container system-notice-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.systemNotice.searchKicker') }}</span>
              <h3>{{ t('app.systemNotice.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.systemNotice.field.noticeTitle')" prop="noticeTitle">
            <el-input
              v-model="queryParams.noticeTitle"
              :placeholder="t('app.systemNotice.placeholder.noticeTitle')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemNotice.field.operator')" prop="createByName">
            <el-input
              v-model="queryParams.createByName"
              :placeholder="t('app.systemNotice.placeholder.operator')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemNotice.field.type')" prop="noticeType">
            <el-select v-model="queryParams.noticeType" :placeholder="t('app.systemNotice.placeholder.type')" clearable>
              <el-option v-for="dict in sys_notice_type" :key="dict.value" :label="dict.label" :value="dict.value" />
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
            <span class="panel-kicker">{{ t('app.systemNotice.listKicker') }}</span>
            <h3>{{ t('app.systemNotice.listTitle') }}</h3>
            <p>{{ t('app.systemNotice.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:notice:add']" type="primary" plain icon="Plus" @click="handleAdd">
              {{ t('app.common.add') }}
            </el-button>
            <el-button
              v-hasPermi="['system:notice:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleUpdate()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['system:notice:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              {{ t('app.common.delete') }}
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-table
        v-model:selected-row-keys="selectedRowKeys"
        :rows="noticeList"
        :columns="noticeTableColumns"
        :row-key="getNoticeRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.systemNotice.emptyText')"
        @selection-change="handleNoticeSelectionChange"
      >
        <template #noticeType="{ row }">
          <dict-tag :options="sys_notice_type" :value="row.noticeType" />
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_notice_status" :value="row.status" />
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
    <!-- 添加或修改公告对话框 -->
    <hyn-dialog
      ref="noticeDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="780px"
      destroy-on-close
      :model="form"
      :fields="noticeFormFields"
      :rules="rules"
      label-width="80px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="resetForm"
    />

    <hyn-dialog
      v-model="detailDialog.visible"
      :title="t('app.systemNotice.detailTitle')"
      width="820px"
      :show-footer="false"
      @closed="handleDetailDialogClosed"
    >
      <div class="notice-detail">
        <div class="notice-detail__header">
          <div class="notice-detail__title">{{ detailForm.noticeTitle || '-' }}</div>
          <div class="notice-detail__meta">
            <div class="notice-detail__meta-item">
              <span class="notice-detail__meta-label">{{ t('app.systemNotice.detail.type') }}</span>
              <dict-tag :options="sys_notice_type" :value="detailForm.noticeType" />
            </div>
            <div class="notice-detail__meta-item">
              <span class="notice-detail__meta-label">{{ t('app.systemNotice.detail.status') }}</span>
              <dict-tag :options="sys_notice_status" :value="detailForm.status" />
            </div>
            <div class="notice-detail__meta-item">
              <span class="notice-detail__meta-label">{{ t('app.systemNotice.detail.creator') }}</span>
              <span>{{ detailForm.createByName || '-' }}</span>
            </div>
            <div class="notice-detail__meta-item">
              <span class="notice-detail__meta-label">{{ t('app.systemNotice.detail.createTime') }}</span>
              <span>{{ parseTime(detailForm.createTime, '{y}-{m}-{d} {h}:{i}:{s}') || '-' }}</span>
            </div>
          </div>
        </div>
        <el-divider />
        <div class="notice-detail__content" v-html="safeNoticeContent"></div>
      </div>
    </hyn-dialog>
  </div>
</template>

<script setup name="Notice" lang="ts">
import type { FormRules } from 'element-plus';
import { Delete, Edit, View } from '@element-plus/icons-vue';
import { useRoute, useRouter } from 'vue-router';
import type {
  HynDialogExpose,
  HynDialogField,
  HynTableColumn,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import { listNotice, getNotice, delNotice, addNotice, updateNotice } from '@/api/system/notice';
import { NoticeForm, NoticeQuery, NoticeVO } from '@/api/system/notice/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { parseTime } from '@/utils/platform';
import { sanitizeHtml } from '@/utils/sanitize';

const { t } = useAppI18n();
const { sys_notice_status, sys_notice_type } = toRefs<any>(useDict('sys_notice_status', 'sys_notice_type'));
const route = useRoute();
const router = useRouter();

// 通知公告列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const noticeList = ref<NoticeVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
/** HynTable 的受控选中键，批量删除和工具栏编辑依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);
const total = ref(0);

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const noticeDialogRef = ref<HynDialogExpose>();
const routeDetailSyncing = ref(false);
const emptyNoticeContent = computed(() => `<p>${t('app.systemNotice.emptyContent')}</p>`);

const initFormData: NoticeForm = {
  noticeId: undefined,
  noticeTitle: '',
  noticeType: '',
  noticeContent: '',
  status: '0',
  remark: '',
  createByName: ''
};
/** 当前详情弹窗展示的公告，内容会经过 sanitize 后再渲染。 */
const detailForm = ref<NoticeVO>({} as NoticeVO);
const safeNoticeContent = computed(() => sanitizeHtml(detailForm.value.noticeContent || emptyNoticeContent.value));
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<NoticeForm, NoticeQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    noticeTitle: '',
    createByName: '',
    status: '',
    noticeType: ''
  },
  rules: {}
});

const { queryParams, form } = toRefs(data);
const { ids, single, multiple, handleSelectionChange } = useTableSelection<NoticeVO>(item => item.noticeId);
const { dialog, dialogLoading, resetForm, openDialog, showDialog, closeDialog, withDialogLoading } = useFormDialog({
  form,
  formRef: noticeDialogRef,
  initialFormData: initFormData
});
// 通知公告提交必须校验标题、类型和内容，缺失会导致列表可见但详情不可读。
const rules = computed<FormRules>(() => ({
  noticeTitle: [{ required: true, message: t('app.systemNotice.rule.noticeTitle'), trigger: 'blur' }],
  noticeType: [{ required: true, message: t('app.systemNotice.rule.noticeType'), trigger: 'change' }]
}));
// 通知公告表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const noticeFormFields = computed<HynDialogField<NoticeForm>[]>(() => [
  {
    key: 'noticeTitle',
    label: t('app.systemNotice.field.noticeTitle'),
    prop: 'noticeTitle',
    type: 'input',
    placeholder: t('app.systemNotice.placeholder.noticeTitle')
  },
  {
    key: 'noticeType',
    label: t('app.systemNotice.field.noticeType'),
    prop: 'noticeType',
    type: 'select',
    options: sys_notice_type.value,
    placeholder: t('app.systemNotice.placeholder.select')
  },
  {
    key: 'status',
    label: t('app.systemNotice.field.status'),
    prop: 'status',
    type: 'radio',
    span: 'full',
    options: sys_notice_status.value
  },
  { key: 'noticeContent', label: t('app.systemNotice.field.content'), prop: 'noticeContent', type: 'editor', minHeight: 192 }
]);
const {
  dialog: detailDialog,
  openDialog: openDetailDialog,
  closeDialog: closeDetailDialog
} = useDialogState();
// 通知公告表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const noticeTableColumns = computed<HynTableColumn<NoticeVO>[]>(() => [
  { key: 'noticeTitle', label: t('app.systemNotice.field.noticeTitle'), prop: 'noticeTitle', minWidth: 180 },
  { key: 'noticeType', label: t('app.systemNotice.field.noticeType'), prop: 'noticeType', width: 110, slot: 'noticeType' },
  { key: 'status', label: t('app.systemNotice.field.status'), prop: 'status', width: 100, slot: 'status' },
  { key: 'createByName', label: t('app.systemNotice.field.creator'), prop: 'createByName', minWidth: 120 },
  {
    key: 'createTime',
    label: t('app.systemNotice.field.createTime'),
    prop: 'createTime',
    type: 'date',
    dateFormat: '{y}-{m}-{d}',
    width: 160
  },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'detail',
        label: t('app.common.detail'),
        icon: View,
        onClick: handleDetail
      },
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['system:notice:edit'],
        onClick: handleUpdate
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['system:notice:remove'],
        onClick: handleDelete
      }
    ]
  }
]);

/**
 * 查询公告列表。
 *
 * @remarks
 * 列表只返回摘要字段，查看和编辑都需要再读详情，避免把富文本内容长期挂在表格行上。
 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listNotice(queryParams.value);
    noticeList.value = res.data.rows;
    total.value = res.data.total;
  });
};
const cancel = () => {
  closeDialog();
};
/** 提交公告筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => {
    handleQuery();
  }
});
/** 打开新增公告弹窗，富文本默认内容由表单初始值和编辑器组件共同维护。 */
const handleAdd = () => {
  openDialog(t('app.systemNotice.dialog.create'));
};
/**
 * 打开编辑公告弹窗。
 *
 * @remarks
 * 详情接口返回完整富文本内容，不能依赖列表行，否则编辑器可能只拿到摘要字段。
 */
const handleUpdate = async (row?: Partial<NoticeVO>) => {
  resetForm();
  const noticeId = row?.noticeId || ids.value[0];
  showDialog(t('app.systemNotice.dialog.edit'));
  await withDialogLoading(async () => {
    const { data } = await getNotice(noticeId);
    Object.assign(form.value, data);
  });
};
/** 打开公告详情，必须重新读取详情接口以获得完整富文本内容。 */
const handleDetail = async (row: Partial<NoticeVO>) => {
  await openDetail(row.noticeId);
};
/** 打开详情 */
const openDetail = async (noticeId: string | number) => {
  const { data } = await getNotice(noticeId);
  detailForm.value = data;
  openDetailDialog();
};
/** 详情弹窗关闭后移除路由参数 */
const handleDetailDialogClosed = async () => {
  if (!route.query.noticeId) {
    return;
  }
  routeDetailSyncing.value = true;
  await router.replace({
    path: route.path,
    query: {
      ...route.query,
      noticeId: undefined
    }
  });
  routeDetailSyncing.value = false;
};
/** 保存公告表单，新增和修改共用模型，成功后刷新当前公告列表。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.noticeId ? await updateNotice(form.value) : await addNotice(form.value);
  });
  modal.msgSuccess(t('app.common.success'));
  closeDialog();
  await getList();
};
/**
 * 删除公告。
 *
 * @remarks
 * 单行和批量删除共用该入口，成功后刷新当前筛选结果，避免详情路由继续指向已删除公告。
 */
const handleDelete = async (row?: Partial<NoticeVO>) => {
  const noticeIds = row?.noticeId || ids.value;
  await modal.confirm(t('app.systemNotice.deleteConfirm', { ids: String(noticeIds) }));
  await delNotice(noticeIds);
  await getList();
  modal.msgSuccess(t('app.systemNotice.deleteSuccess'));
};

/** 返回公告列表稳定主键，供 HynTable 维护选择和行复用。 */
const getNoticeRowKey = (row: NoticeVO): HynTableKey => row.noticeId;

/** 同步 HynTable 选择结果到批量按钮状态。 */
const handleNoticeSelectionChange = (payload: HynTableSelectionChange<NoticeVO>): void => {
  handleSelectionChange(payload.selectedRows);
};

onMounted(() => {
  getList();
});

watch(
  () => route.query.noticeId,
  async noticeId => {
    if (routeDetailSyncing.value || !noticeId) {
      return;
    }
    await openDetail(String(noticeId));
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.notice-detail {
  &__header {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &__title {
    font-size: 22px;
    font-weight: 700;
    color: var(--el-text-color-primary);
    line-height: 1.4;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    line-height: 1.6;
  }

  &__meta-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__meta-label {
    color: var(--el-text-color-secondary);
    white-space: nowrap;
  }

  &__content {
    max-height: 60vh;
    overflow: auto;
    color: var(--el-text-color-primary);
    line-height: 1.8;
    word-break: break-word;
  }

  :deep(.notice-detail__meta-item > div) {
    display: inline-flex;
    align-items: center;
  }
}
</style>
