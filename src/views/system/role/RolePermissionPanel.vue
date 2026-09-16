<template>
  <el-form
    ref="dataScopeRef"
    v-loading="permissionLoading"
    :model="form"
    label-width="90px"
    class="role-permission-panel"
  >
    <el-tabs v-model="permissionTabModel">
      <el-tab-pane :label="t('app.systemRolePermission.tab.menu')" name="menu">
        <el-checkbox v-model="menuExpandModel" @change="value => handleCheckedTreeExpand(value, 'menu')">
          {{ t('app.systemRolePermission.toggle.expand') }}
        </el-checkbox>
        <el-checkbox v-model="menuNodeAllModel" @change="value => handleCheckedTreeNodeAll(value, 'menu')">
          {{ t('app.systemRolePermission.toggle.selectAll') }}
        </el-checkbox>
        <el-checkbox v-model="form.menuCheckStrictly" @change="value => handleCheckedTreeConnect(value, 'menu')">
          {{ t('app.systemRolePermission.toggle.parentChild') }}
        </el-checkbox>
        <div class="menu-tree-permission-wrap tree-border">
          <div class="menu-tree-header" role="row">
            <span class="menu-tree-header-name">{{ t('app.systemRolePermission.header.menuName') }}</span>
            <span class="menu-tree-header-buttons">{{ t('app.systemRolePermission.header.buttonPermission') }}</span>
          </div>
          <el-tree
            ref="menuRef"
            class="menu-tree-panel"
            :data="menuOptions"
            :indent="MENU_TREE_INDENT"
            show-checkbox
            node-key="id"
            :check-strictly="!form.menuCheckStrictly"
            :empty-text="t('app.systemRolePermission.loading')"
            :props="{ label: 'label', children: 'children', disabled: 'disabled' }"
            @check="handleMenuTreeCheck"
          >
            <template #default="{ data, node }">
              <div class="menu-tree-node-row">
                <span
                  class="menu-tree-node-label"
                  :class="{
                    'is-hidden': !isAppPermissionNode(data) && isMenuPermissionHidden(data),
                    'is-disabled': !isAppPermissionNode(data) && data.disabled,
                    'is-app-node': isAppPermissionNode(data)
                  }"
                  :style="getMenuNodeLabelStyle(node.level)"
                >
                  <span>{{ data.label }}</span>
                  <span v-if="isAppPermissionNode(data) && !data.children?.length" class="menu-app-empty-hint">
                    {{ t('app.systemRolePermission.emptyMenu') }}
                  </span>
                  <el-tooltip
                    v-if="!isAppPermissionNode(data) && isMenuPermissionHidden(data)"
                    :content="t('app.systemRolePermission.status.hidden')"
                    placement="top"
                  >
                    <el-icon class="menu-visibility-icon"><Hide /></el-icon>
                  </el-tooltip>
                  <el-tooltip
                    v-if="!isAppPermissionNode(data) && data.disabled"
                    :content="t('app.systemRolePermission.status.disabled')"
                    placement="top"
                  >
                    <el-icon class="menu-disabled-icon"><CircleCloseFilled /></el-icon>
                  </el-tooltip>
                </span>
                <div v-if="data.buttonPermissions?.length" class="menu-tree-node-buttons" @click.stop>
                  <el-checkbox
                    v-for="button in data.buttonPermissions"
                    :key="button.menuId"
                    :model-value="isPermissionChecked(button.menuId)"
                    :disabled="button.disabled"
                    @change="value => handleButtonPermissionChange(data.id, button.menuId, value)"
                    @click.stop
                  >
                    <span class="menu-button-label" :class="{ 'is-disabled': button.disabled }">
                      <span>{{ button.menuName }}</span>
                      <el-tooltip v-if="button.disabled" :content="t('app.systemRolePermission.status.disabled')" placement="top">
                        <el-icon class="menu-button-disabled-icon"><CircleCloseFilled /></el-icon>
                      </el-tooltip>
                    </span>
                  </el-checkbox>
                </div>
              </div>
            </template>
          </el-tree>
        </div>
      </el-tab-pane>
      <el-tab-pane :label="t('app.systemRolePermission.tab.data')" name="data">
        <el-form-item :label="t('app.systemRolePermission.field.permissionScope')">
          <el-select v-model="form.dataScope" @change="dataScopeSelectChange">
            <el-option v-for="item in dataScopeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item v-show="form.dataScope === '2'" :label="t('app.systemRolePermission.field.dataPermission')">
          <el-checkbox v-model="deptExpandModel" @change="value => handleCheckedTreeExpand(value, 'dept')">
            {{ t('app.systemRolePermission.toggle.expand') }}
          </el-checkbox>
          <el-checkbox v-model="deptNodeAllModel" @change="value => handleCheckedTreeNodeAll(value, 'dept')">
            {{ t('app.systemRolePermission.toggle.selectAll') }}
          </el-checkbox>
          <el-checkbox v-model="form.deptCheckStrictly" @change="value => handleCheckedTreeConnect(value, 'dept')">
            {{ t('app.systemRolePermission.toggle.parentChild') }}
          </el-checkbox>
          <el-tree
            ref="deptRef"
            class="tree-border"
            :data="deptOptions"
            show-checkbox
            default-expand-all
            node-key="id"
            :check-strictly="!form.deptCheckStrictly"
            :empty-text="t('app.systemRolePermission.loading')"
            :props="{ label: 'label', children: 'children' }"
          />
        </el-form-item>
      </el-tab-pane>
    </el-tabs>
  </el-form>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue';
import { CircleCloseFilled, Hide } from '@element-plus/icons-vue';
import type { MenuTreeOption, RoleMenuButtonOption } from '@/api/system/menu/types';
import type { DeptTreeOption, RoleForm } from '@/api/system/role/types';
import { useAppI18n } from '@/utils/i18n';

/** 数据权限范围下拉选项，取值对应后端角色 `dataScope` 枚举。 */
interface DataScopeOption {
  value: string;
  label: string;
}

type RoleMenuPermissionNodeType = 'app' | 'menu';

/**
 * 角色菜单权限树节点。
 *
 * @remarks
 * 父组件会把应用分组包装成虚拟节点，并把按钮权限挂在菜单节点上供面板并排渲染。
 */
interface RoleMenuPermissionOption extends MenuTreeOption {
  nodeType: RoleMenuPermissionNodeType;
  appId?: string | number;
  buttonPermissions: RoleMenuButtonOption[];
  disabled?: boolean;
  children?: RoleMenuPermissionOption[];
}

const props = defineProps<{
  /** 角色编辑表单对象，菜单父子联动和数据权限范围会直接写入该对象。 */
  form: RoleForm;
  /** 权限页签加载态，父组件在加载菜单树、部门树或角色权限回显时传入。 */
  permissionLoading: boolean;
  /** 当前权限配置页签，菜单权限和数据权限共用同一个面板但由父组件持有状态。 */
  permissionTab: 'data' | 'menu';
  /** 菜单树是否全部展开，组件只触发变更，具体批量展开逻辑在父组件执行。 */
  menuExpand: boolean;
  /** 菜单树是否全选，名称沿用旧业务语义：nodeAll 表示当前树节点批量选中状态。 */
  menuNodeAll: boolean;
  /** 部门树是否全部展开，仅在自定义数据权限范围下可见。 */
  deptExpand: boolean;
  /** 部门树是否全选，和菜单树保持同一受控命名协议。 */
  deptNodeAll: boolean;
  /** 菜单权限树数据，包含应用分组、菜单节点和按钮权限子集合。 */
  menuOptions: RoleMenuPermissionOption[];
  /** 部门数据权限树，取值来自系统部门树接口。 */
  deptOptions: DeptTreeOption[];
  /** 数据权限范围下拉选项，value 必须匹配后端角色 dataScope 枚举。 */
  dataScopeOptions: DataScopeOption[];
  /** 判断菜单权限节点是否应标记为隐藏，隐藏节点仍可展示但会给出视觉提示。 */
  isMenuPermissionHidden: (menu: MenuTreeOption) => boolean;
  /** 判断按钮权限是否已被勾选，按钮权限不走 Element Plus 树内置半选状态。 */
  isPermissionChecked: (permissionId: string | number) => boolean;
  /** 菜单权限树勾选事件，父组件按应用节点或菜单节点分别同步对应权限集合。 */
  handleMenuTreeCheck: (node: RoleMenuPermissionOption) => void;
  /** 按钮权限勾选事件，入参同时带父菜单和按钮菜单 id 以维护后端权限关系。 */
  handleButtonPermissionChange: (
    parentMenuId: string | number,
    buttonMenuId: string | number,
    checked: string | number | boolean
  ) => void;
  /** 批量展开或收起菜单/部门树，type 区分两棵树但逻辑由父组件集中处理。 */
  handleCheckedTreeExpand: (value: unknown, type: string) => void;
  /** 批量全选或清空菜单/部门树，type 区分菜单权限和数据权限。 */
  handleCheckedTreeNodeAll: (value: unknown, type: string) => void;
  /** 切换父子联动模式，最终写入 RoleForm 的 checkStrictly 字段。 */
  handleCheckedTreeConnect: (value: unknown, type: string) => void;
  /** 数据权限范围变化回调，父组件负责在非自定义范围时清理部门勾选。 */
  dataScopeSelectChange: (value: string) => void;
}>();

const emit = defineEmits<{
  /** 同步当前权限页签，避免关闭弹窗再打开时丢失用户正在配置的区域。 */
  'update:permissionTab': [value: 'data' | 'menu'];
  /** 同步菜单树展开开关，真实树节点展开由父组件通过 expose 方法完成。 */
  'update:menuExpand': [value: boolean];
  /** 同步菜单树全选开关，避免 checkbox 视觉状态和树实例状态分离。 */
  'update:menuNodeAll': [value: boolean];
  /** 同步部门树展开开关，仅影响自定义数据权限树。 */
  'update:deptExpand': [value: boolean];
  /** 同步部门树全选开关，父组件据此批量设置部门树勾选节点。 */
  'update:deptNodeAll': [value: boolean];
}>();

/** 数据权限表单实例，用于父组件保存成功或关闭前清理校验状态。 */
const dataScopeRef = ref<ElFormInstance>();
/** 菜单权限树实例，expose 给父组件读取全选、半选和批量设置节点。 */
const menuRef = ref<ElTreeInstance>();
/** 部门权限树实例，expose 给父组件维护自定义数据范围的勾选节点。 */
const deptRef = ref<ElTreeInstance>();
/** 菜单树每层缩进像素，用于抵消 Element Plus 缩进后仍保持按钮权限列对齐。 */
const MENU_TREE_INDENT = 18;
const { t } = useAppI18n();

/** 菜单树标签的 CSS 变量类型，用于按层级抵消 Element Plus 默认缩进。 */
interface MenuNodeLabelStyle extends CSSProperties {
  '--menu-tree-node-offset': string;
}

/** 判断权限树节点是否为应用分组节点。 */
function isAppPermissionNode(menu: RoleMenuPermissionOption): boolean {
  return menu.nodeType === 'app';
}

/**
 * 根据 Element Plus 树缩进收窄菜单名称列，避免按钮权限列随子级节点右移。
 */
function getMenuNodeLabelStyle(level: number): MenuNodeLabelStyle {
  return {
    '--menu-tree-node-offset': `${Math.max(0, level - 1) * MENU_TREE_INDENT}px`
  };
}

// 权限面板状态需要和树节点联动，独立保存可避免页签切换时丢失用户选择。
const permissionTabModel = computed({
  get: () => props.permissionTab,
  set: (value: 'data' | 'menu') => {
    emit('update:permissionTab', value);
  }
});

// 菜单树展开状态独立于勾选状态，切换页签或重载角色时不能误改授权结果。
const menuExpandModel = computed({
  get: () => props.menuExpand,
  set: (value: boolean) => {
    emit('update:menuExpand', value);
  }
});

// 菜单父子联动开关影响半选节点提交语义，必须和展开状态分开维护。
const menuNodeAllModel = computed({
  get: () => props.menuNodeAll,
  set: (value: boolean) => {
    emit('update:menuNodeAll', value);
  }
});

// 部门树展开状态只影响数据范围面板展示，不应改变已选择的数据权限节点。
const deptExpandModel = computed({
  get: () => props.deptExpand,
  set: (value: boolean) => {
    emit('update:deptExpand', value);
  }
});

// 部门父子联动开关决定数据权限节点提交方式，不能和菜单授权联动开关混用。
const deptNodeAllModel = computed({
  get: () => props.deptNodeAll,
  set: (value: boolean) => {
    emit('update:deptNodeAll', value);
  }
});

/**
 * 重置权限表单校验状态。
 */
function resetFields(): void {
  dataScopeRef.value?.resetFields();
}

/**
 * 返回菜单树全选节点。
 */
function getMenuCheckedKeys(leafOnly: boolean): Array<string | number> {
  return (menuRef.value?.getCheckedKeys(leafOnly) ?? []) as Array<string | number>;
}

/**
 * 返回菜单树半选节点。
 */
function getMenuHalfCheckedKeys(): Array<string | number> {
  return (menuRef.value?.getHalfCheckedKeys() ?? []) as Array<string | number>;
}

/**
 * 清空并设置菜单树勾选节点。
 */
function setMenuCheckedKeys(keys: Array<string | number>): void {
  menuRef.value?.setCheckedKeys(keys);
}

/**
 * 设置单个菜单树节点勾选状态。
 */
function setMenuChecked(key: string | number, checked: boolean, deep: boolean): void {
  menuRef.value?.setChecked(key, checked, deep);
}

/**
 * 返回菜单树内部节点映射，供批量展开兼容 Element Plus 树实例。
 */
function getMenuNodeMap(): Record<string, { expanded: boolean }> | undefined {
  return menuRef.value?.store?.nodesMap as Record<string, { expanded: boolean }> | undefined;
}

/**
 * 返回部门树全选节点。
 */
function getDeptCheckedKeys(): Array<string | number> {
  return (deptRef.value?.getCheckedKeys() ?? []) as Array<string | number>;
}

/**
 * 返回部门树半选节点。
 */
function getDeptHalfCheckedKeys(): Array<string | number> {
  return (deptRef.value?.getHalfCheckedKeys() ?? []) as Array<string | number>;
}

/**
 * 设置部门树勾选节点。
 */
function setDeptCheckedKeys(keys: Array<string | number>): void {
  deptRef.value?.setCheckedKeys(keys);
}

/**
 * 设置部门树勾选节点对象。
 */
function setDeptCheckedNodes(nodes: DeptTreeOption[]): void {
  const tree = deptRef.value;
  if (!tree) {
    return;
  }
  const setCheckedNodes = tree.setCheckedNodes as unknown as (checkedNodes: DeptTreeOption[]) => void;
  setCheckedNodes(nodes);
}

/**
 * 返回部门树内部节点映射，供批量展开兼容 Element Plus 树实例。
 */
function getDeptNodeMap(): Record<string, { expanded: boolean }> | undefined {
  return deptRef.value?.store?.nodesMap as Record<string, { expanded: boolean }> | undefined;
}

defineExpose({
  resetFields,
  getMenuCheckedKeys,
  getMenuHalfCheckedKeys,
  setMenuCheckedKeys,
  setMenuChecked,
  getMenuNodeMap,
  getDeptCheckedKeys,
  getDeptHalfCheckedKeys,
  setDeptCheckedKeys,
  setDeptCheckedNodes,
  getDeptNodeMap
});
</script>

<style lang="scss" scoped>
.role-permission-panel {
  --menu-name-col-width: 190px;
  --menu-tree-leading-offset: 46px;

  :deep(.el-tabs__header) {
    margin-bottom: 16px;
  }

  :deep(.tree-border) {
    max-height: 320px;
    padding: 8px;
    border-radius: 6px;
    overflow: auto;
  }

  .menu-tree-permission-wrap.tree-border {
    display: flex;
    flex-direction: column;
    max-height: 320px;
    margin-top: 8px;
    padding: 0;
    overflow: hidden;
  }

  .menu-tree-permission-wrap .menu-tree-panel {
    flex: 1 1 auto;
    min-height: 0;
    padding: 8px;
    overflow: auto;
  }

  :deep(.menu-tree-panel .el-tree-node__content) {
    min-height: var(--app-control-height);
    height: auto;
    align-items: flex-start;
    padding-top: 0;
    padding-bottom: 0;
  }

  :deep(.menu-tree-panel .el-tree-node__content > .el-tree-node__expand-icon) {
    margin-top: calc((var(--app-control-height) - 24px) / 2);
  }

  .menu-tree-permission-wrap .menu-tree-header {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    gap: 12px;
    padding: 8px 12px 8px calc(var(--menu-tree-leading-offset) + 8px);
    color: var(--el-text-color-secondary);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    background: var(--el-fill-color-light);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .menu-tree-permission-wrap .menu-tree-header-name {
    width: var(--menu-name-col-width);
    flex: none;
  }

  .menu-tree-permission-wrap .menu-tree-header-buttons {
    flex: 1;
    min-width: 0;
  }

  :deep(.menu-tree-node-row) {
    width: 100%;
    min-height: var(--app-control-height);
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  :deep(.menu-tree-node-label) {
    width: calc(var(--menu-name-col-width) - var(--menu-tree-node-offset, 0px));
    min-width: 0;
    flex: none;
    display: inline-flex;
    align-items: center;
    min-height: var(--app-control-height);
    gap: 6px;
    line-height: var(--app-line-height-base);
    color: var(--el-text-color-primary);
    box-sizing: border-box;
  }

  :deep(.menu-tree-node-label.is-hidden:not(.is-disabled)) {
    color: var(--el-text-color-secondary);
  }

  :deep(.menu-tree-node-label.is-disabled) {
    color: var(--el-color-danger);
  }

  :deep(.menu-tree-node-label.is-app-node) {
    color: var(--el-color-primary);
    font-weight: 600;
  }

  :deep(.menu-app-empty-hint) {
    color: var(--el-text-color-placeholder);
    font-size: 12px;
    font-weight: 400;
  }

  :deep(.menu-visibility-icon) {
    flex: 0 0 auto;
    margin-top: 0;
    font-size: 14px;
    color: var(--el-text-color-secondary);
  }

  :deep(.menu-disabled-icon) {
    flex: 0 0 auto;
    margin-top: 0;
    font-size: 14px;
    color: var(--el-color-danger);
  }

  :deep(.menu-tree-node-buttons) {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    min-height: var(--app-control-height);
  }

  :deep(.menu-button-label) {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  :deep(.menu-button-label.is-disabled) {
    color: var(--el-color-danger);
  }

  :deep(.menu-button-disabled-icon) {
    flex: 0 0 auto;
    margin-top: 0;
    font-size: 14px;
    color: var(--el-color-danger);
  }

  @media (max-width: 900px) {
    --menu-name-col-width: 150px;
  }
}
</style>
