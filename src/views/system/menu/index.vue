<template>
  <div class="p-2 app-container system-menu-page">
    <div class="search-wrap">
      <el-card
        shadow="hover"
        class="search-panel"
        :class="{ 'is-collapsed': !showSearch }"
      >
        <template #header>
          <div
            class="panel-heading search-panel-toggle"
            @click.stop="showSearch = !showSearch"
          >
            <div>
              <span class="panel-kicker">{{
                t("app.systemMenu.searchKicker")
              }}</span>
              <h3>{{ t("app.systemMenu.filterTitle") }}</h3>
            </div>
          </div>
        </template>
        <el-form
          ref="queryFormRef"
          :model="queryParams"
          :inline="true"
          class="query-form"
        >
          <el-form-item
            :label="t('app.systemMenu.field.menuName')"
            prop="menuName"
          >
            <el-input
              v-model="queryParams.menuName"
              :placeholder="t('app.systemMenu.placeholder.menuName')"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item :label="t('app.systemMenu.field.app')" prop="appId">
            <el-select
              v-model="queryParams.appId"
              :placeholder="t('app.systemMenu.placeholder.app')"
              clearable
              filterable
            >
              <el-option
                v-for="application in applicationOptions"
                :key="application.value"
                :label="application.label"
                :value="application.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item :label="t('app.systemMenu.field.status')" prop="status">
            <el-select
              v-model="queryParams.status"
              :placeholder="t('app.systemMenu.placeholder.status')"
              clearable
            >
              <el-option
                v-for="dict in sys_normal_disable"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{
              t("app.common.search")
            }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{
              t("app.common.reset")
            }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">{{
              t("app.systemMenu.listKicker")
            }}</span>
            <h3>{{ t("app.systemMenu.listTitle") }}</h3>
            <p>{{ t("app.systemMenu.listSummary") }}</p>
          </div>
          <div class="toolbar-actions">
            <el-button
              v-hasPermi="['system:menu:add']"
              type="primary"
              plain
              icon="Plus"
              @click="handleAdd()"
            >
              {{ t("app.common.add") }}
            </el-button>
            <el-button
              v-hasPermi="['system:menu:import']"
              type="info"
              plain
              icon="Upload"
              @click="handleImport"
            >
              {{ t("app.common.import") }}
            </el-button>
            <right-toolbar
              v-model:show-search="showSearch"
              :search="false"
              @query-table="getList"
            ></right-toolbar>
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
        :empty-text="t('app.systemMenu.emptyText')"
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
      ref="menuImportDialogRef"
      v-model="menuImport.open"
      :title="t('app.systemMenu.importTitle')"
      width="430px"
      :confirm-text="t('app.common.import')"
      :model="menuImportForm"
      :fields="menuImportFields"
      :rules="menuImportRules"
      label-width="90px"
      :columns="1"
      :form-loading="menuImport.isUploading"
      :confirm-loading="menuImport.isUploading"
      destroy-on-close
      @submit="submitMenuImport"
      @cancel="closeMenuImport"
      @closed="resetMenuImport"
    />
  </div>
</template>

<script setup name="Menu" lang="ts">
import type { FormRules } from "element-plus";
import { Delete, Edit, Plus } from "@element-plus/icons-vue";
import type {
  HynDialogExpose,
  HynDialogField,
  HynDialogOption,
  HynVirtualTreeTableColumn,
} from "@/components/Hyn/types";
import type { AppOAuthAllOption } from "@/api/sso/application/types";
import { listAppOAuthAll } from "@/api/sso/application";
import {
  addMenu,
  delMenu,
  getMenu,
  importMenu,
  listMenu,
  updateMenu,
} from "@/api/system/menu";
import { MenuForm, MenuQuery, MenuVO } from "@/api/system/menu/types";
import { MenuTypeEnum } from "@/enums/MenuTypeEnum";
import { useLoading } from "@/hooks/async/useLoading";
import { useDialogState } from "@/hooks/dialog/useDialogState";
import { useSearchReset } from "@/hooks/form/useSearchReset";
import { useSearchToggle } from "@/hooks/form/useSearchToggle";
import { useHynVirtualTreeTable } from "@/components/Hyn/composables/useHynVirtualTreeTable";
import modal from "@/plugins/modal";
import { useDict } from "@/utils/dict";
import { useAppI18n } from "@/utils/i18n";
import { handleTree } from "@/utils/platform";

/**
 * 菜单父级选择树节点。
 *
 * @remarks
 * 该结构只服务弹窗中的父菜单选择，字段名沿用 Hyn treeSelect 绑定，不等同于完整 `MenuVO`。
 */
interface MenuOptionsType {
  menuId: string | number;
  menuName: string;
  children: MenuOptionsType[] | undefined;
}

/** 菜单所属应用下拉选项，`value` 会作为菜单查询和导入接口的 `appId`。 */
interface ApplicationOption {
  label: string;
  value: string | number;
}

/** 菜单导入表单状态，应用和文件都满足后才允许提交。 */
interface MenuImportForm {
  appId: string | number | undefined;
  file: File | undefined;
}

const { t } = useAppI18n();
const { sys_show_hide, sys_normal_disable } = toRefs<any>(
  useDict("sys_show_hide", "sys_normal_disable")
);

// 菜单列表是当前页表格数据快照，查询、分页和批量操作都以它作为展示基准。
const menuList = ref<MenuVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
// 菜单选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const menuOptions = ref<MenuOptionsType[]>([]);
// SSO 应用选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const applicationOptions = ref<ApplicationOption[]>([]);
/** 标记新增/编辑弹窗正在初始化，避免 appId watcher 把正在回填的 parentId 重置。 */
const initializingMenuForm = ref(false);

// 查询表单实例只用于重置筛选条件和触发查询，不参与新增/编辑表单提交。
const queryFormRef = ref<ElFormInstance>();
const menuDialogRef = ref<HynDialogExpose>();
const menuImportDialogRef = ref<HynDialogExpose>();
const menuImport = reactive({
  open: false,
  isUploading: false,
});
/** 菜单导入的业务表单，独立于弹窗 UI 状态，确保关闭弹窗时可以单独重置文件和应用选择。 */
const menuImportForm = reactive<MenuImportForm>({
  appId: undefined,
  file: undefined,
});
// 菜单导入规则保护应用和导入来源，避免把菜单写入错误的应用命名空间。
const menuImportRules = computed<FormRules>(() => ({
  appId: [
    {
      required: true,
      message: t("app.systemMenu.rule.app"),
      trigger: "change",
    },
  ],
  file: [
    {
      required: true,
      message: t("app.systemMenu.rule.importFile"),
      trigger: "change",
    },
  ],
}));
const initFormData: MenuForm = {
  appId: undefined,
  path: "",
  menuId: undefined,
  parentId: 0,
  menuName: "",
  menuCode: "",
  icon: "",
  menuType: MenuTypeEnum.M,
  orderNum: 1,
  isFrame: "1",
  isCache: "0",
  visible: "0",
  status: "0",
  query: "",
  activeMenu: "",
  remark: "",
};
// PageData 将表单、查询条件和校验规则放在同一响应式对象里，后续通过 toRefs 保持解构后的响应式。
const data = reactive<PageData<MenuForm, MenuQuery>>({
  form: { ...initFormData },
  queryParams: {
    appId: undefined,
    menuName: undefined,
    status: undefined,
  },
  rules: {},
});

const { queryParams, form } = toRefs<PageData<MenuForm, MenuQuery>>(data);
const {
  dialog,
  dialogLoading,
  openDialog,
  closeDialog,
  setTitle,
  withDialogLoading,
} = useDialogState();
// 菜单提交校验保护路由名、权限标识和组件路径，错误配置会影响动态路由生成。
const rules = computed<FormRules>(() => ({
  appId: [
    {
      required: true,
      message: t("app.systemMenu.rule.app"),
      trigger: "change",
    },
  ],
  menuName: [
    {
      required: true,
      message: t("app.systemMenu.rule.menuName"),
      trigger: "blur",
    },
  ],
  orderNum: [
    {
      required: true,
      message: t("app.systemMenu.rule.orderNum"),
      trigger: "blur",
    },
  ],
  path: [
    { required: true, message: t("app.systemMenu.rule.path"), trigger: "blur" },
  ],
}));
// 菜单类型选项决定目录、菜单和按钮的不同字段显隐，不能和普通字典值混用。
const menuTypeOptions = computed<HynDialogOption[]>(() => [
  { label: t("app.systemMenu.type.directory"), value: MenuTypeEnum.M },
  { label: t("app.systemMenu.type.menu"), value: MenuTypeEnum.C },
  { label: t("app.systemMenu.type.button"), value: MenuTypeEnum.F },
]);
// 是否选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const binaryYesNoOptions = computed<HynDialogOption[]>(() => [
  { label: t("app.common.yes"), value: "0" },
  { label: t("app.common.no"), value: "1" },
]);
// 缓存选项在页面边界归一化为 label/value，表单、筛选和展示组件共享同一口径。
const cacheOptions = computed<HynDialogOption[]>(() => [
  { label: t("app.systemMenu.cache.cache"), value: "0" },
  { label: t("app.systemMenu.cache.noCache"), value: "1" },
]);
// 菜单表单字段协议集中维护 label、prop、控件类型和选项来源，HYN 渲染器只消费这份配置。
const menuFormFields = computed<HynDialogField<MenuForm>[]>(() => [
  {
    key: "appId",
    label: t("app.systemMenu.field.app"),
    prop: "appId",
    type: "select",
    options: applicationOptions.value,
    placeholder: t("app.systemMenu.placeholder.app"),
    filterable: true,
  },
  {
    key: "parentId",
    label: t("app.systemMenu.field.parentMenu"),
    prop: "parentId",
    type: "treeSelect",
    data: menuOptions.value,
    props: { value: "menuId", label: "menuName", children: "children" },
    valueKey: "menuId",
    placeholder: t("app.systemMenu.placeholder.parentMenu"),
  },
  {
    key: "menuType",
    label: t("app.systemMenu.field.menuType"),
    prop: "menuType",
    type: "radio",
    span: "full",
    options: menuTypeOptions.value,
  },
  {
    key: "icon",
    label: t("app.systemMenu.field.icon"),
    prop: "icon",
    type: "iconSelect",
    span: "full",
    visible: (model) => model.menuType !== MenuTypeEnum.F,
  },
  {
    key: "menuName",
    label: t("app.systemMenu.field.menuName"),
    prop: "menuName",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.menuName"),
  },
  {
    key: "menuCode",
    label: t("app.systemMenu.field.menuCode"),
    prop: "menuCode",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.menuCode"),
    maxlength: 100,
  },
  {
    key: "orderNum",
    label: t("app.systemMenu.field.displayOrder"),
    prop: "orderNum",
    type: "number",
    min: 0,
  },
  {
    key: "isFrame",
    label: t("app.systemMenu.field.isFrame"),
    prop: "isFrame",
    type: "radio",
    tooltip: t("app.systemMenu.tooltip.isFrame"),
    options: binaryYesNoOptions.value,
    visible: (model) => model.menuType !== MenuTypeEnum.F,
  },
  {
    key: "path",
    label: t("app.systemMenu.field.path"),
    prop: "path",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.path"),
    tooltip: t("app.systemMenu.tooltip.path"),
    visible: (model) => model.menuType !== MenuTypeEnum.F,
  },
  {
    key: "component",
    label: t("app.systemMenu.field.component"),
    prop: "component",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.component"),
    tooltip: t("app.systemMenu.tooltip.component"),
    visible: (model) => model.menuType === MenuTypeEnum.C,
  },
  {
    key: "perms",
    label: t("app.systemMenu.field.permission"),
    prop: "perms",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.permission"),
    maxlength: 100,
    tooltip: t("app.systemMenu.tooltip.permission"),
    visible: (model) => model.menuType !== MenuTypeEnum.M,
  },
  {
    key: "query",
    label: t("app.systemMenu.field.query"),
    prop: "query",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.query"),
    maxlength: 255,
    tooltip: t("app.systemMenu.tooltip.query"),
    visible: (model) => model.menuType === MenuTypeEnum.C,
  },
  {
    key: "isCache",
    label: t("app.systemMenu.field.isCache"),
    prop: "isCache",
    type: "radio",
    tooltip: t("app.systemMenu.tooltip.isCache"),
    options: cacheOptions.value,
    visible: (model) => model.menuType === MenuTypeEnum.C,
  },
  {
    key: "visible",
    label: t("app.systemMenu.field.visible"),
    prop: "visible",
    type: "radio",
    tooltip: t("app.systemMenu.tooltip.visible"),
    options: sys_show_hide.value,
    visible: (model) => model.menuType !== MenuTypeEnum.F,
  },
  {
    key: "status",
    label: t("app.systemMenu.field.menuStatus"),
    prop: "status",
    type: "radio",
    tooltip: t("app.systemMenu.tooltip.status"),
    options: sys_normal_disable.value,
  },
  {
    key: "activeMenu",
    label: t("app.systemMenu.field.activeMenu"),
    prop: "activeMenu",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.activeMenu"),
    tooltip: t("app.systemMenu.tooltip.activeMenu"),
    visible: (model) => model.visible !== "0",
  },
  {
    key: "remark",
    label: t("app.systemMenu.field.remark"),
    prop: "remark",
    type: "input",
    placeholder: t("app.systemMenu.placeholder.remark"),
    maxlength: 500,
  },
]);
// 菜单导入字段集中维护应用选择和导入范围，避免导入弹窗复用主菜单编辑字段。
const menuImportFields = computed<HynDialogField<MenuImportForm>[]>(() => [
  {
    key: "appId",
    label: t("app.systemMenu.field.app"),
    prop: "appId",
    type: "select",
    options: applicationOptions.value,
    placeholder: t("app.systemMenu.placeholder.app"),
    clearable: true,
    filterable: true,
    required: true,
  },
  {
    key: "file",
    label: t("app.systemMenu.field.uploadFile"),
    prop: "file",
    type: "filePicker",
    accept: ".xls,.xlsx",
    fileType: ["xls", "xlsx"],
    drag: true,
    buttonText: t("app.systemMenu.importPickFile"),
    tip: t("app.systemMenu.importFileTip"),
    required: true,
  },
]);
const {
  expanding,
  expandProgress,
  visibleRows: visibleMenuRows,
  expandBusyText,
  setRows: setMenuRows,
  toggleRow: handleToggleMenuRow,
} = useHynVirtualTreeTable<MenuVO>(menuList, {
  getRowKey: (row) => row.menuId,
  getParentKey: (row) => row.parentId,
  batchSize: 64,
});

type MenuTagType = "warning" | "primary" | "success" | "danger";

/**
 * 解析菜单类型标签。
 *
 * @remarks
 * 外链由 `isFrame=0` 表示，优先级高于菜单类型本身；按钮、目录和普通菜单分别使用不同颜色便于树表扫描。
 */
const getMenuTypeMeta = (
  menu: Partial<MenuVO>
): { label: string; type: MenuTagType } => {
  if (menu.menuType === MenuTypeEnum.F) {
    return { label: t("app.systemMenu.type.button"), type: "warning" };
  }
  // 外链虽然仍是目录或菜单节点，但展示上需要独立标识其跳转语义。
  if (String(menu.isFrame) === "0") {
    return { label: t("app.systemMenu.type.externalLink"), type: "danger" };
  }
  if (menu.menuType === MenuTypeEnum.M) {
    return { label: t("app.systemMenu.type.directory"), type: "primary" };
  }
  return { label: t("app.systemMenu.type.menu"), type: "success" };
};

// 菜单表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const menuTableColumns = computed<HynVirtualTreeTableColumn<MenuVO>[]>(() => [
  {
    key: "menuName",
    title: t("app.systemMenu.field.menuName"),
    field: "menuName",
    minWidth: 260,
    tree: true,
    slot: "menuName",
  },
  {
    key: "menuType",
    title: t("app.systemMenu.field.type"),
    field: "menuType",
    width: 100,
    align: "center",
    slot: "menuType",
  },
  {
    key: "orderNum",
    title: t("app.systemMenu.field.orderNum"),
    field: "orderNum",
    width: 80,
    align: "center",
  },
  {
    key: "perms",
    title: t("app.systemMenu.field.permission"),
    field: "perms",
    minWidth: 180,
  },
  {
    key: "component",
    title: t("app.systemMenu.field.component"),
    field: "component",
    minWidth: 200,
  },
  {
    key: "status",
    title: t("app.systemMenu.field.status"),
    field: "status",
    width: 100,
    align: "center",
    slot: "status",
  },
  {
    key: "action",
    title: t("app.common.action"),
    align: "center",
    sticky: "right",
    actions: [
      {
        key: "edit",
        label: t("app.common.edit"),
        icon: Edit,
        permissions: ["system:menu:edit"],
        onClick: handleUpdate,
      },
      {
        key: "add",
        label: t("app.common.add"),
        icon: Plus,
        permissions: ["system:menu:add"],
        onClick: handleAdd,
      },
      {
        key: "delete",
        label: t("app.common.delete"),
        icon: Delete,
        type: "danger",
        permissions: ["system:menu:remove"],
        onClick: handleDelete,
      },
    ],
  },
]);

/** 将 RuoYi.Net 返回的数值字段转换为表单单选框使用的字符串值。 */
const normalizeMenuForm = (menu: MenuVO): MenuForm => {
  const isFrame = String(menu.isFrame ?? "1");
  const isCache = String(menu.isCache ?? "0");
  // 详情接口可能带 children，表单提交不能把树形子节点带回后端。
  const { children: _children, ...baseMenu } = menu;

  return {
    ...baseMenu,
    query: menu.query ?? "",
    isFrame: isFrame === "0" ? "0" : "1",
    isCache: isCache === "1" ? "1" : "0",
  };
};

/**
 * 查询菜单树表。
 *
 * @remarks
 * 返回数据交给虚拟树表维护展开状态和可见行，避免页面层自己缓存树节点导致导入或删除后残留旧层级。
 */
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
  const menuQuery: MenuQuery | undefined =
    appId === undefined ? undefined : { appId };
  menuOptions.value = [];
  const response = await listMenu(menuQuery);
  if (requestId !== menuTreeRequestId) {
    return;
  }
  const menu: MenuOptionsType = {
    menuId: 0,
    menuName: t("app.systemMenu.topCategory"),
    children: [],
  };
  menu.children = handleTree<MenuOptionsType>(response.data, "menuId");
  menuOptions.value = [menu];
};
/** 加载应用下拉选项，用应用主键作为菜单查询的 appId。 */
const getApplicationOptions = async () => {
  const response = await listAppOAuthAll();
  // 下拉显示名称供用户选择，提交值必须保留后端应用主键，菜单树才能按应用过滤。
  applicationOptions.value = response.data.map(
    (application: AppOAuthAllOption) => ({
      label: application.appName,
      value: application.appId,
    })
  );
};
const cancel = () => {
  reset();
  closeDialog();
};
/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  menuDialogRef.value?.resetFields();
};

/** 提交菜单筛选条件，虚拟树表会按新结果重建层级和展开状态。 */
const handleQuery = () => {
  getList();
};
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  afterReset: () => {
    handleQuery();
  },
});
/**
 * 打开新增菜单弹窗。
 *
 * @remarks
 * 从行内新增时默认把当前行作为父菜单；从工具栏新增时使用当前应用筛选，初始化期间屏蔽 appId watcher。
 */
const handleAdd = async (row?: Partial<MenuVO>) => {
  initializingMenuForm.value = true;
  reset();
  form.value.appId = row?.appId ?? queryParams.value.appId;
  row && row.menuId
    ? (form.value.parentId = row.menuId)
    : (form.value.parentId = 0);
  setTitle(t("app.systemMenu.dialog.create"));
  openDialog();
  try {
    await withDialogLoading(async () => {
      // 父菜单树必须按最终 appId 加载，否则跨应用新增会出现不可选的父节点。
      await getTreeselect(form.value.appId);
    });
  } finally {
    initializingMenuForm.value = false;
  }
};
/**
 * 打开编辑菜单弹窗。
 *
 * @remarks
 * 先加载详情再加载同应用父菜单树，最后恢复 parentId，避免树重建时把当前父级选择清空。
 */
const handleUpdate = async (row: Partial<MenuVO>) => {
  initializingMenuForm.value = true;
  reset();
  setTitle(t("app.systemMenu.dialog.edit"));
  openDialog();
  try {
    await withDialogLoading(async () => {
      const detailRequest = row.menuId
        ? getMenu(row.menuId)
        : Promise.resolve(undefined);
      const detailResponse = await detailRequest;
      let selectedParentId: string | number | undefined;
      if (detailResponse) {
        const detailForm = normalizeMenuForm(detailResponse.data);
        selectedParentId = detailForm.parentId;
        form.value = detailForm;
      }
      // 父菜单选项依赖详情里的 appId，必须在详情回填后再请求。
      await getTreeselect(form.value.appId);
      if (selectedParentId !== undefined) {
        form.value.parentId = selectedParentId;
      }
    });
  } finally {
    initializingMenuForm.value = false;
  }
};
/** 保存菜单表单，新增和修改共用模型，成功后刷新当前菜单树。 */
const submitForm = async () => {
  await withDialogLoading(async () => {
    form.value.menuId
      ? await updateMenu(form.value)
      : await addMenu(form.value);
  });
  modal.msgSuccess(t("app.common.success"));
  closeDialog();
  await getList();
};
/**
 * 删除菜单节点。
 *
 * @remarks
 * 后端负责校验是否存在子菜单或权限引用；前端删除成功后刷新整棵虚拟树，确保展开缓存不保留旧节点。
 */
const handleDelete = async (row: Partial<MenuVO>) => {
  await modal.confirm(
    t("app.systemMenu.deleteConfirm", { name: row.menuName ?? "" })
  );
  await delMenu(row.menuId);
  await getList();
  modal.msgSuccess(t("app.systemMenu.deleteSuccess"));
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
  menuImportForm.file = undefined;
  menuImport.isUploading = false;
  menuImportDialogRef.value?.clearValidate();
};
/** 构建菜单导入接口要求的 multipart 请求体，文件字段名必须与后端 `file` 参数保持一致。 */
const buildMenuImportFormData = (file: File): FormData => {
  const formData = new FormData();
  formData.append("file", file);
  return formData;
};
/** 提交菜单导入文件。 */
const submitMenuImport = async () => {
  if (menuImportForm.appId === undefined) {
    modal.msgError(t("app.systemMenu.rule.app"));
    return;
  }
  if (!menuImportForm.file) {
    modal.msgError(t("app.systemMenu.rule.importFile"));
    return;
  }
  menuImport.isUploading = true;
  try {
    // 导入结果会改变当前应用菜单结构，成功后刷新树表并关闭导入弹窗。
    const response = await importMenu(
      menuImportForm.appId,
      buildMenuImportFormData(menuImportForm.file)
    );
    menuImport.open = false;
    modal.msgSuccess(response.msg || t("app.systemMenu.importSuccess"));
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
    if (
      !dialog.visible ||
      appId === previousAppId ||
      initializingMenuForm.value
    ) {
      return;
    }
    form.value.parentId = 0;
    await getTreeselect(appId);
  }
);
</script>

<style lang="scss" scoped>
@use "@/assets/styles/components/page-shell" as pageShell;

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
