<template>
  <el-form ref="formRef" :model="infoForm" :rules="rules" label-width="150px">
    <el-row>
      <el-col :span="12">
        <el-form-item prop="tplCategory">
          <template #label>生成模板</template>
          <el-select v-model="infoForm.tplCategory" @change="handleTemplateChange">
            <el-option label="单表（增删改查）" value="crud" />
            <el-option label="树表（增删改查）" value="tree" />
            <el-option label="主子表（增删改查）" value="sub" />
          </el-select>
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item prop="packageName">
          <template #label>
            生成包路径
            <el-tooltip content="生成在哪个包下，例如 RuoYi.System" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-input v-model="infoForm.packageName" />
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item prop="moduleName">
          <template #label>
            生成模块名
            <el-tooltip content="可理解为子系统名，例如 system" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-input v-model="infoForm.moduleName" />
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item prop="businessName">
          <template #label>
            生成业务名
            <el-tooltip content="可理解为功能英文名，例如 user" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-input v-model="infoForm.businessName" />
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item prop="functionName">
          <template #label>
            生成功能名
            <el-tooltip content="用作类描述，例如 用户" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-input v-model="infoForm.functionName" />
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item>
          <template #label>
            上级菜单
            <el-tooltip content="分配到指定菜单下，例如 系统管理" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-tree-select
            v-model="infoForm.parentMenuId"
            :data="menuOptions"
            :props="menuTreeProps"
            value-key="menuId"
            node-key="menuId"
            placeholder="请选择系统菜单"
            check-strictly
            filterable
            clearable
            highlight-current
          />
        </el-form-item>
      </el-col>

      <el-col :span="12">
        <el-form-item prop="genType">
          <template #label>
            生成代码方式
            <el-tooltip content="默认为 zip 压缩包下载，也可以自定义生成路径" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-radio-group v-model="infoForm.genType">
            <el-radio value="0">zip压缩包</el-radio>
            <el-radio value="1">自定义路径</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-col>

      <el-col v-if="infoForm.genType === '1'" :span="24">
        <el-form-item prop="genPath">
          <template #label>
            自定义路径
            <el-tooltip content="填写磁盘绝对路径，若不填写，则生成到当前 Web 项目下" placement="top">
              <el-icon><question-filled /></el-icon>
            </el-tooltip>
          </template>
          <el-input v-model="infoForm.genPath">
            <template #append>
              <el-button type="primary" @click="infoForm.genPath = '/'">恢复默认路径</el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-col>
    </el-row>

    <template v-if="infoForm.tplCategory === 'tree'">
      <h4 class="form-header">其他信息</h4>
      <el-row>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              树编码字段
              <el-tooltip content="树显示的编码字段名，如：dept_id" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
            </template>
            <el-select v-model="infoForm.treeCode" placeholder="请选择">
              <el-option
                v-for="column in availableColumns"
                :key="column.columnName"
                :label="column.columnName + '：' + column.columnComment"
                :value="column.columnName"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              树父编码字段
              <el-tooltip content="树显示的父编码字段名，如：parent_id" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
            </template>
            <el-select v-model="infoForm.treeParentCode" placeholder="请选择">
              <el-option
                v-for="column in availableColumns"
                :key="column.columnName"
                :label="column.columnName + '：' + column.columnComment"
                :value="column.columnName"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              树名称字段
              <el-tooltip content="树节点的显示名称字段名，如：dept_name" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
            </template>
            <el-select v-model="infoForm.treeName" placeholder="请选择">
              <el-option
                v-for="column in availableColumns"
                :key="column.columnName"
                :label="column.columnName + '：' + column.columnComment"
                :value="column.columnName"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
    </template>

    <template v-if="infoForm.tplCategory === 'sub'">
      <h4 class="form-header">关联信息</h4>
      <el-row>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              关联子表的表名
              <el-tooltip content="关联子表的表名，如：sys_user" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
            </template>
            <el-select v-model="infoForm.subTableName" placeholder="请选择" @change="handleSubTableChange">
              <el-option
                v-for="table in tables"
                :key="table.tableName"
                :label="table.tableName + '：' + table.tableComment"
                :value="table.tableName"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item>
            <template #label>
              子表关联的外键名
              <el-tooltip content="子表关联的外键名，如：user_id" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
            </template>
            <el-select v-model="infoForm.subTableFkName" placeholder="请选择">
              <el-option
                v-for="column in subTableColumns"
                :key="column.columnName"
                :label="column.columnName + '：' + column.columnComment"
                :value="column.columnName"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
    </template>
  </el-form>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { listMenu } from '@/api/system/menu';
import type { MenuVO } from '@/api/system/menu/types';
import type { DbColumnVO, DbTableVO, GenTemplateCategory } from '@/api/tool/gen/types';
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
const formRef = ref<FormInstance>();
const menuTreeProps = { value: 'menuId', label: 'menuName', children: 'children' };

const infoForm = computed(() => props.info);
const availableColumns = computed(() => props.columns ?? []);

const subTableColumns = computed(() => {
  const subTable = props.tables.find(table => table.tableName === infoForm.value.subTableName);
  return subTable?.columns ?? [];
});

const rules: FormRules<Partial<DbTableVO>> = {
  tplCategory: [{ required: true, message: '请选择生成模板', trigger: 'blur' }],
  packageName: [{ required: true, message: '请输入生成包路径', trigger: 'blur' }],
  moduleName: [{ required: true, message: '请输入生成模块名', trigger: 'blur' }],
  businessName: [{ required: true, message: '请输入生成业务名', trigger: 'blur' }],
  functionName: [{ required: true, message: '请输入生成功能名', trigger: 'blur' }]
};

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

/** 校验生成信息表单。 */
async function validate(): Promise<boolean> {
  if (!formRef.value) return false;
  try {
    await formRef.value.validate();
    return true;
  } catch {
    return false;
  }
}

defineExpose({ validate });

onMounted(() => {
  getMenuTreeselect();
});
</script>
