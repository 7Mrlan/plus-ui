<template>
  <hyn-form ref="formRef" :model="infoForm" :fields="basicInfoFields" :rules="rules" label-width="150px" />
</template>

<script setup lang="ts">
import type { FormRules } from 'element-plus';
import type { DbTableVO } from '@/api/tool/gen/types';
import type { HynFormExpose, HynFormField } from '@/components/Hyn/types';
import { useAppI18n } from '@/utils/i18n';

const props = defineProps<{
  /** 代码生成表配置对象，父编辑页持有引用，本组件直接编辑基础信息字段。 */
  info: Partial<DbTableVO>;
}>();

const { t } = useAppI18n();
/** 基本信息表单直接编辑父组件传入的生成表配置对象。 */
const infoForm = computed(() => props.info);
const formRef = ref<HynFormExpose>();

// 基础信息校验保护生成入口的表名和业务名，缺失时不能继续生成前端文件。
const rules = computed<FormRules<Partial<DbTableVO>>>(() => ({
  tableName: [{ required: true, message: t('app.toolGen.rule.tableName'), trigger: 'blur' }],
  tableComment: [{ required: true, message: t('app.toolGen.rule.tableComment'), trigger: 'blur' }],
  className: [{ required: true, message: t('app.toolGen.rule.className'), trigger: 'blur' }],
  functionAuthor: [{ required: true, message: t('app.toolGen.rule.functionAuthor'), trigger: 'blur' }]
}));

// 基础信息表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const basicInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'tableName',
    label: t('app.toolGen.field.tableName'),
    prop: 'tableName',
    type: 'input',
    placeholder: t('app.toolGen.placeholder.tableName')
  },
  {
    key: 'tableComment',
    label: t('app.toolGen.field.tableComment'),
    prop: 'tableComment',
    type: 'input',
    placeholder: t('app.toolGen.placeholder.tableComment')
  },
  {
    key: 'className',
    label: t('app.toolGen.field.className'),
    prop: 'className',
    type: 'input',
    placeholder: t('app.toolGen.placeholder.className')
  },
  {
    key: 'functionAuthor',
    label: t('app.toolGen.field.functionAuthor'),
    prop: 'functionAuthor',
    type: 'input',
    placeholder: t('app.toolGen.placeholder.functionAuthor')
  },
  {
    key: 'remark',
    label: t('app.common.remark'),
    prop: 'remark',
    type: 'textarea',
    placeholder: t('app.toolGen.placeholder.genericInput'),
    rows: 3
  }
]);

/** 校验代码生成基础信息表单，供父级提交前串行检查。 */
async function validate(): Promise<boolean> {
  return (await formRef.value?.validate()) ?? false;
}

defineExpose({ validate });
</script>
