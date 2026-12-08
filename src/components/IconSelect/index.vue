<template>
  <div class="relative" :style="{ width: width }">
    <el-input v-model="modelValue" readonly :disabled="disabled" :placeholder="t('app.iconSelect.choose')" @click="openPicker">
      <template #prepend>
        <svg-icon :icon-class="modelValue" />
      </template>
    </el-input>

    <!-- 双向同步可见状态，确保 Element Plus 的点击外部关闭事件能回写本地状态。 -->
    <el-popover v-if="!disabled" v-model:visible="visible" shadow="none" placement="bottom-end" trigger="click" :width="450">
      <template #reference>
        <div
          class="cursor-pointer text-[#999] absolute right-[10px] top-0 height-[32px] leading-[32px]"
        >
          <CaretTop v-show="visible" />
          <CaretBottom v-show="!visible" />
        </div>
      </template>

      <el-input v-model="filterValue" class="p-2" :placeholder="t('app.iconSelect.search')" clearable @input="filterIcons" />

      <div class="iconify-panel">
        <div class="iconify-heading">{{ t('app.iconSelect.customHint') }}</div>
        <div class="iconify-form">
          <el-input
            v-model="customIcon"
            :placeholder="t('app.iconSelect.customPlaceholder')"
            clearable
            @keyup.enter="applyCustomIcon"
          />
          <el-button type="primary" plain @click="applyCustomIcon">{{ t('app.iconSelect.use') }}</el-button>
        </div>
      </div>

      <el-scrollbar height="w-[200px]">
        <ul class="icon-list">
          <el-tooltip
            v-for="(iconName, index) in iconNames"
            :key="index"
            :content="iconName"
            placement="bottom"
            effect="light"
            :teleported="false"
            :enterable="false"
          >
            <li :class="['icon-item', { active: modelValue == iconName }]" @click="selectedIcon(iconName)">
              <svg-icon color="var(--el-text-color-regular)" :icon-class="iconName" />
            </li>
          </el-tooltip>
        </ul>
      </el-scrollbar>
    </el-popover>
  </div>
</template>

<script setup lang="ts">
import icons from '@/components/IconSelect/requireIcons';
import { useAppI18n } from '@/utils/i18n';
import { propTypes } from '@/utils/propTypes';

const props = defineProps({
  modelValue: propTypes.string.isRequired,
  width: propTypes.string.def('100%'),
  // 是否禁用选择，仅展示当前图标
  disabled: propTypes.bool.def(false)
});

const emit = defineEmits(['update:modelValue']);
const { t } = useAppI18n();
// 图标选择弹层的本地可见状态，避免点击触发器时直接改写父组件数据。
const visible = ref(false);
const { modelValue, width } = toRefs(props);
const iconNames = ref<string[]>(icons);

const filterValue = ref('');
const customIcon = ref('');

/** 禁用态不打开图标选择面板。 */
const openPicker = () => {
  if (props.disabled) {
    return;
  }
  visible.value = !visible.value;
};

/**
 * 筛选图标
 */
const filterIcons = () => {
  if (filterValue.value) {
    iconNames.value = icons.filter(iconName => iconName.includes(filterValue.value));
  } else {
    iconNames.value = icons;
  }
};
/**
 * 选择图标
 * @param iconName 选择的图标名称
 */
const selectedIcon = (iconName: string) => {
  emit('update:modelValue', iconName);
  visible.value = false;
};

const applyCustomIcon = () => {
  const value = customIcon.value.trim();
  if (!value) return;
  emit('update:modelValue', value);
  visible.value = false;
};

watch(
  () => props.modelValue,
  value => {
    customIcon.value = value?.includes(':') ? value : '';
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.el-scrollbar {
  max-height: calc(50vh - 100px) !important;
  overflow-y: auto;
}
.el-divider--horizontal {
  margin: 10px auto !important;
}

.iconify-panel {
  padding: 2px 4px 12px;
}

.iconify-heading {
  margin-bottom: 8px;
  color: var(--app-text-muted);
  font-size: 12px;
  font-weight: 600;
}

.iconify-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}

.icon-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(48px, 1fr));
  gap: 8px;
  padding: 4px;
  margin-top: 10px;

  .icon-item {
    cursor: pointer;
    min-height: 44px;
    padding: 8px 6px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    border: 1px solid var(--app-surface-border);
    border-radius: var(--app-radius-md);
    background: var(--app-surface-bg);
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      color 0.2s ease,
      transform 0.2s ease;

    &:hover {
      border-color: var(--el-color-primary);
      background: var(--app-accent-soft);
      color: var(--el-color-primary);
      transform: none;
    }
  }

  .active {
    border-color: var(--el-color-primary);
    background: var(--app-accent-soft);
    color: var(--el-color-primary);
  }
}
</style>
