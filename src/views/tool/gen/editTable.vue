<template>
  <el-card>
    <el-tabs v-model="activeName">
      <el-tab-pane :label="t('app.toolGen.tab.basicInfo')" name="basic">
        <basic-info-form ref="basicInfo" :info="info" />
      </el-tab-pane>
      <el-tab-pane :label="t('app.toolGen.tab.columnInfo')" name="columnInfo">
        <hyn-table :rows="columns" :columns="columnTableColumns" :row-key="getColumnRowKey" :max-height="tableHeight">
          <template #columnComment="{ row }">
            <el-input v-model="row.columnComment"></el-input>
          </template>
          <template #netType="{ row }">
            <el-select v-model="row.netType">
              <el-option v-for="option in netTypeOptions" :key="option.value" :label="option.label" :value="option.value" />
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
              <el-option v-for="option in htmlTypeOptions" :key="option.value" :label="option.label" :value="option.value" />
            </el-select>
          </template>
          <template #dictType="{ row }">
            <el-select
              v-model="row.dictType"
              clearable
              filterable
              :placeholder="t('app.toolGen.placeholder.select')"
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
      <el-tab-pane :label="t('app.toolGen.tab.genInfo')" name="genInfo">
        <gen-info-form ref="genInfo" :info="info" :columns="columns" :tables="tables" />
      </el-tab-pane>
    </el-tabs>
    <el-form label-width="100px">
      <div style="text-align: center; margin-left: -100px; margin-top: 10px">
        <el-button type="primary" @click="submitForm()">{{ t('app.common.submit') }}</el-button>
        <el-button @click="close()">{{ t('app.common.back') }}</el-button>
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
import type { HynFormOption, HynTableColumn, HynTableKey } from '@/components/Hyn/types';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useAppI18n } from '@/utils/i18n';
import BasicInfoForm from './basicInfoForm.vue';
import GenInfoForm from './genInfoForm.vue';

const route = useRoute();
const { t } = useAppI18n();
const activeName = ref('columnInfo');
const tableHeight = ref(document.documentElement.scrollHeight - 245 + 'px');
const columns = ref<DbColumnVO[]>([]);
const dictOptions = ref<DictTypeVO[]>([]);
const info = ref<Partial<DbTableVO>>({});
const tables = ref<DbTableVO[]>([]);
const DICT_HTML_TYPES = ['select', 'radio', 'checkbox'];

const basicInfo = ref<InstanceType<typeof BasicInfoForm>>();
const genInfo = ref<InstanceType<typeof GenInfoForm>>();
const netTypeOptions = computed<HynFormOption<string>[]>(() => [
  { label: t('app.toolGen.netType.long'), value: 'long' },
  { label: t('app.toolGen.netType.string'), value: 'string' },
  { label: t('app.toolGen.netType.int'), value: 'int' },
  { label: t('app.toolGen.netType.double'), value: 'double' },
  { label: t('app.toolGen.netType.decimal'), value: 'decimal' },
  { label: t('app.toolGen.netType.dateTime'), value: 'DateTime' },
  { label: t('app.toolGen.netType.bool'), value: 'bool' }
]);
const htmlTypeOptions = computed<HynFormOption<string>[]>(() => [
  { label: t('app.toolGen.htmlType.input'), value: 'input' },
  { label: t('app.toolGen.htmlType.textarea'), value: 'textarea' },
  { label: t('app.toolGen.htmlType.select'), value: 'select' },
  { label: t('app.toolGen.htmlType.radio'), value: 'radio' },
  { label: t('app.toolGen.htmlType.checkbox'), value: 'checkbox' },
  { label: t('app.toolGen.htmlType.datetime'), value: 'datetime' },
  { label: t('app.toolGen.htmlType.imageUpload'), value: 'imageUpload' },
  { label: t('app.toolGen.htmlType.fileUpload'), value: 'fileUpload' },
  { label: t('app.toolGen.htmlType.editor'), value: 'editor' }
]);
const columnTableColumns = computed<HynTableColumn<DbColumnVO>[]>(() => [
  { key: 'index', label: t('app.common.index'), type: 'index', minWidth: '5%', tooltip: false },
  { key: 'columnName', label: t('app.toolGen.field.columnName'), prop: 'columnName', minWidth: '10%' },
  { key: 'columnComment', label: t('app.toolGen.field.columnComment'), minWidth: '10%', slot: 'columnComment' },
  { key: 'columnType', label: t('app.toolGen.field.columnType'), prop: 'columnType', minWidth: '10%' },
  { key: 'netType', label: t('app.toolGen.field.netType'), minWidth: '11%', slot: 'netType' },
  { key: 'netField', label: t('app.toolGen.field.netField'), minWidth: '10%', slot: 'netField' },
  { key: 'isInsert', label: t('app.toolGen.field.isInsert'), minWidth: '5%', slot: 'isInsert' },
  { key: 'isEdit', label: t('app.toolGen.field.isEdit'), minWidth: '5%', slot: 'isEdit' },
  { key: 'isList', label: t('app.toolGen.field.isList'), minWidth: '5%', slot: 'isList' },
  { key: 'isQuery', label: t('app.toolGen.field.isQuery'), minWidth: '5%', slot: 'isQuery' },
  { key: 'queryType', label: t('app.toolGen.field.queryType'), minWidth: '10%', slot: 'queryType' },
  { key: 'isRequired', label: t('app.toolGen.field.isRequired'), minWidth: '5%', slot: 'isRequired' },
  { key: 'htmlType', label: t('app.toolGen.field.htmlType'), minWidth: '12%', slot: 'htmlType' },
  { key: 'dictType', label: t('app.toolGen.field.dictType'), minWidth: '12%', slot: 'dictType' }
]);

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
    modal.msgError(t('app.toolGen.validationFailed'));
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
