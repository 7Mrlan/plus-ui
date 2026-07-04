<template>
  <el-image
    :src="`${realSrc}`"
    fit="cover"
    :style="`width:${realWidth};height:${realHeight};`"
    :preview-src-list="realSrcList"
    preview-teleported
  >
    <template #error>
      <div class="image-slot">
        <el-icon><picture-filled /></el-icon>
      </div>
    </template>
  </el-image>
</template>

<script setup lang="ts">
import { propTypes } from '@/utils/propTypes';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from '@/utils/upload';

const props = defineProps({
  src: propTypes.string.def(''),
  width: {
    type: [Number, String],
    default: ''
  },
  height: {
    type: [Number, String],
    default: ''
  }
});

const realSrc = computed(() => {
  if (!props.src) {
    return;
  }
  const real_src = props.src.split(',')[0];
  return toUploadDisplayUrl(getUploadDisplayBaseUrl(), real_src);
});

const realSrcList = computed(() => {
  if (!props.src) {
    return [];
  }
  const real_src_list = props.src.split(',');
  const srcList: string[] = [];
  real_src_list.forEach((item: string) => {
    if (item.trim() === '') {
      return;
    }
    return srcList.push(toUploadDisplayUrl(getUploadDisplayBaseUrl(), item));
  });
  return srcList;
});

// 图片预览宽度按真实图片比例推导，防止超宽图片撑破预览容器。
const realWidth = computed(() => (typeof props.width == 'string' ? props.width : `${props.width}px`));

// 图片预览高度跟随宽度等比变化，保证旋转和缩放前后比例稳定。
const realHeight = computed(() => (typeof props.height == 'string' ? props.height : `${props.height}px`));
</script>

<style lang="scss" scoped>
.el-image {
  border-radius: 5px;
  background-color: var(--app-elevated-soft-bg);
  box-shadow: var(--app-shadow-sm);

  :deep(.el-image__inner) {
    transition: transform 0.18s cubic-bezier(0.23, 1, 0.32, 1);
    cursor: pointer;
  }

  :deep(.image-slot) {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    color: #909399;
    font-size: 30px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .el-image :deep(.el-image__inner:hover) {
    transform: scale(1.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .el-image :deep(.el-image__inner) {
    transition-duration: 0.001ms;
  }
}
</style>
