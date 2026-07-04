<template>
  <div class="p-2 app-container tool-gen-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">{{ t('app.toolGen.searchKicker') }}</span>
              <h3>{{ t('app.toolGen.filterTitle') }}</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item :label="t('app.toolGen.field.tableName')" prop="tableName">
            <el-input
              v-model="queryParams.tableName"
              :placeholder="t('app.toolGen.placeholder.tableName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.toolGen.field.tableComment')" prop="tableComment">
            <el-input
              v-model="queryParams.tableComment"
              :placeholder="t('app.toolGen.placeholder.tableComment')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.toolGen.field.createTime')" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD"
              type="daterange"
              range-separator="-"
              :start-placeholder="t('app.common.startDate')"
              :end-placeholder="t('app.common.endDate')"
            ></el-date-picker>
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
            <span class="panel-kicker">{{ t('app.toolGen.listKicker') }}</span>
            <h3>{{ t('app.toolGen.listTitle') }}</h3>
            <p>{{ t('app.toolGen.listSummary', { total }) }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['tool:gen:code']" type="primary" plain icon="Download" @click="handleGenTable()">
              {{ t('app.toolGen.action.generate') }}
            </el-button>
            <el-button v-hasPermi="['tool:gen:import']" type="info" plain icon="Upload" @click="openImportTable">
              {{ t('app.common.import') }}
            </el-button>
            <el-button
              v-hasPermi="['tool:gen:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleEditTable()"
            >
              {{ t('app.common.edit') }}
            </el-button>
            <el-button
              v-hasPermi="['tool:gen:remove']"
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
        :rows="tableList"
        :columns="genTableColumns"
        :row-key="getGenTableRowKey"
        :loading="loading"
        selection
        :empty-text="t('app.toolGen.emptyText')"
        @selection-change="handleTableSelectionChange"
      />
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <!-- 预览界面 -->
    <hyn-dialog
      v-model="dialog.visible"
      :title="t('app.toolGen.previewTitle')"
      width="80%"
      top="5vh"
      :show-footer="false"
    >
      <el-tabs v-model="preview.activeName">
        <el-tab-pane
          v-for="(value, key) in preview.data"
          :key="value"
          :label="key.substring(key.lastIndexOf('/') + 1, key.indexOf('.vm'))"
          :name="key.substring(key.lastIndexOf('/') + 1, key.indexOf('.vm'))"
        >
          <el-link
            v-copyText="value"
            v-copyText:callback="copyTextSuccess"
            underline="never"
            icon="DocumentCopy"
            style="float: right"
          >
            &nbsp;{{ t('app.toolGen.copy') }}
          </el-link>
          <HighlightCode :code="value" />
        </el-tab-pane>
      </el-tabs>
    </hyn-dialog>
    <import-table ref="importRef" @ok="handleQuery" />
  </div>
</template>

<script setup name="Gen" lang="ts">
import HighlightJs from '@highlightjs/vue-plugin';
import { Delete, Download, Edit, Refresh, View } from '@element-plus/icons-vue';
import { useRoute } from 'vue-router';
import 'highlight.js/lib/common';
import 'highlight.js/styles/atom-one-dark.css';
import { delTable, genCode, listTable, previewTable, synchDb } from '@/api/tool/gen';
import { TableQuery, TableVO } from '@/api/tool/gen/types';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/Hyn/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import download from '@/plugins/download';
import modal from '@/plugins/modal';
import router from '@/router';
import { useAppI18n } from '@/utils/i18n';
import ImportTable from './importTable.vue';

const route = useRoute();
const { t } = useAppI18n();
const HighlightCode = HighlightJs.component;

// 代码生成表列表是当前导入/编辑入口的数据源，批量生成和同步都依赖这份快照。
const tableList = ref<TableVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
const uniqueId = ref('');

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const importRef = ref<InstanceType<typeof ImportTable>>();
const selectedRows = ref<TableVO[]>([]);
/** HynTable 的受控选中键，批量生成、编辑和删除依赖它与 `ids` 同步。 */
const selectedRowKeys = ref<HynTableKey[]>([]);

// 代码生成查询条件决定表名过滤和分页位置，重置后必须回到第一页避免漏看新结果。
const queryParams = ref<TableQuery>({
  pageNum: 1,
  pageSize: 10,
  tableName: '',
  tableComment: ''
});

const preview = ref<{
  data: Record<string, string>;
  activeName: string;
}>({
  data: {},
  activeName: 'domain.cs'
});
const {
  ids,
  single,
  multiple,
  handleSelectionChange: updateSelection
} = useTableSelection<TableVO>(item => item.tableId);
const { dialog, openDialog: openPreviewDialog } = useDialogState();
// 代码生成表表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const genTableColumns = computed<HynTableColumn<TableVO>[]>(() => [
  {
    key: 'index',
    label: t('app.common.index'),
    width: 50,
    formatter: ({ rowIndex }) => String((queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1)
  },
  { key: 'tableName', label: t('app.toolGen.field.tableName'), prop: 'tableName', minWidth: 160 },
  { key: 'tableComment', label: t('app.toolGen.field.tableComment'), prop: 'tableComment', minWidth: 180 },
  { key: 'className', label: t('app.toolGen.field.entity'), prop: 'className', minWidth: 160 },
  { key: 'createTime', label: t('app.toolGen.field.createTime'), prop: 'createTime', type: 'date', width: 160 },
  { key: 'updateTime', label: t('app.toolGen.field.updateTime'), prop: 'updateTime', type: 'date', width: 160 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'preview',
        label: t('app.toolGen.action.preview'),
        icon: View,
        permissions: ['tool:gen:preview'],
        onClick: handlePreview
      },
      {
        key: 'edit',
        label: t('app.common.edit'),
        icon: Edit,
        permissions: ['tool:gen:edit'],
        onClick: handleEditTable
      },
      {
        key: 'delete',
        label: t('app.common.delete'),
        icon: Delete,
        type: 'danger',
        permissions: ['tool:gen:remove'],
        onClick: handleDelete
      },
      {
        key: 'sync',
        label: t('app.toolGen.action.sync'),
        icon: Refresh,
        permissions: ['tool:gen:edit'],
        onClick: handleSynchDb
      },
      {
        key: 'gen',
        label: t('app.toolGen.action.generateCode'),
        icon: Download,
        permissions: ['tool:gen:code'],
        onClick: handleGenTable
      }
    ]
  }
]);

/** 返回代码生成表稳定主键，供 HynTable 维护选择状态。 */
const getGenTableRowKey = (row: TableVO): HynTableKey => row.tableId;

/** 同步 HynTable 选择结果到批量生成、修改、删除按钮状态。 */
const handleTableSelectionChange = (payload: HynTableSelectionChange<TableVO>): void => {
  selectedRows.value = payload.selectedRows;
  updateSelection(payload.selectedRows);
};

/** 查询表集合 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listTable(applyDateRange(queryParams.value));
    tableList.value = res.data.rows;
    total.value = res.data.total;
  });
};
/** 提交代码生成表筛选条件，并回到第一页避免旧页码越过新结果集。 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 生成代码操作 */
const handleGenTable = async (row?: Partial<TableVO>) => {
  const currentRows = row ? [row] : selectedRows.value;
  if (!currentRows.length) {
    modal.msgError(t('app.toolGen.selectGenerateData'));
    return;
  }

  const tableNames = currentRows.map(item => item.tableName).filter(Boolean).join(',');
  if (!tableNames) {
    modal.msgError(t('app.toolGen.selectGenerateData'));
    return;
  }
  if (row?.genType === '1' && row.tableName) {
    // 自定义路径生成由后端直接落盘，不走 zip 下载流程。
    await genCode(row.tableName);
    modal.msgSuccess(t('app.toolGen.customPathSuccess', { path: row.genPath || '' }));
    return;
  }
  download.zip('/tool/gen/batchGenCode?tables=' + tableNames, 'ruoyi-net.zip');
};
/** 同步数据库操作 */
const handleSynchDb = async (row: Partial<TableVO>) => {
  if (!row.tableName) {
    modal.msgError(t('app.toolGen.selectSyncData'));
    return;
  }
  await modal.confirm(t('app.toolGen.syncConfirm', { name: row.tableName }));
  await synchDb(row.tableName);
  modal.msgSuccess(t('app.toolGen.syncSuccess'));
};
/** 打开导入表弹窗 */
const openImportTable = () => {
  importRef.value?.show();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  resetExtras: () => {
    resetDateRange();
  },
  afterReset: () => {
    handleQuery();
  }
});
/** 预览按钮 */
const handlePreview = async (row: Partial<TableVO>) => {
  const res = await previewTable(row.tableId);
  preview.value.data = res.data;
  openPreviewDialog();
  preview.value.activeName = 'domain.cs';
};
/** 复制代码成功 */
const copyTextSuccess = () => {
  modal.msgSuccess(t('app.toolGen.copySuccess'));
};
/**
 * 打开代码生成编辑页。
 *
 * @remarks
 * 携带当前页码，编辑页关闭后列表可以回到原分页位置。
 */
const handleEditTable = (row?: Partial<TableVO>) => {
  const tableId = row?.tableId || ids.value[0];
  router.push({
    path: '/tool/gen-edit/index/' + tableId,
    query: { pageNum: queryParams.value.pageNum }
  });
};
/**
 * 删除代码生成配置。
 *
 * @remarks
 * 删除的是生成器元数据，不直接删除数据库表；成功后刷新当前列表。
 */
const handleDelete = async (row?: Partial<TableVO>) => {
  const tableIds = row?.tableId || ids.value;
  await modal.confirm(t('app.toolGen.deleteConfirm', { ids: String(tableIds) }));
  await delTable(tableIds);
  await getList();
  modal.msgSuccess(t('app.common.deleteSuccess'));
};

onMounted(() => {
  const time = route.query.t;
  if (time != null && time != uniqueId.value) {
    uniqueId.value = time as string;
    queryParams.value.pageNum = Number(route.query.pageNum);
    resetDateRange();
    queryFormRef.value?.resetFields();
  }
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.el-tab-pane {
  background-color: #282c34;
  .el-link {
    color: #fff;
  }
}
</style>
