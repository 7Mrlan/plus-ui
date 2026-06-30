<template>
  <!-- 导入表 -->
  <hyn-dialog v-model="visible" :title="t('app.toolGen.importTitle')" width="1100px" top="5vh" @confirm="handleImportTable" @cancel="closeDialog">
    <el-form ref="queryFormRef" :model="queryParams" :inline="true">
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
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
        <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
      </el-form-item>
    </el-form>
    <el-row>
      <hyn-table
        ref="tableRef"
        v-model:selected-row-keys="selectedRowKeys"
        :rows="dbTableList"
        :columns="importTableColumns"
        :row-key="getDbTableRowKey"
        height="260px"
        selection
        :empty-text="t('app.toolGen.importEmptyText')"
        @row-click="clickRow"
        @selection-change="handleSelectionChange"
      />
      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-row>
  </hyn-dialog>
</template>

<script setup lang="ts">
import { listDbTable, importTable } from '@/api/tool/gen';
import { DbTableQuery, DbTableVO } from '@/api/tool/gen/types';
import type {
  HynTableColumn,
  HynTableExpose,
  HynTableKey,
  HynTableSelectionChange
} from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';

const { t } = useAppI18n();
const total = ref(0);
const visible = ref(false);
const tables = ref<Array<string>>([]);
const dbTableList = ref<Array<DbTableVO>>([]);
const selectedRowKeys = ref<HynTableKey[]>([]);

const tableRef = ref<HynTableExpose>();
const queryFormRef = ref<ElFormInstance>();

const queryParams = reactive<DbTableQuery>({
  pageNum: 1,
  pageSize: 10,
  tableName: '',
  tableComment: ''
});

const emit = defineEmits(['ok']);
const importTableColumns = computed<HynTableColumn<DbTableVO>[]>(() => [
  { key: 'tableName', label: t('app.toolGen.field.tableName'), prop: 'tableName', minWidth: 180 },
  { key: 'tableComment', label: t('app.toolGen.field.tableComment'), prop: 'tableComment', minWidth: 180 },
  { key: 'createTime', label: t('app.toolGen.field.createTime'), prop: 'createTime', type: 'date', width: 180 },
  { key: 'updateTime', label: t('app.toolGen.field.updateTime'), prop: 'updateTime', type: 'date', width: 180 }
]);

/** 查询参数列表 */
const show = () => {
  getList();
  visible.value = true;
};
/** 关闭导入弹窗。 */
const closeDialog = () => {
  visible.value = false;
};

/** 返回数据库表稳定主键，供 HynTable 维护选择状态。 */
const getDbTableRowKey = (row: DbTableVO): HynTableKey => row.tableName;

/** 单击选择行 */
const clickRow = (row: DbTableVO) => {
  // ele bug
  tableRef.value?.toggleRowSelection(row, false);
};
/** 多选框选中数据 */
const handleSelectionChange = (payload: HynTableSelectionChange<DbTableVO>) => {
  tables.value = payload.selectedRows.map(item => item.tableName);
};
/** 查询表数据 */
const getList = async () => {
  const res = await listDbTable(queryParams);
  dbTableList.value = res.data.rows;
  total.value = res.data.total;
};
/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};
/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
};
/** 导入按钮操作 */
const handleImportTable = async () => {
  const tableNames = tables.value.join(',');
  if (tableNames == '') {
    modal.msgError(t('app.toolGen.selectImportTable'));
    return;
  }
  const res = await importTable({
    tables: tableNames
  });
  modal.msgSuccess(res.msg ?? '');
  if (res.code === 200) {
    closeDialog();
    emit('ok');
  }
};

defineExpose({
  show
});
</script>
