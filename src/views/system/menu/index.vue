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
          <el-form-item
            :label="t('app.systemMenu.field.permission')"
            prop="perms"
          >
            <el-input
              v-model="queryParams.perms"
              :placeholder="t('app.systemMenu.placeholder.permission')"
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
            <svg-icon
              v-if="row.menuType !== MenuTypeEnum.F && row.icon && row.icon !== '#'"
              :icon-class="row.icon"
            />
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
    <hyn-dialog
      :model-value="menuDeleteDialog.visible"
      :title="t('app.systemMenu.deleteDialogTitle')"
      width="min(560px, calc(100vw - 32px))"
      :close-on-click-modal="false"
      @update:model-value="handleMenuDeleteDialogVisibility"
    >
      <div class="menu-delete-dialog__body">
        <div
          v-if="menuDeleteDialog.status === 'checking'"
          class="menu-delete-dialog__state menu-delete-dialog__state--checking"
          role="status"
        >
          <span class="menu-delete-dialog__icon menu-delete-dialog__icon--primary">
            <el-icon class="is-loading"><Loading /></el-icon>
          </span>
          <p class="menu-delete-dialog__state-message">
            {{
              t('app.systemMenu.deleteCheckLoading', {
                name: menuDeleteDialog.menuName
              })
            }}
          </p>
        </div>
        <div
          v-else-if="menuDeleteDialog.status === 'checkFailed'"
          class="menu-delete-dialog__state menu-delete-dialog__state--danger"
          role="alert"
        >
          <span class="menu-delete-dialog__icon menu-delete-dialog__icon--danger">
            <el-icon><WarningFilled /></el-icon>
          </span>
          <p class="menu-delete-dialog__state-message">
            {{
              t('app.systemMenu.deleteCheckFailed', {
                name: menuDeleteDialog.menuName
              })
            }}
          </p>
        </div>
        <section
          v-else-if="menuDeleteDialog.isAssigned"
          class="menu-delete-dialog__assignment"
          role="alert"
        >
          <div class="menu-delete-dialog__summary">
            <span class="menu-delete-dialog__icon menu-delete-dialog__icon--warning">
              <el-icon><WarningFilled /></el-icon>
            </span>
            <h3 class="menu-delete-dialog__title">
              {{
                t('app.systemMenu.deleteAssignedConfirm', {
                  name: menuDeleteDialog.menuName,
                  count: menuDeleteDialog.assignedRoles.length
                })
              }}
            </h3>
          </div>
          <div class="menu-delete-dialog__role-panel">
            <div class="menu-delete-dialog__role-heading">
              <span>{{ t('app.systemMenu.assignedRoleListTitle') }}</span>
              <span class="menu-delete-dialog__role-count">
                {{ menuDeleteDialog.assignedRoles.length }}
              </span>
            </div>
            <ul class="menu-delete-dialog__roles">
              <li
                v-for="(role, index) in menuDeleteDialog.assignedRoles"
                :key="role.roleId"
                class="menu-delete-dialog__role"
              >
                <span class="menu-delete-dialog__role-order">{{ index + 1 }}</span>
                <span class="menu-delete-dialog__role-name">
                  {{ role.roleName || String(role.roleId) }}
                </span>
              </li>
            </ul>
          </div>
          <p class="menu-delete-dialog__impact">
            {{ t('app.systemMenu.deleteAssignedImpact') }}
          </p>
        </section>
        <div
          v-else
          class="menu-delete-dialog__state menu-delete-dialog__state--success"
          role="status"
        >
          <span class="menu-delete-dialog__icon menu-delete-dialog__icon--success">
            <el-icon><CircleCheckFilled /></el-icon>
          </span>
          <div class="menu-delete-dialog__state-copy">
            <h3 class="menu-delete-dialog__title">
              {{ t('app.systemMenu.deleteUnassignedTitle') }}
            </h3>
            <p class="menu-delete-dialog__state-description">
              {{
                t('app.systemMenu.deleteConfirm', {
                  name: menuDeleteDialog.menuName
                })
              }}
            </p>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button
          :disabled="menuDeleteDialog.status === 'deleting'"
          @click="closeMenuDeleteDialog"
        >
          {{ t('app.common.cancel') }}
        </el-button>
        <el-button
          v-if="menuDeleteDialog.status === 'checkFailed'"
          type="primary"
          @click="retryMenuAssignmentCheck"
        >
          {{ t('app.systemMenu.deleteCheckRetry') }}
        </el-button>
        <el-button
          v-else-if="
            menuDeleteDialog.status === 'assigned' ||
            menuDeleteDialog.status === 'unassigned' ||
            menuDeleteDialog.status === 'deleting'
          "
          type="danger"
          :loading="menuDeleteDialog.status === 'deleting'"
          @click="confirmMenuDelete"
        >
          {{
            menuDeleteDialog.isAssigned
              ? t('app.systemMenu.forceDelete')
              : t('app.common.delete')
          }}
        </el-button>
      </template>
    </hyn-dialog>
    <hyn-dialog
      :model-value="forceDeleteConfirmation.visible"
      :title="t('app.systemMenu.forceDeleteConfirmTitle')"
      width="min(420px, calc(100vw - 32px))"
      :close-on-click-modal="false"
      @update:model-value="handleForceDeleteDialogVisibility"
    >
      <div class="menu-delete-dialog__final-confirm" role="alert">
        <span class="menu-delete-dialog__icon menu-delete-dialog__icon--danger">
          <el-icon><WarningFilled /></el-icon>
        </span>
        <p class="menu-delete-dialog__final-message">
          {{
            t('app.systemMenu.forceDeleteConfirmMessage', {
              name: menuDeleteDialog.menuName,
              count: menuDeleteDialog.assignedRoles.length
            })
          }}
        </p>
      </div>
      <template #footer>
        <el-button
          :disabled="forceDeleteConfirmation.isDeleting"
          @click="closeForceDeleteDialog"
        >
          {{ t('app.common.cancel') }}
        </el-button>
        <el-button
          type="danger"
          :loading="forceDeleteConfirmation.isDeleting"
          @click="confirmForceDelete"
        >
          {{ t('app.systemMenu.forceDeleteConfirmButton') }}
        </el-button>
      </template>
    </hyn-dialog>
  </div>
</template>

<script setup name="Menu" lang="ts">
import type { FormRules } from "element-plus";
import {
  CircleCheckFilled,
  Delete,
  Edit,
  Loading,
  Plus,
  WarningFilled,
} from "@element-plus/icons-vue";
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
  getMenuAssignedRoles,
  importMenu,
  listMenu,
  updateMenu,
} from "@/api/system/menu";
import type { MenuAssignedRole, MenuForm, MenuQuery, MenuVO } from "@/api/system/menu/types";
import { MenuTypeEnum } from "@/enums/MenuTypeEnum";
import { useLoading } from "@/hooks/async/useLoading";
import { useDialogState } from "@/hooks/dialog/useDialogState";
import { useSearchReset } from "@/hooks/form/useSearchReset";
import { useSearchToggle } from "@/hooks/form/useSearchToggle";
import { useHynVirtualTreeTable } from "@/components/Hyn/composables/useHynVirtualTreeTable";
import modal from "@/plugins/modal";
import { isHandledRequestError } from "@/utils/request";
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

/** 菜单删除弹窗的阶段决定确认文案和可用操作。 */
type MenuDeleteDialogStatus =
  | "closed"
  | "checking"
  | "unassigned"
  | "assigned"
  | "checkFailed"
  | "deleting";

/** 菜单删除预检查、用户确认和删除请求共用的弹窗状态。 */
interface MenuDeleteDialogState {
  /** 当前弹窗状态；检查失败时不允许执行删除。 */
  status: MenuDeleteDialogStatus;
  /** 控制删除确认弹窗显示。 */
  visible: boolean;
  /** 当前操作的菜单主键，传给预检查和既有删除接口。 */
  menuId: string | number | undefined;
  /** 当前操作菜单名称，用于确认文案。 */
  menuName: string;
  /** 删除前预检查返回的角色列表，用于展示实际受影响对象。 */
  assignedRoles: MenuAssignedRole[];
  /** 预检查是否发现至少一个角色分配。 */
  isAssigned: boolean;
}

/** 强制删除的第二次确认只在已分配分支显示。 */
interface ForceDeleteConfirmationState {
  /** 控制第二层确认弹窗显示。 */
  visible: boolean;
  /** 删除请求期间锁住第二层确认，避免重复提交或提前关闭。 */
  isDeleting: boolean;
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
/** 菜单删除弹窗状态仅用于当前行的预检查和确认，不改变菜单表单模型。 */
const menuDeleteDialog = reactive<MenuDeleteDialogState>({
  // 页面初始化时关闭弹窗，避免未触发删除操作就显示确认界面。
  status: "closed",
  // 用户点击某行删除后才显示弹窗。
  visible: false,
  // 目标菜单主键由行操作写入，作为预检查和原删除接口的参数。
  menuId: undefined,
  // 菜单名称只用于弹窗文案，避免用户确认错行。
  menuName: "",
  // 检查完成前不展示关联角色。
  assignedRoles: [],
  // 检查完成前不显示已分配菜单警告。
  isAssigned: false,
});
/** 第二次确认状态与首层角色列表警告分离，取消后可返回首层继续查看角色。 */
const forceDeleteConfirmation = reactive<ForceDeleteConfirmationState>({
  // 用户点击首层“强制删除”后才打开第二层确认。
  visible: false,
  // 第二次确认提交删除时禁用返回和重复操作。
  isDeleting: false,
});
// 递增序号使取消弹窗后返回的旧检查结果失效。
let menuAssignmentCheckRequestId = 0;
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
    // 菜单列表权限字符筛选值由后端按 perms 参数接收。
    perms: undefined,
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
    // 组件路径较长时在单元格内省略，悬浮提示仍可查看完整路径。
    overflowMode: "ellipsis",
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

/** 按钮不支持图标；提交时清除隐藏字段中的历史占位值，避免再次写回。 */
const normalizeMenuIconForSubmit = (menu: MenuForm): MenuForm => ({
  ...menu,
  icon: menu.menuType === MenuTypeEnum.F ? "" : menu.icon,
});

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
/** 保存菜单表单，按钮的隐藏图标值在提交前清空；成功后刷新当前菜单树。 */
const submitForm = async () => {
  const menu = normalizeMenuIconForSubmit(form.value);
  await withDialogLoading(async () => {
    menu.menuId ? await updateMenu(menu) : await addMenu(menu);
  });
  modal.msgSuccess(t("app.common.success"));
  closeDialog();
  await getList();
};
/**
 * 删除菜单节点。
 *
 * @remarks
 * 删除前查询当前菜单的角色分配状态；有分配时要求危险确认，其它删除约束仍由后端校验，成功后刷新菜单树。
 */
const handleDelete = (row: Partial<MenuVO>): void => {
  if (row.menuId === undefined) {
    modal.msgError(
      t("app.systemMenu.deleteCheckFailed", { name: row.menuName ?? "" })
    );
    return;
  }

  menuDeleteDialog.visible = true;
  menuDeleteDialog.status = "checking";
  menuDeleteDialog.menuId = row.menuId;
  menuDeleteDialog.menuName = row.menuName ?? "";
  menuDeleteDialog.assignedRoles = [];
  menuDeleteDialog.isAssigned = false;
  void runMenuAssignmentCheck(row.menuId);
};

/** 查询当前菜单的角色分配列表，忽略弹窗关闭后返回的旧查询结果。 */
const runMenuAssignmentCheck = async (
  menuId: string | number
): Promise<void> => {
  // 每次预检查使用新序号，避免关闭弹窗后的旧响应覆盖下一次删除状态。
  const requestId = ++menuAssignmentCheckRequestId;
  menuDeleteDialog.status = "checking";

  try {
    const result = await getMenuAssignedRoles(menuId);
    // 已取消或已开始另一项检查时，不能再展示过期的分配结果。
    if (requestId !== menuAssignmentCheckRequestId || !menuDeleteDialog.visible) {
      return;
    }
    // 无法解释的角色列表不能被当成“未分配”，因此留在禁止删除的错误状态。
    const assignedRoles = result.data;
    if (!Array.isArray(assignedRoles)) {
      throw new Error(`Invalid assigned-role list for menuId=${menuId}.`);
    }

    // Swagger 的 data 数组就是该菜单授权的角色集合，空数组走普通确认。
    menuDeleteDialog.assignedRoles = assignedRoles;
    menuDeleteDialog.isAssigned = assignedRoles.length > 0;
    menuDeleteDialog.status = menuDeleteDialog.isAssigned
      ? "assigned"
      : "unassigned";
  } catch (error) {
    if (requestId !== menuAssignmentCheckRequestId || !menuDeleteDialog.visible) {
      return;
    }
    // 检查失败时禁止将未知状态当作未分配继续删除。
    menuDeleteDialog.status = "checkFailed";
    if (!isHandledRequestError(error)) {
      modal.msgError(
        error instanceof Error
          ? error.message
          : t("app.systemMenu.deleteCheckFailed", {
              name: menuDeleteDialog.menuName,
            })
      );
    }
  }
};

/** 关闭确认弹窗并使正在执行的预检查结果失效。 */
const closeMenuDeleteDialog = (): void => {
  if (menuDeleteDialog.status === "deleting" || forceDeleteConfirmation.visible) {
    return;
  }
  menuAssignmentCheckRequestId += 1;
  menuDeleteDialog.visible = false;
};

/** 接管 HynDialog 的关闭事件，在删除请求期间保留确认界面。 */
const handleMenuDeleteDialogVisibility = (visible: boolean): void => {
  if (
    !visible &&
    (menuDeleteDialog.status === "deleting" || forceDeleteConfirmation.visible)
  ) {
    return;
  }
  if (!visible) {
    invalidateMenuAssignmentCheck();
  }
  menuDeleteDialog.visible = visible;
};

/** 弹窗通过关闭按钮或 Escape 关闭时，使未完成的预检查结果失效。 */
const invalidateMenuAssignmentCheck = (): void => {
  menuAssignmentCheckRequestId += 1;
};

/** 关闭第二次确认后保留首层角色分配警告，方便用户返回查看关联角色。 */
const closeForceDeleteDialog = (): void => {
  if (forceDeleteConfirmation.isDeleting) {
    return;
  }
  forceDeleteConfirmation.visible = false;
};

/** 接管第二次确认弹窗的关闭事件，删除请求期间禁止关闭确认层。 */
const handleForceDeleteDialogVisibility = (visible: boolean): void => {
  if (!visible && forceDeleteConfirmation.isDeleting) {
    return;
  }
  forceDeleteConfirmation.visible = visible;
};

/** 检查失败时重试当前菜单，不允许绕过预检查直接删除。 */
const retryMenuAssignmentCheck = (): void => {
  const menuId = menuDeleteDialog.menuId;
  if (menuId === undefined) {
    menuDeleteDialog.status = "checkFailed";
    modal.msgError(
      t("app.systemMenu.deleteCheckFailed", {
        name: menuDeleteDialog.menuName,
      })
    );
    return;
  }
  void runMenuAssignmentCheck(menuId);
};

/** 首层已分配警告要求再次确认；未分配分支直接进入原删除请求。 */
const confirmMenuDelete = async (): Promise<void> => {
  if (menuDeleteDialog.status === "assigned") {
    forceDeleteConfirmation.visible = true;
    return;
  }
  if (menuDeleteDialog.status === "unassigned") {
    await performMenuDelete();
  }
};

/** 第二次确认只允许已分配菜单继续调用原删除接口。 */
const confirmForceDelete = async (): Promise<void> => {
  if (
    !forceDeleteConfirmation.visible ||
    !menuDeleteDialog.isAssigned ||
    menuDeleteDialog.status !== "assigned"
  ) {
    return;
  }
  await performMenuDelete();
};

/** 根据当前确认层完成删除；已分配菜单必须先通过第二次确认。 */
const performMenuDelete = async (): Promise<void> => {
  const menuId = menuDeleteDialog.menuId;
  const confirmationStatus = menuDeleteDialog.status;
  const requiresSecondConfirmation = confirmationStatus === "assigned";
  // 只接受已完成的检查结果，并阻止已分配菜单绕过第二次确认。
  if (
    menuId === undefined ||
    (confirmationStatus !== "assigned" && confirmationStatus !== "unassigned") ||
    (requiresSecondConfirmation && !forceDeleteConfirmation.visible)
  ) {
    return;
  }

  // 在请求期间锁住两个确认层，避免同一菜单被并发删除。
  menuDeleteDialog.status = "deleting";
  forceDeleteConfirmation.isDeleting = requiresSecondConfirmation;
  try {
    await delMenu(menuId);
  } catch (error) {
    // 删除失败时恢复原确认分支，保留用户再次操作或取消的能力。
    menuDeleteDialog.status = confirmationStatus;
    forceDeleteConfirmation.isDeleting = false;
    throw error;
  }

  // 成功后关闭两层确认并刷新树，避免界面继续展示已经删除的节点。
  forceDeleteConfirmation.visible = false;
  forceDeleteConfirmation.isDeleting = false;
  menuDeleteDialog.visible = false;
  modal.msgSuccess(t("app.systemMenu.deleteSuccess"));
  await getList();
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

.menu-delete-dialog__body {
  display: grid;
  gap: 16px;
}

.menu-delete-dialog__state {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-md, 8px);
  background: var(--el-bg-color);
}

.menu-delete-dialog__state--checking {
  align-items: center;
}

.menu-delete-dialog__state--danger,
.menu-delete-dialog__final-confirm {
  border-color: var(--el-color-danger-light-7);
  background: var(--el-color-danger-light-9);
}

.menu-delete-dialog__state--success {
  border-color: var(--el-color-success-light-7);
  background: var(--el-color-success-light-9);
}

.menu-delete-dialog__icon {
  display: inline-flex;
  flex: 0 0 36px;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--el-bg-color);
  font-size: 18px;
}

.menu-delete-dialog__icon--primary {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.menu-delete-dialog__icon--warning {
  color: var(--el-color-warning-dark-2);
  background: var(--el-color-warning-light-9);
}

.menu-delete-dialog__icon--success {
  color: var(--el-color-success);
}

.menu-delete-dialog__icon--danger {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-8);
}

.menu-delete-dialog__state-copy {
  min-width: 0;
}

.menu-delete-dialog__title {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.menu-delete-dialog__state-message,
.menu-delete-dialog__state-description,
.menu-delete-dialog__final-message {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: var(--el-text-color-regular);
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.menu-delete-dialog__state-description {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.menu-delete-dialog__assignment {
  display: grid;
  gap: 16px;
}

.menu-delete-dialog__summary {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.menu-delete-dialog__summary .menu-delete-dialog__title {
  flex: 1;
  min-width: 0;
  padding-top: 4px;
}

.menu-delete-dialog__role-panel {
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius-md, 8px);
  background: var(--el-fill-color-lighter);
}

.menu-delete-dialog__role-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  font-weight: 600;
}

.menu-delete-dialog__role-count,
.menu-delete-dialog__role-order {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  font-size: 12px;
  font-weight: 600;
}

.menu-delete-dialog__role-count {
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border-radius: var(--app-radius-pill, 999px);
}

.menu-delete-dialog__roles {
  display: grid;
  gap: 6px;
  max-height: 176px;
  margin: 0;
  overflow-y: auto;
  padding: 0;
  list-style: none;
}

.menu-delete-dialog__role {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  padding: 6px 9px;
  border: 1px solid var(--el-border-color-extra-light);
  border-radius: var(--app-radius-sm, 6px);
  background: var(--el-bg-color);
}

.menu-delete-dialog__role-order {
  width: 22px;
  height: 22px;
  border-radius: 50%;
}

.menu-delete-dialog__role-name {
  min-width: 0;
  color: var(--el-text-color-primary);
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.menu-delete-dialog__impact {
  margin: 0;
  padding: 10px 12px;
  border-left: 3px solid var(--el-color-warning);
  border-radius: var(--app-radius-sm, 6px);
  background: var(--el-color-warning-light-9);
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.6;
}

.menu-delete-dialog__final-confirm {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--el-color-danger-light-7);
  border-radius: var(--app-radius-md, 8px);
}

.menu-delete-dialog__final-confirm .menu-delete-dialog__icon {
  margin-top: 1px;
}

.menu-delete-dialog__final-message {
  padding-top: 3px;
}
</style>
