<template>
  <el-col
    :lg="modelCollapsed ? 1 : expandedSpan"
    :xs="24"
    class="tree-panel-col"
    :class="{ 'is-collapsed': modelCollapsed }"
  >
    <el-card shadow="hover" class="side-panel tree-panel-shell" :class="{ 'is-collapsed': modelCollapsed }">
      <template #header>
        <div
          class="panel-heading search-panel-toggle tree-panel-header"
          :class="{ 'is-collapsed': modelCollapsed }"
          @click.stop="toggleCollapsed"
        >
          <div v-show="!modelCollapsed">
            <h3>{{ title }}</h3>
          </div>
        </div>
      </template>
      <template v-if="!modelCollapsed">
        <el-input v-model="filterText" :placeholder="effectivePlaceholder" prefix-icon="Search" clearable />
        <el-tree
          ref="treeRef"
          class="mt-2 dept-tree"
          :node-key="nodeKey"
          :data="data"
          :props="mergedTreeProps as any"
          :expand-on-click-node="false"
          :filter-node-method="internalFilterNode"
          :default-expanded-keys="defaultExpandedKeys"
          highlight-current
          @node-click="onNodeClick"
        >
          <template #default="{ data: nodeData }">
            <span class="tree-node-label" :class="{ 'is-disabled': isNodeDisabled(nodeData) }">
              <span>{{ getNodeLabel(nodeData) }}</span>
              <el-tooltip v-if="isNodeDisabled(nodeData)" :content="t('app.treePanel.disabled')" placement="top">
                <el-icon class="tree-node-disabled-icon"><CircleCloseFilled /></el-icon>
              </el-tooltip>
            </span>
          </template>
        </el-tree>
      </template>
    </el-card>
  </el-col>
</template>

<script setup lang="ts">
import { CircleCloseFilled } from '@element-plus/icons-vue';
import { useAppI18n } from '@/utils/i18n';

type TreePanelNodeKey = string | number;
type TreePanelNodeData = Record<string, unknown>;

interface TreePanelNode {
  data: TreePanelNodeData;
  childNodes: TreePanelNode[];
  expanded: boolean;
  expand: (callback?: (() => void) | null, expandParent?: boolean) => void;
  collapse: () => void;
}

const props = withDefaults(
  defineProps<{
    /** 面板标题 */
    title: string;
    /** 搜索输入框占位文字 */
    placeholder?: string;
    /** 树数据 */
    data: TreePanelNodeData[];
    /** el-tree node-key */
    nodeKey?: string;
    /** el-tree props 配置 */
    treeProps?: Record<string, string>;
    /** 节点禁用字段名，未提供或字段不存在则忽略 */
    disabledField?: string;
    /** 展开时占的栅格列数 (lg) */
    expandedSpan?: number;
    /** 默认过滤字段名 (用于内置 filterNode) */
    filterField?: string;
    /** 自定义过滤方法，传入则覆盖默认 filterField 逻辑 */
    filterNodeMethod?: (value: string, data: TreePanelNodeData) => boolean;
    /** 折叠状态 (v-model:collapsed) */
    collapsed?: boolean;
  }>(),
  {
    nodeKey: 'id',
    treeProps: () => ({ label: 'label', children: 'children' }),
    disabledField: 'disabled',
    expandedSpan: 5,
    filterField: 'label',
    collapsed: false
  }
);

const { t } = useAppI18n();
const emit = defineEmits<{
  'update:collapsed': [value: boolean];
  'node-click': [data: TreePanelNodeData, node: TreePanelNode, component: unknown];
}>();

const modelCollapsed = computed({
  get: () => props.collapsed,
  set: (val: boolean) => emit('update:collapsed', val)
});

const filterText = ref('');
const treeRef = ref<ElTreeInstance>();
const effectivePlaceholder = computed(() => props.placeholder ?? t('app.treePanel.placeholder'));

const mergedTreeProps = computed(() => {
  if (!props.disabledField) {
    return props.treeProps;
  }
  return {
    ...props.treeProps,
    disabled: props.treeProps?.disabled ?? props.disabledField
  };
});

const getNodeKey = (data: TreePanelNodeData): TreePanelNodeKey | undefined => {
  const key = data[props.nodeKey];
  return typeof key === 'string' || typeof key === 'number' ? key : undefined;
};

const defaultExpandedKeys = computed<TreePanelNodeKey[]>(() => {
  return props.data.reduce<TreePanelNodeKey[]>((keys, item) => {
    const key = getNodeKey(item);
    if (key !== undefined) {
      keys.push(key);
    }
    return keys;
  }, []);
});

const getNodeLabel = (data: TreePanelNodeData) => {
  const labelField = props.treeProps?.label ?? 'label';
  return data?.[labelField] ?? '';
};

const isNodeDisabled = (data: TreePanelNodeData) => {
  if (!props.disabledField) {
    return false;
  }
  return Boolean(data?.[props.disabledField]);
};

const toggleCollapsed = () => {
  modelCollapsed.value = !modelCollapsed.value;
};

const internalFilterNode = (value: string, data: TreePanelNodeData) => {
  if (props.filterNodeMethod) {
    return props.filterNodeMethod(value, data);
  }
  if (!value) return true;
  const fieldValue = data[props.filterField];
  return typeof fieldValue === 'string' && fieldValue.includes(value);
};

watchEffect(
  () => {
    treeRef.value?.filter(filterText.value);
  },
  { flush: 'post' }
);

const collapseDescendantNodes = (node: TreePanelNode): void => {
  node.childNodes.forEach(childNode => {
    collapseDescendantNodes(childNode);
    childNode.collapse();
  });
};

/** 点击部门节点时只展开当前节点的下一层，避免一次性铺开整棵深层组织树。 */
const expandNodeNextLevel = (node: TreePanelNode): void => {
  collapseDescendantNodes(node);
  if (node.childNodes.length > 0 && !node.expanded) {
    node.expand(null, false);
  }
};

const onNodeClick = (data: TreePanelNodeData, node: TreePanelNode, component: unknown) => {
  if (isNodeDisabled(data)) {
    treeRef.value?.setCurrentKey(undefined);
    return;
  }
  expandNodeNextLevel(node);
  emit('node-click', data, node, component);
};

const contentSpan = computed(() => (modelCollapsed.value ? 23 : 24 - props.expandedSpan));

const setCurrentKey = (key: TreePanelNodeKey | undefined) => treeRef.value?.setCurrentKey(key);

defineExpose({
  treeRef,
  contentSpan,
  setCurrentKey
});
</script>

<style lang="scss" scoped>
$mobile-breakpoint: 900px;

.tree-panel-col {
  min-width: 0;
  transition:
    max-width 0.24s ease,
    flex-basis 0.24s ease;
}

.tree-panel-col.is-collapsed {
  max-width: 56px;
  flex: 0 0 56px;
}

.tree-panel-shell,
.side-panel {
  height: 100%;
}

.tree-panel-shell {
  --tree-panel-max-height: 620px;
}

.tree-panel-shell :deep(.el-card__header) {
  display: block;
  min-height: var(--app-panel-header-height);
  padding: 8px 16px !important;
}

.tree-panel-shell :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  height: var(--tree-panel-max-height);
  min-height: 0;
  max-height: var(--tree-panel-max-height);
  overflow: hidden;
}

.tree-panel-header {
  cursor: pointer;
  user-select: none;
}

.tree-panel-header::after {
  display: block;
  width: 9px;
  min-width: 9px;
  height: 9px;
  margin-left: auto;
  flex-shrink: 0;
  transform-origin: center;
  transform: rotate(135deg);
}

.tree-panel-header.is-collapsed {
  justify-content: center;
}

.side-panel.is-collapsed :deep(.el-card__body) {
  display: none;
}

.tree-panel-shell.is-collapsed :deep(.el-card__header) {
  padding: 8px 0 !important;
}

.tree-panel-shell.is-collapsed .tree-panel-header::after {
  margin-left: 0;
  transform: rotate(-45deg);
}

.dept-tree {
  padding-top: 6px;
  flex: 1 1 auto;
  min-height: 180px;
  max-height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
  scrollbar-width: thin;
}

.dept-tree::-webkit-scrollbar {
  width: 6px;
}

.dept-tree::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--app-text-muted);
  opacity: 0.55;
}

.dept-tree::-webkit-scrollbar-track {
  background: transparent;
}

.tree-panel-shell :deep(.tree-node-label) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  line-height: 22px;
  color: var(--el-text-color-primary);
}

.tree-panel-shell :deep(.tree-node-label.is-disabled) {
  color: var(--el-color-danger);
}

.tree-panel-shell :deep(.tree-node-disabled-icon) {
  flex: 0 0 auto;
  margin-top: 1px;
  font-size: 14px;
  color: var(--el-color-danger);
}

@media (max-width: $mobile-breakpoint) {
  .tree-panel-col {
    max-width: 100%;
    flex: 0 0 100%;
  }

  .tree-panel-shell {
    --tree-panel-max-height: 420px;
  }

  .side-panel.is-collapsed {
    height: auto;
  }
}
</style>
