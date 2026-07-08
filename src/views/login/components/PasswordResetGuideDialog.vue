<template>
  <hyn-dialog
    v-model="dialogVisible"
    :title="$t('app.auth.passwordGuide.title')"
    width="min(1160px, calc(100vw - 32px))"
    body-class="password-reset-guide-body"
  >
    <div class="guide-layout">
      <figure class="guide-figure" :class="{ 'is-ready': guideImageReady }">
        <span v-if="!guideImageReady" class="guide-image-placeholder" aria-hidden="true"></span>
        <img
          :src="passwordResetGuideImage"
          :alt="$t('app.auth.passwordGuide.imageAlt')"
          width="1000"
          height="655"
          decoding="async"
          loading="eager"
          @load="handleGuideImageLoaded"
          @error="handleGuideImageError"
        />
      </figure>
      <div class="guide-copy">
        <h3 class="guide-kicker">{{ $t('app.auth.passwordGuide.kicker') }}</h3>
        <el-steps class="guide-steps" direction="vertical" :active="guideSteps.length" finish-status="process">
          <el-step v-for="(step, index) in guideSteps" :key="step.key">
            <template #icon>
              <span class="guide-step-index">{{ index + 1 }}</span>
            </template>
            <template #title>
              <span class="guide-step-title">{{ step.title }}</span>
            </template>
            <template #description>
              <span class="guide-step-description">{{ step.description }}</span>
            </template>
          </el-step>
        </el-steps>
        <el-alert class="guide-help" type="info" show-icon :closable="false" :title="$t('app.auth.passwordGuide.help')" />
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="closeDialog">{{ $t('app.common.close') }}</el-button>
      </div>
    </template>
  </hyn-dialog>
</template>

<script setup lang="ts">
import passwordResetGuideImage from '@/assets/login/Guide.png';
import { useAppI18n } from '@/utils/i18n';
import { preloadLoginImage } from '../composables/useLoginImagePreload';

// 预加载 link 只需要插入一次；弹窗反复打开时复用浏览器缓存，避免重复污染 head。
let preloadLinkInserted = false;

/** 密码重置指引右侧步骤项，标题和说明分离以匹配 Element Plus Steps 的层级展示。 */
interface PasswordGuideStep {
  key: string;
  title: string;
  description: string;
}

const props = defineProps<{
  /** 控制忘记密码指引弹窗显示状态，由登录入口组件持有。 */
  modelValue: boolean;
}>();

const emit = defineEmits<{
  /** 同步弹窗显示状态，保持与 Element Plus Dialog 的 v-model 协议一致。 */
  (e: 'update:modelValue', value: boolean): void;
}>();

const { t } = useAppI18n();

// 该状态只控制占位骨架淡出，不参与弹窗显隐，避免图片慢加载影响登录表单操作。
const guideImageReady = ref<boolean>(false);

// HynDialog 使用 v-model，本地 computed 只负责透传父组件状态，不在弹窗内保留第二份显示源。
const dialogVisible = computed<boolean>({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
});

/** 按操作顺序生成右侧步骤，文案来自 i18n，避免在模板里硬编码用户可见文本。 */
const guideSteps = computed<PasswordGuideStep[]>(() => [
  {
    key: 'openWorkbench',
    title: t('app.auth.passwordGuide.steps.openWorkbench.title'),
    description: t('app.auth.passwordGuide.steps.openWorkbench.description')
  },
  {
    key: 'findItad',
    title: t('app.auth.passwordGuide.steps.findItad.title'),
    description: t('app.auth.passwordGuide.steps.findItad.description')
  },
  {
    key: 'selectReset',
    title: t('app.auth.passwordGuide.steps.selectReset.title'),
    description: t('app.auth.passwordGuide.steps.selectReset.description')
  },
  {
    key: 'submitEffective',
    title: t('app.auth.passwordGuide.steps.submitEffective.title'),
    description: t('app.auth.passwordGuide.steps.submitEffective.description')
  }
]);

/** 向页面头部登记图片预加载，提前让浏览器把本地指引图加入请求队列。 */
const insertGuideImagePreloadLink = (): void => {
  if (typeof document === 'undefined' || preloadLinkInserted) {
    return;
  }
  const linkElement = document.createElement('link');
  linkElement.rel = 'preload';
  linkElement.as = 'image';
  linkElement.href = passwordResetGuideImage;
  linkElement.setAttribute('fetchpriority', 'low');
  document.head.appendChild(linkElement);
  preloadLinkInserted = true;
};

/** 后台加载并解码指引图，复用登录页统一图片缓存。 */
const preloadGuideImage = async (): Promise<void> => {
  if (typeof window === 'undefined') {
    return;
  }
  await preloadLoginImage(passwordResetGuideImage);
  guideImageReady.value = true;
};

/** 记录预加载失败的资源上下文；真实 img 仍会按浏览器原生错误状态呈现。 */
const handleGuideImagePreloadError = (error: unknown): void => {
  console.warn('Password reset guide image preload failed', {
    url: passwordResetGuideImage,
    message: error instanceof Error ? error.message : String(error)
  });
};

/** 记录真实图片元素加载失败，便于排查构建资源或静态服务问题。 */
const handleGuideImageError = (): void => {
  handleGuideImagePreloadError(new Error(`Password reset guide image failed to render: ${passwordResetGuideImage}`));
};

/** 在登录页首屏渲染后预热指引图，不阻塞表单交互。 */
const scheduleGuideImagePreload = (): void => {
  insertGuideImagePreloadLink();
  if (typeof window === 'undefined') {
    return;
  }
  // 预热放到宏任务里执行，让登录表单、验证码和已有首屏图片先完成本轮渲染。
  window.setTimeout(() => {
    void preloadGuideImage().catch(handleGuideImagePreloadError);
  }, 0);
};

/** 实际 img 元素加载完成后同步状态，覆盖浏览器跳过 preload 回调的情况。 */
const handleGuideImageLoaded = (): void => {
  guideImageReady.value = true;
};

/** 关闭只写回显示状态，不触碰登录表单输入。 */
const closeDialog = (): void => {
  dialogVisible.value = false;
};

onMounted(() => {
  scheduleGuideImagePreload();
});
</script>

<style lang="scss" scoped>
:global(.password-reset-guide-body) {
  padding: 30px 34px 26px;
}

.guide-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(420px, 1fr);
  gap: 32px;
  align-items: stretch;
}

.guide-figure {
  position: relative;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  aspect-ratio: 979 / 642;
  border: 0;
  border-radius: 12px;
  background: #f6f8fb;
}

.guide-figure img {
  width: calc(100% + 4px);
  height: calc(100% + 5px);
  margin: -2px -2px -3px 0;
  display: block;
  object-fit: cover;
  object-position: center;
  background: var(--login-surface, #fff);
  opacity: 0;
  transform: none;
  transition: opacity var(--login-duration, 180ms) var(--login-ease, cubic-bezier(0.2, 0.8, 0.2, 1));
}

.guide-figure.is-ready img {
  opacity: 1;
}

.guide-image-placeholder {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.62) 48%, rgba(255, 255, 255, 0) 100%),
    linear-gradient(180deg, #f7faff 0%, #edf3fb 100%);
  background-size: 180% 100%, 100% 100%;
  animation: guide-image-placeholder 1.1s var(--login-ease, cubic-bezier(0.2, 0.8, 0.2, 1)) infinite;
}

@keyframes guide-image-placeholder {
  from {
    background-position: 120% 0, 0 0;
  }

  to {
    background-position: -80% 0, 0 0;
  }
}

.guide-copy {
  min-width: 0;
  height: auto;
  min-height: 100%;
  padding: 2px 0 6px;
  display: flex;
  flex-direction: column;
}

.guide-kicker {
  margin: 0 0 16px;
  color: var(--login-accent, #176de6);
  font-size: var(--login-text-lg, 16px);
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0;
}

.guide-steps {
  --el-color-primary: var(--login-accent, #176de6);

  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 12px;
}

.guide-steps :deep(.el-step__head) {
  width: 28px;
}

.guide-steps :deep(.el-step__icon) {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background: var(--login-accent, #176de6);
  box-shadow: 0 6px 14px rgba(23, 109, 230, 0.18);
}

.guide-steps :deep(.el-step__line) {
  left: 11px;
  width: 1px;
  background-color: #e5edf7;
}

.guide-steps :deep(.el-step__main) {
  padding-left: 14px;
}

.guide-steps :deep(.el-step__title) {
  padding-bottom: 0;
  color: #172033;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0;
}

.guide-steps :deep(.el-step__description) {
  max-width: 100%;
  margin-top: 4px;
  padding-right: 0;
  padding-bottom: 14px;
  color: #657184;
  font-size: var(--login-text-sm, 13px);
  font-weight: 400;
  line-height: 1.55;
  letter-spacing: 0;
}

.guide-steps :deep(.el-step:last-child .el-step__description) {
  padding-bottom: 0;
}

.guide-step-index {
  width: 100%;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  border-radius: 50%;
}

.guide-step-title {
  display: block;
}

.guide-step-description {
  display: block;
  word-break: break-word;
}

.guide-help {
  margin-top: auto;
  min-height: 42px;
  align-items: center;
  border: 0;
  border-radius: 8px;
  background: #f4f8ff;
}

.guide-help :deep(.el-alert__content) {
  padding-left: 8px;
}

.guide-help :deep(.el-alert__title) {
  color: #8a96a8;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
}

.guide-help :deep(.el-alert__icon) {
  color: #aeb8c6;
}

@media (max-width: 900px) {
  :global(.password-reset-guide-body) {
    padding: 16px;
  }

  .guide-layout {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .guide-kicker {
    margin-bottom: 14px;
    font-size: 17px;
  }

  .guide-figure img {
    max-height: none;
  }

  .guide-steps :deep(.el-step__description) {
    padding-bottom: 16px;
  }
}
</style>
