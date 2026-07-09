<template>
  <button
    type="button"
    class="switch-app-card group relative isolate h-[88px] w-full shrink-0 border-0 bg-transparent p-0 text-left outline-none disabled:pointer-events-none disabled:cursor-wait disabled:opacity-80 sm:w-[198px]"
    :disabled="disabled"
    :aria-busy="launching"
    :aria-label="card.name"
    @click="emit('launch', card)"
  >
    <span
      class="pointer-events-none relative flex h-full w-full transform-gpu items-center gap-3 rounded-2xl border border-slate-200/70 bg-white px-3 shadow-none transition-[transform,box-shadow,border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-blue-300 group-hover:bg-[#f1f7ff] group-hover:shadow-[inset_0_0_0_1px_rgba(37,99,235,0.28),inset_0_0_22px_rgba(37,99,235,0.06)] group-focus-visible:border-blue-400 group-focus-visible:shadow-[inset_0_0_0_1px_rgba(37,99,235,0.34),inset_0_0_22px_rgba(37,99,235,0.08)] group-active:scale-[0.99] motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-[1.01] motion-safe:group-active:translate-y-0 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
      :class="{ 'border-blue-300 bg-[#f1f7ff] shadow-[inset_0_0_0_1px_rgba(37,99,235,0.28),inset_0_0_22px_rgba(37,99,235,0.06)]': launching }"
      :style="card.logoStyle"
    >
      <span
        class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-[var(--app-logo-soft)] text-[13px] font-semibold text-[var(--app-logo-color)] ring-1 ring-[var(--app-logo-ring)] shadow-[0_8px_18px_var(--app-logo-shadow)]"
        aria-hidden="true"
      >
        <img v-if="card.iconUrl" class="h-full w-full object-cover" :src="card.iconUrl" alt="" loading="lazy" decoding="async" />
        <span v-else>{{ card.logoText }}</span>
      </span>

      <span class="min-w-0 flex-1">
        <strong class="block truncate text-[13.5px] font-semibold leading-5 text-slate-900">{{ card.name }}</strong>
        <small class="mt-0.5 block truncate text-xs leading-4 text-slate-500">{{ subtitle }}</small>
      </span>

      <LoaderCircle
        v-if="launching"
        class="absolute right-3 top-3 h-3.5 w-3.5 animate-spin text-blue-500"
        aria-hidden="true"
      />
    </span>
  </button>
</template>

<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue';
import type { ApplicationSwitchCardView } from '../types';

/** 应用卡片只承载启动器列表的统一视觉协议，最近访问和全部应用共享同一套尺寸与交互。 */
interface ApplicationCardProps {
  /** 已经在组合式函数中预计算好的应用视图模型。 */
  card: ApplicationSwitchCardView;
  /** 第二行说明文案，最近访问展示访问时间，全部应用展示描述或分类。 */
  subtitle: string;
  /** 当前卡片是否处于启动跳转中。 */
  launching: boolean;
  /** 页面存在全局导航任务时禁用重复启动。 */
  disabled: boolean;
}

const { card, subtitle, launching, disabled } = defineProps<ApplicationCardProps>();
const emit = defineEmits<{
  /** 请求父级启动当前卡片对应的应用。 */
  launch: [card: ApplicationSwitchCardView];
}>();
</script>
