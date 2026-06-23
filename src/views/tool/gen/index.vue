<template>
  <div class="p-2 app-container tool-gen-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">Search Filters</span>
              <h3>筛选条件</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="表名称" prop="tableName">
            <el-input v-model="queryParams.tableName" placeholder="请输入表名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="表描述" prop="tableComment">
            <el-input
              v-model="queryParams.tableComment"
              placeholder="请输入表描述"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item label="创建时间" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD"
              type="daterange"
              range-separator="-"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
            ></el-date-picker>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Code Generator</span>
            <h3>数据表列表</h3>
            <p>共 {{ total }} 条记录，支持导入表结构、同步数据库和代码预览生成。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['tool:gen:code']" type="primary" plain icon="Download" @click="handleGenTable()">
              生成
            </el-button>
            <el-button v-hasPermi="['tool:gen:import']" type="info" plain icon="Upload" @click="openImportTable">
              导入
            </el-button>
            <el-button
              v-hasPermi="['tool:gen:edit']"
              type="success"
              plain
              icon="Edit"
              :disabled="single"
              @click="handleEditTable()"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['tool:gen:remove']"
              type="danger"
              plain
              icon="Delete"
              :disabled="multiple"
              @click="handleDelete()"
            >
              删除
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
        empty-text="暂无数据表"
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
      :title="dialog.title"
      width="80%"
      top="5vh"
      :show-footer="false"
      class="scrollbar"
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
            &nbsp;复制
          </el-link>
          <highlightjs :code="value" />
        </el-tab-pane>
      </el-tabs>
    </hyn-dialog>
    <import-table ref="importRef" @ok="handleQuery" />
  </div>
</template>

<script setup name="Gen" lang="ts">
import { Delete, Download, Edit, Refresh, View } from '@element-plus/icons-vue';
import { useRoute } from 'vue-router';
import { delTable, genCode, listTable, previewTable, synchDb } from '@/api/tool/gen';
import { TableQuery, TableVO } from '@/api/tool/gen/types';
import HynDialog from '@/components/HynDialog/index.vue';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange } from '@/components/HynTable/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import download from '@/plugins/download';
import modal from '@/plugins/modal';
import router from '@/router';
import ImportTable from './importTable.vue';

const route = useRoute();

const tableList = ref<TableVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const { dateRange, applyDateRange, resetDateRange } = useDateRangeQuery();
const uniqueId = ref('');

const queryFormRef = ref<ElFormInstance>();
const importRef = ref<InstanceType<typeof ImportTable>>();
const selectedRows = ref<TableVO[]>([]);
const selectedRowKeys = ref<HynTableKey[]>([]);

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
const { dialog, openDialog: openPreviewDialog } = useDialogState('代码预览');
const genTableColumns = computed<HynTableColumn<TableVO>[]>(() => [
  {
    key: 'index',
    label: '序号',
    width: 50,
    tooltip: false,
    formatter: ({ rowIndex }) => String((queryParams.value.pageNum - 1) * queryParams.value.pageSize + rowIndex + 1)
  },
  { key: 'tableName', label: '表名称', prop: 'tableName', minWidth: 160 },
  { key: 'tableComment', label: '表描述', prop: 'tableComment', minWidth: 180 },
  { key: 'className', label: '实体', prop: 'className', minWidth: 160 },
  { key: 'createTime', label: '创建时间', prop: 'createTime', type: 'date', width: 160 },
  { key: 'updateTime', label: '更新时间', prop: 'updateTime', type: 'date', width: 160 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'preview',
        label: '预览',
        icon: View,
        permissions: ['tool:gen:preview'],
        onClick: handlePreview
      },
      {
        key: 'edit',
        label: '编辑',
        icon: Edit,
        permissions: ['tool:gen:edit'],
        onClick: handleEditTable
      },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['tool:gen:remove'],
        onClick: handleDelete
      },
      {
        key: 'sync',
        label: '同步',
        icon: Refresh,
        permissions: ['tool:gen:edit'],
        onClick: handleSynchDb
      },
      {
        key: 'gen',
        label: '生成代码',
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
    tableList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};
/** 生成代码操作 */
const handleGenTable = async (row?: Partial<TableVO>) => {
  const currentRows = row ? [row] : selectedRows.value;
  if (!currentRows.length) {
    modal.msgError('请选择要生成的数据');
    return;
  }

  const tableNames = currentRows.map(item => item.tableName).filter(Boolean).join(',');
  if (!tableNames) {
    modal.msgError('请选择要生成的数据');
    return;
  }
  if (row?.genType === '1' && row.tableName) {
    await genCode(row.tableName);
    modal.msgSuccess('成功生成到自定义路径：' + (row.genPath || ''));
    return;
  }
  download.zip('/tool/gen/batchGenCode?tables=' + tableNames, 'ruoyi-net.zip');
};
/** 同步数据库操作 */
const handleSynchDb = async (row: Partial<TableVO>) => {
  if (!row.tableName) {
    modal.msgError('请选择要同步的数据');
    return;
  }
  await modal.confirm('确认要强制同步"' + row.tableName + '"表结构吗？');
  await synchDb(row.tableName);
  modal.msgSuccess('同步成功');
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
  modal.msgSuccess('复制成功');
};
/** 修改按钮操作 */
const handleEditTable = (row?: Partial<TableVO>) => {
  const tableId = row?.tableId || ids.value[0];
  router.push({
    path: '/tool/gen-edit/index/' + tableId,
    query: { pageNum: queryParams.value.pageNum }
  });
};
/** 删除按钮操作 */
const handleDelete = async (row?: Partial<TableVO>) => {
  const tableIds = row?.tableId || ids.value;
  await modal.confirm('是否确认删除表编号为"' + tableIds + '"的数据项？');
  await delTable(tableIds);
  await getList();
  modal.msgSuccess('删除成功');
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
