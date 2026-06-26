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
          <el-button type="primary" @click="restoreDefaultGenPath">恢复默认路径</el-button>
        </template>
      </el-input>
    </template>
  </hyn-form>

  <template v-if="infoForm.tplCategory === 'tree'">
    <h4 class="form-header">其他信息</h4>
    <hyn-form ref="treeFormRef" :model="infoForm" :fields="treeInfoFields" label-width="150px" />
  </template>

  <template v-if="infoForm.tplCategory === 'sub'">
    <h4 class="form-header">关联信息</h4>
    <hyn-form ref="subTableFormRef" :model="infoForm" :fields="subTableFields" label-width="150px">
      <template #subTableName>
        <el-select v-model="infoForm.subTableName" placeholder="请选择" @change="handleSubTableChange">
          <el-option
            v-for="table in tables"
            :key="table.tableName"
            :label="table.tableName + '：' + table.tableComment"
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
import { handleTree } from '@/utils/platform';

interface MenuOptionsType {
  menuId: number | string;
  menuName: string;
  children?: MenuOptionsType[];
}

const props = defineProps<{
  info: Partial<DbTableVO>;
  columns: DbColumnVO[];
  tables: DbTableVO[];
}>();

const menuOptions = ref<MenuOptionsType[]>([]);
const baseFormRef = ref<HynFormExpose>();
const treeFormRef = ref<HynFormExpose>();
const subTableFormRef = ref<HynFormExpose>();
const menuTreeProps = { value: 'menuId', label: 'menuName', children: 'children' };

const infoForm = computed(() => props.info);
const availableColumns = computed(() => props.columns ?? []);

const subTableColumns = computed(() => {
  const subTable = props.tables.find(table => table.tableName === infoForm.value.subTableName);
  return subTable?.columns ?? [];
});

const templateCategoryOptions: HynFormOption<GenTemplateCategory>[] = [
  { label: '单表（增删改查）', value: 'crud' },
  { label: '树表（增删改查）', value: 'tree' },
  { label: '主子表（增删改查）', value: 'sub' }
];
const genTypeOptions: HynFormOption[] = [
  { label: 'zip压缩包', value: '0' },
  { label: '自定义路径', value: '1' }
];
const columnOptions = computed<HynFormOption<string>[]>(() =>
  availableColumns.value.map(column => ({
    label: column.columnName + '：' + column.columnComment,
    value: column.columnName
  }))
);
const subTableColumnOptions = computed<HynFormOption<string>[]>(() =>
  subTableColumns.value.map(column => ({
    label: column.columnName + '：' + column.columnComment,
    value: column.columnName
  }))
);

const rules: FormRules<Partial<DbTableVO>> = {
  tplCategory: [{ required: true, message: '请选择生成模板', trigger: 'blur' }],
  packageName: [{ required: true, message: '请输入生成包路径', trigger: 'blur' }],
  moduleName: [{ required: true, message: '请输入生成模块名', trigger: 'blur' }],
  businessName: [{ required: true, message: '请输入生成业务名', trigger: 'blur' }],
  functionName: [{ required: true, message: '请输入生成功能名', trigger: 'blur' }]
};

const baseInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'tplCategory',
    label: '生成模板',
    prop: 'tplCategory',
    type: 'slot'
  },
  {
    key: 'packageName',
    label: '生成包路径',
    prop: 'packageName',
    type: 'input',
    tooltip: '生成在哪个包下，例如 RuoYi.System'
  },
  {
    key: 'moduleName',
    label: '生成模块名',
    prop: 'moduleName',
    type: 'input',
    tooltip: '可理解为子系统名，例如 system'
  },
  {
    key: 'businessName',
    label: '生成业务名',
    prop: 'businessName',
    type: 'input',
    tooltip: '可理解为功能英文名，例如 user'
  },
  {
    key: 'functionName',
    label: '生成功能名',
    prop: 'functionName',
    type: 'input',
    tooltip: '用作类描述，例如 用户'
  },
  {
    key: 'parentMenuId',
    label: '上级菜单',
    prop: 'parentMenuId',
    type: 'treeSelect',
    data: menuOptions.value,
    props: menuTreeProps,
    valueKey: 'menuId',
    placeholder: '请选择系统菜单',
    tooltip: '分配到指定菜单下，例如 系统管理'
  },
  {
    key: 'genType',
    label: '生成代码方式',
    prop: 'genType',
    type: 'radio',
    options: genTypeOptions,
    tooltip: '默认为 zip 压缩包下载，也可以自定义生成路径'
  },
  {
    key: 'genPath',
    label: '自定义路径',
    prop: 'genPath',
    type: 'slot',
    span: 'full',
    tooltip: '填写磁盘绝对路径，若不填写，则生成到当前 Web 项目下',
    visible: model => model.genType === '1'
  }
]);

const treeInfoFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'treeCode',
    label: '树编码字段',
    prop: 'treeCode',
    type: 'select',
    options: columnOptions.value,
    placeholder: '请选择',
    tooltip: '树显示的编码字段名，如：dept_id'
  },
  {
    key: 'treeParentCode',
    label: '树父编码字段',
    prop: 'treeParentCode',
    type: 'select',
    options: columnOptions.value,
    placeholder: '请选择',
    tooltip: '树显示的父编码字段名，如：parent_id'
  },
  {
    key: 'treeName',
    label: '树名称字段',
    prop: 'treeName',
    type: 'select',
    options: columnOptions.value,
    placeholder: '请选择',
    tooltip: '树节点的显示名称字段名，如：dept_name'
  }
]);

const subTableFields = computed<HynFormField<Partial<DbTableVO>>[]>(() => [
  {
    key: 'subTableName',
    label: '关联子表的表名',
    prop: 'subTableName',
    type: 'slot',
    tooltip: '关联子表的表名，如：sys_user'
  },
  {
    key: 'subTableFkName',
    label: '子表关联的外键名',
    prop: 'subTableFkName',
    type: 'select',
    options: subTableColumnOptions.value,
    placeholder: '请选择',
    tooltip: '子表关联的外键名，如：user_id'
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
  getMenuTreeselect();
});
</script>
