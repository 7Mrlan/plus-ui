<template>
  <div class="p-2 app-container system-menu-page">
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
          <el-form-item label="菜单名称" prop="menuName">
            <el-input
              v-model="queryParams.menuName"
              placeholder="请输入菜单名称"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item label="归属应用" prop="appId">
            <el-select v-model="queryParams.appId" placeholder="请选择归属应用" clearable filterable>
              <el-option
                v-for="application in applicationOptions"
                :key="application.value"
                :label="application.label"
                :value="application.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="菜单状态" clearable>
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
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
            <span class="panel-kicker">Menu Dataset</span>
            <h3>菜单列表</h3>
            <p>支持树形加载、图标选择和目录/菜单/按钮三级维护。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['system:menu:add']" type="primary" plain icon="Plus" @click="handleAdd()">
              新增
            </el-button>
            <el-button v-hasPermi="['system:menu:import']" type="info" plain icon="Upload" @click="handleImport">
              导入
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <hyn-virtual-tree-table
        :rows="visibleMenuRows"
        :columns="menuTableColumns"
        :loading="loading && menuList.length === 0"
        :busy="expanding"
        :busy-text="expandBusyText"
        :progress="expandProgress"
        empty-text="暂无菜单数据"
        @toggle-row="handleToggleMenuRow"
      >
        <template #menuName="{ row }">
          <div class="menu-name-cell">
            <svg-icon v-if="row.icon" :icon-class="row.icon" />
            <span class="menu-name-text">{{ row.menuName }}</span>
          </div>
        </template>
        <template #menuType="{ row }">
          <el-tag :type="getMenuTypeMeta(row).type" size="small">
            {{ getMenuTypeMeta(row).label }}
          </el-tag>
        </template>
        <template #status="{ row }">
          <dict-tag :options="sys_normal_disable" :value="row.status" />
        </template>
      </hyn-virtual-tree-table>
    </el-card>

    <hyn-dialog
      ref="menuDialogRef"
      v-model="dialog.visible"
      :title="dialog.title"
      width="750px"
      destroy-on-close
      :model="form"
      :fields="menuFormFields"
      :rules="rules"
      label-width="100px"
      :form-loading="dialogLoading"
      :confirm-loading="dialogLoading"
      @submit="submitForm"
      @cancel="cancel"
      @closed="reset"
    />

    <hyn-dialog
      v-model="menuImport.open"
      :title="menuImport.title"
      width="430px"
      confirm-text="导入"
      :confirm-loading="menuImport.isUploading"
      destroy-on-close
      @confirm="submitMenuImport"
      @cancel="closeMenuImport"
      @closed="resetMenuImport"
    >
      <el-form ref="menuImportFormRef" :model="menuImportForm" :rules="menuImportRules" label-width="90px">
        <el-form-item label="归属应用" prop="appId">
          <el-select v-model="menuImportForm.appId" placeholder="请选择归属应用" clearable filterable class="w-full">
            <el-option
              v-for="application in applicationOptions"
              :key="application.value"
              :label="application.label"
              :value="application.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item class="upload-container" label="上传文件" required>
          <el-upload
            ref="menuImportUploadRef"
            :limit="1"
            :action="menuImportUploadAction"
            :auto-upload="false"
            accept=".xlsx, .xls"
            drag
            @change="handleMenuImportFileChange"
            @remove="handleMenuImportFileRemove"
          >
            <el-icon class="el-icon--upload">
              <UploadFilled />
            </el-icon>
            <div class="el-upload__text">
              将文件拖到此处，或
              <em>点击选择</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">仅允许导入 xls、xlsx 格式文件。</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
    </hyn-dialog>
  </div>
</template>

<script setup name="Menu" lang="ts">
import type { FormRules, UploadFile } from 'element-plus';
import { Delete, Edit, Plus, UploadFilled } from '@element-plus/icons-vue';
import type { HynDialogExpose, HynDialogField, HynDialogOption, HynVirtualTreeTableColumn } from '@/components/Hyn/types';
import type { AppOAuthAllOption } from '@/api/sso/application/types';
import { listAppOAuthAll } from '@/api/sso/application';
import { addMenu, delMenu, getMenu, importMenu, listMenu, updateMenu } from '@/api/system/menu';
import { MenuForm, MenuQuery, MenuVO } from '@/api/system/menu/types';
import { MenuTypeEnum } from '@/enums/MenuTypeEnum';
import { useLoading } from '@/hooks/async/useLoading';
import { useDialogState } from '@/hooks/dialog/useDialogState';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useHynVirtualTreeTable } from '@/components/Hyn/composables/useHynVirtualTreeTable';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { handleTree } from '@/utils/platform';

interface MenuOptionsType {
  menuId: number;
  menuName: string;
  children: MenuOptionsType[] | undefined;
}

interface ApplicationOption {
  label: string;
  value: string | number;
}

interface MenuImportForm {
  appId: string | number | undefined;
}

const { sys_show_hide, sys_normal_disable } = toRefs<any>(useDict('sys_show_hide', 'sys_normal_disable'));

const menuList = ref<MenuVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const menuOptions = ref<MenuOptionsType[]>([]);
const applicationOptions = ref<ApplicationOption[]>([]);

const queryFormRef = ref<ElFormInstance>();
const menuDialogRef = ref<HynDialogExpose>();
const menuImportFormRef = ref<ElFormInstance>();
const menuImportUploadRef = ref<ElUploadInstance>();
const menuImportUploadAction = '#';
const selectedMenuImportFile = ref<UploadFile>();
const menuImport = reactive({
  open: false,
  title: '菜单导入',
  isUploading: false
});
const menuImportForm = reactive<MenuImportForm>({
  appId: undefined
});
const menuImportRules: FormRules<MenuImportForm> = {
  appId: [{ required: true, message: '请选择归属应用', trigger: 'change' }]
};
const initFormData: MenuForm = {
  appId: undefined,
  path: '',
  menuId: undefined,
  parentId: 0,
  menuName: '',
  icon: '',
  menuType: MenuTypeEnum.M,
  orderNum: 1,
  isFrame: '1',
  isCache: '0',
  visible: '0',
  status: '0',
  query: '',
  activeMenu: '',
  remark: ''
};
const data = reactive<PageData<MenuForm, MenuQuery>>({
  form: { ...initFormData },
  queryParams: {
    appId: undefined,
    menuName: undefined,
    status: undefined
  },
  rules: {
    appId: [{ required: true, message: '请选择归属应用', trigger: 'change' }],
    menuName: [{ required: true, message: '菜单名称不能为空', trigger: 'blur' }],
    orderNum: [{ required: true, message: '菜单顺序不能为空', trigger: 'blur' }],
    path: [{ required: true, message: '路由地址不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<MenuForm, MenuQuery>>(data);
const { dialog, dialogLoading, openDialog, closeDialog, setTitle, withDialogLoading } = useDialogState();
const menuTypeOptions: HynDialogOption[] = [
  { label: '目录', value: MenuTypeEnum.M },
  { label: '菜单', value: MenuTypeEnum.C },
  { label: '按钮', value: MenuTypeEnum.F }
];
const binaryYesNoOptions: HynDialogOption[] = [
  { label: '是', value: '0' },
  { label: '否', value: '1' }
];
const cacheOptions: HynDialogOption[] = [
  { label: '缓存', value: '0' },
  { label: '不缓存', value: '1' }
];
const menuFormFields = computed<HynDialogField<MenuForm>[]>(() => [
  {
    key: 'appId',
    label: '归属应用',
    prop: 'appId',
    type: 'select',
    options: applicationOptions.value,
    placeholder: '请选择归属应用',
    filterable: true
  },
  {
    key: 'parentId',
    label: '上级菜单',
    prop: 'parentId',
    type: 'treeSelect',
    data: menuOptions.value,
    props: { value: 'menuId', label: 'menuName', children: 'children' },
    valueKey: 'menuId',
    placeholder: '选择上级菜单'
  },
  { key: 'menuType', label: '菜单类型', prop: 'menuType', type: 'radio', span: 'full', options: menuTypeOptions },
  {
    key: 'icon',
    label: '菜单图标',
    prop: 'icon',
    type: 'iconSelect',
    span: 'full',
    visible: model => model.menuType !== MenuTypeEnum.F
  },
  { key: 'menuName', label: '菜单名称', prop: 'menuName', type: 'input', placeholder: '请输入菜单名称' },
  { key: 'orderNum', label: '显示排序', prop: 'orderNum', type: 'number', min: 0 },
  {
    key: 'isFrame',
    label: '是否外链',
    prop: 'isFrame',
    type: 'radio',
    tooltip: '选择是外链则路由地址需要以`http(s)://`开头',
    options: binaryYesNoOptions,
    visible: model => model.menuType !== MenuTypeEnum.F
  },
  {
    key: 'path',
    label: '路由地址',
    prop: 'path',
    type: 'input',
    placeholder: '请输入路由地址',
    tooltip: '访问的路由地址，如：`user`，如外网地址需内链访问则以`http(s)://`开头',
    visible: model => model.menuType !== MenuTypeEnum.F
  },
  {
    key: 'component',
    label: '组件路径',
    prop: 'component',
    type: 'input',
    placeholder: '请输入组件路径',
    tooltip: '访问的组件路径，如：`system/user/index`，默认在`views`目录下',
    visible: model => model.menuType === MenuTypeEnum.C
  },
  {
    key: 'perms',
    label: '权限字符',
    prop: 'perms',
    type: 'input',
    placeholder: '请输入权限标识',
    maxlength: 100,
    tooltip: "控制器中定义的权限字符，如：@SaCheckPermission('system:user:list')",
    visible: model => model.menuType !== MenuTypeEnum.M
  },
  {
    key: 'query',
    label: '路由参数',
    prop: 'query',
    type: 'input',
    placeholder: '请输入路由参数',
    maxlength: 255,
    tooltip: '访问路由的默认传递参数，如：`{"id": 1, "name": "ry"}`',
    visible: model => model.menuType === MenuTypeEnum.C
  },
  {
    key: 'isCache',
    label: '是否缓存',
    prop: 'isCache',
    type: 'radio',
    tooltip: '选择是则会被`keep-alive`缓存，需要匹配组件的`name`和地址保持一致',
    options: cacheOptions,
    visible: model => model.menuType === MenuTypeEnum.C
  },
  {
    key: 'visible',
    label: '显示状态',
    prop: 'visible',
    type: 'radio',
    tooltip: '选择隐藏则路由将不会出现在侧边栏，但仍然可以访问',
    options: sys_show_hide.value,
    visible: model => model.menuType !== MenuTypeEnum.F
  },
  {
    key: 'status',
    label: '菜单状态',
    prop: 'status',
    type: 'radio',
    tooltip: '选择停用则路由将不会出现在侧边栏，也不能被访问',
    options: sys_normal_disable.value
  },
  {
    key: 'activeMenu',
    label: '激活路由',
    prop: 'activeMenu',
    type: 'input',
    placeholder: '请输入激活路径',
    tooltip: '隐藏菜单填写默认激活路由，比如激活父菜单的路由 /system/user',
    visible: model => model.visible !== '0'
  },
  { key: 'remark', label: '备注', prop: 'remark', type: 'input', placeholder: '请输入备注', maxlength: 500 }
]);
const {
  expanding,
  expandProgress,
  visibleRows: visibleMenuRows,
  expandBusyText,
  setRows: setMenuRows,
  toggleRow: handleToggleMenuRow
} = useHynVirtualTreeTable<MenuVO>(menuList, {
  getRowKey: row => row.menuId,
  getParentKey: row => row.parentId,
  batchSize: 64
});

type MenuTagType = 'warning' | 'primary' | 'success' | 'danger';

const getMenuTypeMeta = (menu: Partial<MenuVO>): { label: string; type: MenuTagType } => {
  if (menu.menuType === MenuTypeEnum.F) {
    return { label: '按钮', type: 'warning' };
  }
  if (String(menu.isFrame) === '0') {
    return { label: '外链', type: 'danger' };
  }
  if (menu.menuType === MenuTypeEnum.M) {
    return { label: '目录', type: 'primary' };
  }
  return { label: '菜单', type: 'success' };
};

const menuTableColumns = computed<HynVirtualTreeTableColumn<MenuVO>[]>(() => [
  { key: 'menuName', title: '菜单名称', field: 'menuName', minWidth: 260, tree: true, slot: 'menuName' },
  { key: 'menuType', title: '类型', field: 'menuType', width: 100, align: 'center', slot: 'menuType' },
  { key: 'orderNum', title: '排序', field: 'orderNum', width: 80, align: 'center' },
  { key: 'perms', title: '权限标识', field: 'perms', minWidth: 180 },
  { key: 'component', title: '组件路径', field: 'component', minWidth: 200 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center', slot: 'status' },
  {
    key: 'action',
    title: '操作',
    align: 'center',
    sticky: 'right',
    actions: [
      {
        key: 'edit',
        label: '修改',
        icon: Edit,
        permissions: ['system:menu:edit'],
        onClick: handleUpdate
      },
      {
        key: 'add',
        label: '新增',
        icon: Plus,
        permissions: ['system:menu:add'],
        onClick: handleAdd
      },
      {
        key: 'delete',
        label: '删除',
        icon: Delete,
        type: 'danger',
        permissions: ['system:menu:remove'],
        onClick: handleDelete
      }
    ]
  }
]);

/** 将 RuoYi.Net 返回的数值字段转换为表单单选框使用的字符串值。 */
const normalizeMenuForm = (menu: MenuVO): MenuForm => {
  const isFrame = String(menu.isFrame ?? '1');
  const isCache = String(menu.isCache ?? '0');
  const { children: _children, ...baseMenu } = menu;

  return {
    ...baseMenu,
    query: menu.query ?? '',
    isFrame: isFrame === '0' ? '0' : '1',
    isCache: isCache === '1' ? '1' : '0'
  };
};

/** 查询菜单列表 */
const getList = async () => {
  await withLoading(async () => {
    const res = await listMenu(queryParams.value);
    setMenuRows(res.data);
  });
};
let menuTreeRequestId = 0;

/** 查询指定应用下的菜单下拉树结构，未选择应用时保持现有全量树行为。 */
const getTreeselect = async (appId: string | number | undefined) => {
  const requestId = ++menuTreeRequestId;
  const menuQuery: MenuQuery | undefined = appId === undefined ? undefined : { appId };
  menuOptions.value = [];
  const response = await listMenu(menuQuery);
  if (requestId !== menuTreeRequestId) {
    return;
  }
  const menu: MenuOptionsType = { menuId: 0, menuName: '主类目', children: [] };
  menu.children = handleTree<MenuOptionsType>(response.data, 'menuId');
  menuOptions.value.push(menu);
};
/** 加载应用下拉选项，用应用主键作为菜单查询的 appId。 */
const getApplicationOptions = async () => {
  const response = await listAppOAuthAll();
  applicationOptions.value = response.data.map((application: AppOAuthAllOption) => ({
    label: application.appName,
    value: application.appId
  }));
};
/** 取消按钮 */
const cancel = () => {
  reset();
  closeDialog();
};
/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  menuDialogRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  afterReset: () => {
    handleQuery();
  }
});
/** 新增按钮操作 */
const handleAdd = async (row?: Partial<MenuVO>) => {
  reset();
  form.value.appId = row?.appId ?? queryParams.value.appId;
  row && row.menuId ? (form.value.parentId = row.menuId) : (form.value.parentId = 0);
  setTitle('添加菜单');
  openDialog();
  await withDialogLoading(async () => {
    await getTreeselect(form.value.appId);
  });
};
/** 修改按钮操作 */
const handleUpdate = async (row: Partial<MenuVO>) => {
  reset();
  setTitle('修改菜单');
  openDialog();
  await withDialogLoading(async () => {
    const detailRequest = row.menuId ? getMenu(row.menuId) : Promise.resolve(undefined);
    const detailResponse = await detailRequest;
    if (detailResponse) {
      form.value = normalizeMenuForm(detailResponse.data);
    }
    await getTreeselect(form.value.appId);
  });
};
/** 提交按钮 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.menuId ? await updateMenu(form.value) : await addMenu(form.value);
  });
  modal.msgSuccess('操作成功');
  closeDialog();
  await getList();
};
/** 删除按钮操作 */
const handleDelete = async (row: Partial<MenuVO>) => {
  await modal.confirm('是否确认删除名称为"' + row.menuName + '"的数据项?');
  await delMenu(row.menuId);
  await getList();
  modal.msgSuccess('删除成功');
};
/** 打开菜单导入弹窗。 */
const handleImport = () => {
  menuImport.open = true;
};
/** 关闭菜单导入弹窗。 */
const closeMenuImport = () => {
  menuImport.open = false;
};
/** 重置菜单导入表单和文件选择。 */
const resetMenuImport = () => {
  menuImportForm.appId = undefined;
  selectedMenuImportFile.value = undefined;
  menuImport.isUploading = false;
  menuImportFormRef.value?.clearValidate();
  menuImportUploadRef.value?.clearFiles();
};
/** 记录当前导入文件，提交前必须同时选择归属应用和文件。 */
const handleMenuImportFileChange = (file: UploadFile) => {
  selectedMenuImportFile.value = file;
};
/** 清空当前导入文件。 */
const handleMenuImportFileRemove = () => {
  selectedMenuImportFile.value = undefined;
};
/** 构建菜单导入接口要求的 multipart 请求体，文件字段名必须与后端 `file` 参数保持一致。 */
const buildMenuImportFormData = (file: UploadFile): FormData => {
  if (!file.raw) {
    throw new Error('未读取到导入文件内容，请重新选择文件');
  }
  const formData = new FormData();
  formData.append('file', file.raw);
  return formData;
};
/** 提交菜单导入文件。 */
const submitMenuImport = async () => {
  const valid = (await menuImportFormRef.value?.validate()) ?? false;
  if (!valid) {
    return;
  }
  if (menuImportForm.appId === undefined) {
    modal.msgError('请选择归属应用');
    return;
  }
  if (!selectedMenuImportFile.value) {
    modal.msgError('请选择要导入的文件');
    return;
  }
  menuImport.isUploading = true;
  try {
    const response = await importMenu(menuImportForm.appId, buildMenuImportFormData(selectedMenuImportFile.value));
    menuImport.open = false;
    modal.msgSuccess(response.msg || '导入成功');
    await getList();
  } finally {
    menuImport.isUploading = false;
  }
};

onMounted(() => {
  getList();
  getApplicationOptions();
});

watch(
  () => form.value.appId,
  async (appId, previousAppId) => {
    if (!dialog.visible || appId === previousAppId) {
      return;
    }
    form.value.parentId = 0;
    await getTreeselect(appId);
  }
);
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.system-menu-page {
  .menu-name-cell {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .menu-name-text {
    min-width: 0;
  }
}
</style>
