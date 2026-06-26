<template>
  <hyn-form ref="formRef" :model="infoForm" :fields="basicInfoFields" :rules="rules" label-width="150px" />
</template>

<script setup lang="ts">
import type { FormRules } from 'element-plus';
import type { DbTableVO } from '@/api/tool/gen/types';
import type { HynFormExpose, HynFormField } from '@/components/Hyn/types';

const props = defineProps<{
  info: Partial<DbTableVO>;
}>();

const infoForm = computed(() => props.info);
const formRef = ref<HynFormExpose>();

const rules: FormRules<Partial<DbTableVO>> = {
  tableName: [{ required: true, message: '请输入表名称', trigger: 'blur' }],
  tableComment: [{ required: true, message: '请输入表描述', trigger: 'blur' }],
  className: [{ required: true, message: '请输入实体类名称', trigger: 'blur' }],
  functionAuthor: [{ required: true, message: '请输入作者', trigger: 'blur' }]
};

const basicInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  { key: 'tableName', label: '表名称', prop: 'tableName', type: 'input', placeholder: '请输入仓库名称' },
  { key: 'tableComment', label: '表描述', prop: 'tableComment', type: 'input', placeholder: '请输入' },
  { key: 'className', label: '实体类名称', prop: 'className', type: 'input', placeholder: '请输入' },
  { key: 'functionAuthor', label: '作者', prop: 'functionAuthor', type: 'input', placeholder: '请输入' },
  { key: 'remark', label: '备注', prop: 'remark', type: 'textarea', placeholder: '请输入', rows: 3 }
]);

/** 校验代码生成基础信息表单，供父级提交前串行检查。 */
async function validate(): Promise<boolean> {
  return (await formRef.value?.validate()) ?? false;
}

defineExpose({ validate });
</script>
