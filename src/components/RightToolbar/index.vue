<template>
  <div class="top-right-btn" :style="style">
    <el-row class="toolbar-row">
      <el-tooltip
        v-if="search"
        class="item"
        effect="dark"
        :content="showSearch ? t('app.common.hideSearch') : t('app.common.showSearch')"
        placement="top"
        :persistent="false"
      >
        <el-button circle icon="Search" @click="toggleSearch()" />
      </el-tooltip>
      <el-tooltip class="item" effect="dark" :content="t('common.refresh')" placement="top" :persistent="false">
        <el-button circle icon="Refresh" @click="refresh()" />
      </el-tooltip>
      <el-tooltip v-if="columns" class="item" effect="dark" :content="t('app.common.showColumns')" placement="top" :persistent="false">
        <div class="show-btn">
          <el-popover placement="bottom" trigger="click" :persistent="false" @show="syncColumnTree">
            <div class="tree-header">{{ t('app.common.showColumns') }}</div>
            <el-tree
              ref="columnRef"
              :data="columns"
              show-checkbox
              node-key="key"
              :props="{ label: 'label', children: 'children' } as any"
              @check="columnChange"
            ></el-tree>
            <template #reference>
              <el-button circle icon="Menu" />
            </template>
          </el-popover>
        </div>
      </el-tooltip>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import cache from '@/plugins/cache';
import { useAppI18n } from '@/utils/i18n';
import { propTypes } from '@/utils/propTypes';

const props = defineProps({
  showSearch: propTypes.bool.def(true),
  columns: propTypes.fieldOption,
  search: propTypes.bool.def(true),
  gutter: propTypes.number.def(10),
  /* 列显隐状态记忆的 localStorage key（传入则启用记忆，不传则不记忆） */
  storageKey: propTypes.string.def('')
});

// 列设置树实例只用于工具栏弹层内部勾选控制，不参与业务表格数据状态。
const columnRef = ref<ElTreeInstance>();
const emits = defineEmits(['update:showSearch', 'queryTable']);
const { t } = useAppI18n();

// 工具栏偏移样式由搜索栏显示状态推导，保证折叠搜索区时按钮位置稳定。
const style = computed(() => {
  const ret: any = {};
  if (props.gutter) {
    ret.marginRight = `${props.gutter / 2}px`;
  }
  return ret;
});

// 搜索
function toggleSearch() {
  emits('update:showSearch', !props.showSearch);
}

// 刷新
function refresh() {
  emits('queryTable');
}

// 将当前列显隐状态持久化到 localStorage
function saveStorage() {
  if (!props.storageKey) return;
  try {
    const state: Record<string, boolean> = {};
    props.columns?.forEach((col, index) => {
      state[index] = col.visible;
    });
    cache.local.setJSON(props.storageKey, state);
  } catch (e) {}
}

// 更改数据列的显示和隐藏
function columnChange(...args: any[]) {
  props.columns?.forEach(item => {
    item.visible = args[1].checkedKeys.includes(item.key);
  });
  saveStorage();
}

// 弹层重建后只能从业务列状态恢复勾选 key，不能复用已销毁的 el-tree 内部状态。
const getVisibleColumnKeys = (): number[] => {
  return props.columns?.filter(item => item.visible).map(item => item.key) ?? [];
};

// persistent=false 会销毁弹层内容，必须在每次显示完成后把业务列状态同步到新建的树实例。
function syncColumnTree(): void {
  columnRef.value?.setCheckedKeys(getVisibleColumnKeys());
}

// 显隐列初始默认隐藏列
onMounted(() => {
  // 如果传入了 storageKey，从 localStorage 恢复列显隐状态
  if (props.storageKey) {
    try {
      const saved = cache.local.getJSON(props.storageKey);
      if (saved && typeof saved === 'object') {
        props.columns?.forEach((col, index) => {
          if (saved[index] !== undefined) col.visible = saved[index];
        });
      }
    } catch (e) {}
  }
  syncColumnTree();
});
</script>

<style lang="scss" scoped>
:deep(.el-button.is-circle) {
  width: 32px;
  height: 32px;
  border-radius: var(--app-radius-md);
  background: var(--app-elevated-soft-bg);
  border: 1px solid var(--app-surface-border);
  color: var(--app-text-muted);
  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease,
    background 0.25s ease;

  &:hover {
    transform: none;
    color: var(--app-accent-strong);
    background: var(--app-accent-soft);
    border-color: var(--app-accent-border);
  }
}

:deep(.el-transfer__button) {
  border-radius: 50%;
  display: block;
  margin-left: 0px;
}
:deep(.el-transfer__button:first-child) {
  margin-bottom: 10px;
}

.my-el-transfer {
  text-align: center;
}

.toolbar-row {
  gap: 8px;
}

.tree-header {
  width: 100%;
  line-height: 24px;
  text-align: center;
  font-weight: 700;
  color: var(--app-text-title);
}

.show-btn {
  margin-left: 0;
}
</style>
