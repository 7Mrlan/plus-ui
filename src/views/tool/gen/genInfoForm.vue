<template>
  <hyn-form
    ref="baseFormRef"
    :model="infoForm"
    :fields="baseInfoFields"
    :rules="rules"
    label-width="150px"
  >
    <template #tplCategory>
      <el-select v-model="infoForm.tplCategory" @change="handleTemplateChange">
        <el-option
          v-for="option in templateCategoryOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>
    </template>
    <template #genPath>
      <el-input v-model="infoForm.genPath">
        <template #append>
          <el-button type="primary" @click="restoreDefaultGenPath">{{ t('app.toolGen.restoreDefaultPath') }}</el-button>
        </template>
      </el-input>
    </template>
  </hyn-form>

  <template v-if="infoForm.tplCategory === 'tree'">
    <h4 class="form-header">{{ t('app.toolGen.section.otherInfo') }}</h4>
    <hyn-form ref="treeFormRef" :model="infoForm" :fields="treeInfoFields" label-width="150px" />
  </template>

  <template v-if="infoForm.tplCategory === 'sub'">
    <h4 class="form-header">{{ t('app.toolGen.section.relationInfo') }}</h4>
    <hyn-form ref="subTableFormRef" :model="infoForm" :fields="subTableFields" label-width="150px">
      <template #subTableName>
        <el-select v-model="infoForm.subTableName" :placeholder="t('app.toolGen.placeholder.select')" @change="handleSubTableChange">
          <el-option
            v-for="table in tables"
            :key="table.tableName"
            :label="formatBackendNameComment(table.tableName, table.tableComment)"
            :value="table.tableName"
          />
        </el-select>
      </template>
    </hyn-form>
  </template>
</template>

<script setup lang="ts">
import type { FormRules } from 'element-plus';
import { listMenu } from '@/api/system/menu';
import type { MenuVO } from '@/api/system/menu/types';
import type { DbColumnVO, DbTableVO, GenTemplateCategory } from '@/api/tool/gen/types';
import type { HynFormExpose, HynFormField, HynFormOption } from '@/components/Hyn/types';
import { useAppI18n } from '@/utils/i18n';
import { handleTree } from '@/utils/platform';

/**
 * 生成器父菜单选择树节点。
 *
 * @remarks
 * 字段名沿用 Hyn treeSelect 绑定，保存时只提交 `parentMenuId`。
 */
interface MenuOptionsType {
  menuId: number | string;
  menuName: string;
  children?: MenuOptionsType[];
}

const props = defineProps<{
  /** 代码生成表配置对象，父编辑页持有引用，本组件编辑生成策略字段。 */
  info: Partial<DbTableVO>;
  /** 当前表的字段列表，用于树模板字段映射下拉。 */
  columns: DbColumnVO[];
  /** 可选子表列表，用于主子表模板选择关联表和外键字段。 */
  tables: DbTableVO[];
}>();

const { t } = useAppI18n();
// 菜单选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const menuOptions = ref<MenuOptionsType[]>([]);
const baseFormRef = ref<HynFormExpose>();
const treeFormRef = ref<HynFormExpose>();
const subTableFormRef = ref<HynFormExpose>();
const menuTreeProps = { value: 'menuId', label: 'menuName', children: 'children' };

/** 生成信息表单直接编辑父组件传入的生成表配置对象。 */
const infoForm = computed(() => props.info);
// 可选字段列表来自主表列配置，子表下拉只能使用这份过滤后的候选集。
const availableColumns = computed(() => props.columns ?? []);

// 子表表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const subTableColumns = computed(() => {
  const subTable = props.tables.find(table => table.tableName === infoForm.value.subTableName);
  return subTable?.columns ?? [];
});

const formatBackendNameComment = (name: string, comment: string): string => t('app.toolGen.valuePair', { name, comment });

// 模板类型选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const templateCategoryOptions = computed<HynFormOption<GenTemplateCategory>[]>(() => [
  { label: t('app.toolGen.templateCategory.crud'), value: 'crud' },
  { label: t('app.toolGen.templateCategory.tree'), value: 'tree' },
  { label: t('app.toolGen.templateCategory.sub'), value: 'sub' }
]);
// 生成方式选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const genTypeOptions = computed<HynFormOption[]>(() => [
  { label: t('app.toolGen.genType.zip'), value: '0' },
  { label: t('app.toolGen.genType.customPath'), value: '1' }
]);
// 字段列选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const columnOptions = computed<HynFormOption<string>[]>(() =>
  availableColumns.value.map(column => ({
    label: formatBackendNameComment(column.columnName, column.columnComment),
    value: column.columnName
  }))
);
// 子表选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const subTableColumnOptions = computed<HynFormOption<string>[]>(() =>
  subTableColumns.value.map(column => ({
    label: formatBackendNameComment(column.columnName, column.columnComment),
    value: column.columnName
  }))
);

// 代码生成基础配置决定输出路径和菜单归属，提交前必须由这组规则兜住必填契约。
const rules = computed<FormRules<Partial<DbTableVO>>>(() => ({
  tplCategory: [{ required: true, message: t('app.toolGen.rule.tplCategory'), trigger: 'blur' }],
  packageName: [{ required: true, message: t('app.toolGen.rule.packageName'), trigger: 'blur' }],
  moduleName: [{ required: true, message: t('app.toolGen.rule.moduleName'), trigger: 'blur' }],
  businessName: [{ required: true, message: t('app.toolGen.rule.businessName'), trigger: 'blur' }],
  functionName: [{ required: true, message: t('app.toolGen.rule.functionName'), trigger: 'blur' }]
}));

// 基础信息字段承载生成模板、包路径和模块名，集中配置可避免模板页散落生成契约。
const baseInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'tplCategory',
    label: t('app.toolGen.field.tplCategory'),
    prop: 'tplCategory',
    type: 'slot'
  },
  {
    key: 'packageName',
    label: t('app.toolGen.field.packageName'),
    prop: 'packageName',
    type: 'input',
    tooltip: t('app.toolGen.tooltip.packageName')
  },
  {
    key: 'moduleName',
    label: t('app.toolGen.field.moduleName'),
    prop: 'moduleName',
    type: 'input',
    tooltip: t('app.toolGen.tooltip.moduleName')
  },
  {
    key: 'businessName',
    label: t('app.toolGen.field.businessName'),
    prop: 'businessName',
    type: 'input',
    tooltip: t('app.toolGen.tooltip.businessName')
  },
  {
    key: 'functionName',
    label: t('app.toolGen.field.functionName'),
    prop: 'functionName',
    type: 'input',
    tooltip: t('app.toolGen.tooltip.functionName')
  },
  {
    key: 'parentMenuId',
    label: t('app.toolGen.field.parentMenuId'),
    prop: 'parentMenuId',
    type: 'treeSelect',
    data: menuOptions.value,
    props: menuTreeProps,
    valueKey: 'menuId',
    placeholder: t('app.toolGen.placeholder.parentMenuId'),
    tooltip: t('app.toolGen.tooltip.parentMenuId')
  },
  {
    key: 'genType',
    label: t('app.toolGen.field.genType'),
    prop: 'genType',
    type: 'radio',
    options: genTypeOptions.value,
    tooltip: t('app.toolGen.tooltip.genType')
  },
  {
    key: 'genPath',
    label: t('app.toolGen.field.genPath'),
    prop: 'genPath',
    type: 'slot',
    span: 'full',
    tooltip: t('app.toolGen.tooltip.genPath'),
    visible: model => model.genType === '1'
  }
]);

// 树表字段只在树结构生成模式下使用，单独配置能保护普通 CRUD 生成流程不受影响。
const treeInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'treeCode',
    label: t('app.toolGen.field.treeCode'),
    prop: 'treeCode',
    type: 'select',
    options: columnOptions.value,
    placeholder: t('app.toolGen.placeholder.select'),
    tooltip: t('app.toolGen.tooltip.treeCode')
  },
  {
    key: 'treeParentCode',
    label: t('app.toolGen.field.treeParentCode'),
    prop: 'treeParentCode',
    type: 'select',
    options: columnOptions.value,
    placeholder: t('app.toolGen.placeholder.select'),
    tooltip: t('app.toolGen.tooltip.treeParentCode')
  },
  {
    key: 'treeName',
    label: t('app.toolGen.field.treeName'),
    prop: 'treeName',
    type: 'select',
    options: columnOptions.value,
    placeholder: t('app.toolGen.placeholder.select'),
    tooltip: t('app.toolGen.tooltip.treeName')
  }
]);

// 子表表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const subTableFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'subTableName',
    label: t('app.toolGen.field.subTableName'),
    prop: 'subTableName',
    type: 'slot',
    tooltip: t('app.toolGen.tooltip.subTableName')
  },
  {
    key: 'subTableFkName',
    label: t('app.toolGen.field.subTableFkName'),
    prop: 'subTableFkName',
    type: 'select',
    options: subTableColumnOptions.value,
    placeholder: t('app.toolGen.placeholder.select'),
    tooltip: t('app.toolGen.tooltip.subTableFkName')
  }
]);

/** 查询菜单下拉树结构，供生成器绑定上级菜单。 */
const getMenuTreeselect = async () => {
  const res = await listMenu();
  menuOptions.value = handleTree<MenuOptionsType>(res.data as unknown as MenuVO[], 'menuId');
};

/** 切换模板时清理不属于当前模板的后端字段。 */
const handleTemplateChange = (value: GenTemplateCategory) => {
  if (value !== 'sub') {
    infoForm.value.subTableName = '';
    infoForm.value.subTableFkName = '';
  }
  if (value !== 'tree') {
    infoForm.value.treeCode = '';
    infoForm.value.treeName = '';
    infoForm.value.treeParentCode = '';
  }
};

/** 选择子表后清空旧外键，避免提交到不匹配的子表字段。 */
const handleSubTableChange = () => {
  infoForm.value.subTableFkName = '';
};

/** 恢复生成路径到后端约定的默认根路径。 */
const restoreDefaultGenPath = () => {
  infoForm.value.genPath = '/';
};

/** 校验生成信息表单。 */
async function validate(): Promise<boolean> {
  const baseValid = (await baseFormRef.value?.validate()) ?? false;
  const treeValid = infoForm.value.tplCategory === 'tree' ? ((await treeFormRef.value?.validate()) ?? false) : true;
  const subTableValid =
    infoForm.value.tplCategory === 'sub' ? ((await subTableFormRef.value?.validate()) ?? false) : true;
  return baseValid && treeValid && subTableValid;
}

defineExpose({ validate });

onMounted(() => {
  // 父菜单树是生成配置的基础选项，组件挂载后加载一次即可供 slot 表单使用。
  getMenuTreeselect();
});
</script>
