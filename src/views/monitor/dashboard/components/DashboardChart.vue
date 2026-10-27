<template>
  <div class="chart-shell" :aria-busy="loading">
    <div ref="chartHost" class="chart-host" role="img" :aria-label="label" />
    <div v-if="loading" class="chart-overlay" role="status">{{ loadingText }}</div>
    <div v-else-if="error || chartFailure" class="chart-overlay chart-error" role="alert">
      {{ error || chartFailure }}
    </div>
    <div v-else-if="!option" class="chart-overlay" role="status">{{ emptyText }}</div>
  </div>
</template>

<script setup lang="ts">
import { init, use, type EChartsType } from 'echarts/core';
import type { EChartsOption } from 'echarts';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue';

/** 每块图表独立展示接口状态，避免一块请求失败隐藏其他图表。 */
interface Props {
  /** 当前图表选项；没有数据时为 null。 */
  option: EChartsOption | null;
  /** 此图表对应的数据是否正在读取。 */
  loading: boolean;
  /** 接口失败时显示的具体原因。 */
  error: string;
  /** 供辅助技术识别的图表名称。 */
  label: string;
  /** 数据请求期间的提示。 */
  loadingText: string;
  /** 有效响应为空时的提示。 */
  emptyText: string;
}

const props = defineProps<Props>();
const chartHost = ref<HTMLDivElement>();
const chartFailure = ref('');
let chart: EChartsType | undefined;
let observer: ResizeObserver | undefined;
/** 路由失活后禁止图表渲染，避免已释放的画布被异步回调重建。 */
let active = false;

// 注册 ECharts 官方导出的安装函数，模块命名空间本身不能传给 use。
use([LineChart, BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

/** 等容器有实际尺寸后创建或更新画布，避免侧栏切换时留下零宽图表。 */
function renderChart(): void {
  const host = chartHost.value;
  if (!active || !host) return;
  // 接口出错或数据为空时清除旧画布，避免显示上一次查询结果。
  if (props.error || !props.option) {
    chart?.clear();
    return;
  }
  if (props.loading) return;
  if (host.clientWidth <= 0 || host.clientHeight <= 0) return;
  try {
    chartFailure.value = '';
    chart ??= init(host);
    chart.setOption(props.option, { notMerge: true });
    chart.resize();
  } catch (error) {
    chartFailure.value = `${props.label}: ${error instanceof Error ? error.message : String(error)}`;
    chart?.dispose();
    chart = undefined;
  }
}

/** 在路由激活时监听真实容器尺寸，避免侧栏折叠后图表宽度过期。 */
function activate(): void {
  if (active) return;
  active = true;
  if (chartHost.value) {
    observer = new ResizeObserver(renderChart);
    observer.observe(chartHost.value);
  }
  void nextTick(renderChart);
}

/** KeepAlive 失活与销毁均释放 Canvas 和 ResizeObserver。 */
function deactivate(): void {
  active = false;
  observer?.disconnect();
  observer = undefined;
  chart?.dispose();
  chart = undefined;
}

watch(() => [props.option, props.loading, props.error], () => {
  chartFailure.value = '';
  void nextTick(renderChart);
});
onMounted(activate);
onActivated(activate);
onDeactivated(deactivate);
onBeforeUnmount(deactivate);
</script>

<style scoped lang="scss">
.chart-shell {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.chart-host {
  width: 100%;
  height: 100%;
}

.chart-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 12px;
  color: #8a98aa;
  font-size: 12px;
  text-align: center;
  background: #fff;
}

.chart-error {
  color: #c65f5f;
}
</style>
