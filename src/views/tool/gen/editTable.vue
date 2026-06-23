<template>
  <el-card>
    <el-tabs v-model="activeName">
      <el-tab-pane label="基本信息" name="basic">
        <basic-info-form ref="basicInfo" :info="info" />
      </el-tab-pane>
      <el-tab-pane label="字段信息" name="columnInfo">
        <hyn-table :rows="columns" :columns="columnTableColumns" :row-key="getColumnRowKey" :max-height="tableHeight">
          <template #columnComment="{ row }">
            <el-input v-model="row.columnComment"></el-input>
          </template>
          <template #netType="{ row }">
            <el-select v-model="row.netType">
              <el-option label="long" value="long" />
              <el-option label="string" value="string" />
              <el-option label="int" value="int" />
              <el-option label="double" value="double" />
              <el-option label="decimal" value="decimal" />
              <el-option label="DateTime" value="DateTime" />
              <el-option label="bool" value="bool" />
            </el-select>
          </template>
          <template #netField="{ row }">
            <el-input v-model="row.netField"></el-input>
          </template>
          <template #isInsert="{ row }">
            <el-checkbox v-model="row.isInsert" true-value="1" false-value="0"></el-checkbox>
          </template>
          <template #isEdit="{ row }">
            <el-checkbox v-model="row.isEdit" true-value="1" false-value="0"></el-checkbox>
          </template>
          <template #isList="{ row }">
            <el-checkbox v-model="row.isList" true-value="1" false-value="0"></el-checkbox>
          </template>
          <template #isQuery="{ row }">
            <el-checkbox v-model="row.isQuery" true-value="1" false-value="0"></el-checkbox>
          </template>
          <template #queryType="{ row }">
            <el-select v-model="row.queryType">
              <el-option label="=" value="EQ" />
              <el-option label="!=" value="NE" />
              <el-option label=">" value="GT" />
              <el-option label=">=" value="GTE" />
              <el-option label="<" value="LT" />
              <el-option label="<=" value="LTE" />
              <el-option label="LIKE" value="LIKE" />
              <el-option label="BETWEEN" value="BETWEEN" />
            </el-select>
          </template>
          <template #isRequired="{ row }">
            <el-checkbox v-model="row.isRequired" true-value="1" false-value="0"></el-checkbox>
          </template>
          <template #htmlType="{ row }">
            <el-select v-model="row.htmlType" @change="handleHtmlTypeChange(row)">
              <el-option label="文本框" value="input" />
              <el-option label="文本域" value="textarea" />
              <el-option label="下拉框" value="select" />
              <el-option label="单选框" value="radio" />
              <el-option label="复选框" value="checkbox" />
              <el-option label="日期控件" value="datetime" />
              <el-option label="图片上传" value="imageUpload" />
              <el-option label="文件上传" value="fileUpload" />
              <el-option label="富文本控件" value="editor" />
            </el-select>
          </template>
          <template #dictType="{ row }">
            <el-select
              v-model="row.dictType"
              clearable
              filterable
              placeholder="请选择"
              value-on-clear=""
              :disabled="!supportsDictHtmlType(row.htmlType)"
            >
              <el-option
                v-for="dict in dictOptions"
                :key="dict.dictType"
                :label="dict.dictName"
                :value="dict.dictType"
              >
                <span style="float: left">{{ dict.dictName }}</span>
                <span style="float: right; color: #8492a6; font-size: 13px">{{ dict.dictType }}</span>
              </el-option>
            </el-select>
          </template>
        </hyn-table>
      </el-tab-pane>
      <el-tab-pane label="生成信息" name="genInfo">
        <gen-info-form ref="genInfo" :info="info" :columns="columns" :tables="tables" />
      </el-tab-pane>
    </el-tabs>
    <el-form label-width="100px">
      <div style="text-align: center; margin-left: -100px; margin-top: 10px">
        <el-button type="primary" @click="submitForm()">提交</el-button>
        <el-button @click="close()">返回</el-button>
      </div>
    </el-form>
  </el-card>
</template>

<script setup name="GenEdit" lang="ts">
import { useRoute } from 'vue-router';
import { optionselect as getDictOptionselect } from '@/api/system/dict/type';
import { DictTypeVO } from '@/api/system/dict/type/types';
import { getGenTable, updateGenTable } from '@/api/tool/gen';
import type { DbColumnVO, DbTableForm, DbTableVO } from '@/api/tool/gen/types';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import BasicInfoForm from './basicInfoForm.vue';
import GenInfoForm from './genInfoForm.vue';

const route = useRoute();
const activeName = ref('columnInfo');
const tableHeight = ref(document.documentElement.scrollHeight - 245 + 'px');
const columns = ref<DbColumnVO[]>([]);
const dictOptions = ref<DictTypeVO[]>([]);
const info = ref<Partial<DbTableVO>>({});
const tables = ref<DbTableVO[]>([]);
const DICT_HTML_TYPES = ['select', 'radio', 'checkbox'];

const basicInfo = ref<InstanceType<typeof BasicInfoForm>>();
const genInfo = ref<InstanceType<typeof GenInfoForm>>();
const columnTableColumns: HynTableColumn<DbColumnVO>[] = [
  { key: 'index', label: '序号', type: 'index', minWidth: '5%', tooltip: false },
  { key: 'columnName', label: '字段列名', prop: 'columnName', minWidth: '10%' },
  { key: 'columnComment', label: '字段描述', minWidth: '10%', slot: 'columnComment' },
  { key: 'columnType', label: '物理类型', prop: 'columnType', minWidth: '10%' },
  { key: 'netType', label: '.Net类型', minWidth: '11%', slot: 'netType' },
  { key: 'netField', label: '.Net属性', minWidth: '10%', slot: 'netField' },
  { key: 'isInsert', label: '插入', minWidth: '5%', slot: 'isInsert' },
  { key: 'isEdit', label: '编辑', minWidth: '5%', slot: 'isEdit' },
  { key: 'isList', label: '列表', minWidth: '5%', slot: 'isList' },
  { key: 'isQuery', label: '查询', minWidth: '5%', slot: 'isQuery' },
  { key: 'queryType', label: '查询方式', minWidth: '10%', slot: 'queryType' },
  { key: 'isRequired', label: '必填', minWidth: '5%', slot: 'isRequired' },
  { key: 'htmlType', label: '显示类型', minWidth: '12%', slot: 'htmlType' },
  { key: 'dictType', label: '字典类型', minWidth: '12%', slot: 'dictType' }
];

const supportsDictHtmlType = (htmlType?: string) => DICT_HTML_TYPES.includes(htmlType ?? '');

const normalizeColumnDictType = (column: Partial<DbColumnVO>) => {
  if (!supportsDictHtmlType(String(column.htmlType ?? ''))) {
    column.dictType = '';
  }
};

const handleHtmlTypeChange = (column: Partial<DbColumnVO>) => {
  normalizeColumnDictType(column);
};

/** 返回代码生成字段稳定主键，供 HynTable 维护行复用。 */
const getColumnRowKey = (row: DbColumnVO): HynTableKey => row.columnId;

/** 提交按钮 */
const submitForm = async () => {
  const basicOk = (await basicInfo.value?.validate()) ?? false;
  const genOk = (await genInfo.value?.validate()) ?? false;
  if (!basicOk || !genOk) {
    modal.msgError('表单校验未通过，请重新检查提交内容');
    return;
  }
  columns.value.forEach(normalizeColumnDictType);
  const genTable = {
    ...info.value,
    columns: columns.value,
    params: {
      treeCode: info.value.treeCode,
      treeName: info.value.treeName,
      treeParentCode: info.value.treeParentCode,
      parentMenuId: info.value.parentMenuId
    }
  } as DbTableForm;
  const response = await updateGenTable(genTable);
  modal.msgSuccess(response.msg ?? '');
  if (response.code === 200) {
    close();
  }
};

const close = () => {
  tab.closeOpenPage({
    path: '/tool/gen',
    query: { t: Date.now().toString(), pageNum: route.query.pageNum }
  });
};

onMounted(async () => {
  const tableId = route.params?.tableId as string | undefined;
  if (!tableId) return;
  const res = await getGenTable(tableId);
  const detail = res.data;
  if (!detail) return;
  columns.value = (detail.rows ?? []).map(column => {
    const item = { ...column };
    normalizeColumnDictType(item);
    return item;
  });
  info.value = {
    ...detail.info,
    genType: detail.info.genType ?? '0',
    genPath: detail.info.genPath ?? '/'
  };
  tables.value = detail.tables ?? [];
  const response = await getDictOptionselect();
  dictOptions.value = response.data;
});
</script>
