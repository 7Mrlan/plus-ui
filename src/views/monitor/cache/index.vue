<template>
  <div class="p-2 app-container monitor-cache-page">
    <el-row :gutter="12" class="cache-grid">
      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCache.overviewTitle') }}</h3>
                <p>{{ t('app.monitorCache.overviewSummary') }}</p>
              </div>
            </div>
          </template>

          <div class="el-table el-table--enable-row-hover el-table--medium cache-table">
            <table style="width: 100%">
              <tbody>
                <tr>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.redisVersion') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.redis_version }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.runMode') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">
                      {{ cache.info.redis_mode === 'standalone' ? t('app.monitorCache.value.standalone') : t('app.monitorCache.value.cluster') }}
                    </div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.port') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.tcp_port }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.clients') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.connected_clients }}</div>
                  </td>
                </tr>
                <tr>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.uptimeDays') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.uptime_in_days }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.usedMemory') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.used_memory_human }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.usedCpu') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">
                      {{ parseFloat(cache.info.used_cpu_user_children).toFixed(2) }}
                    </div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.memoryConfig') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">{{ cache.info.maxmemory_human }}</div>
                  </td>
                </tr>
                <tr>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.aofEnabled') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">
                      {{ cache.info.aof_enabled === '0' ? t('app.common.no') : t('app.common.yes') }}
                    </div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.rdbSuccess') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">
                      {{ cache.info.rdb_last_bgsave_status }}
                    </div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.keyCount') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.dbSize" class="cell">{{ cache.dbSize }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div class="cell">{{ t('app.monitorCache.field.networkIo') }}</div>
                  </td>
                  <td class="el-table__cell is-leaf">
                    <div v-if="cache.info" class="cell">
                      {{ cache.info.instantaneous_input_kbps }}kps/{{ cache.info.instantaneous_output_kbps }}kps
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCache.commandStatsTitle') }}</h3>
              </div>
            </div>
          </template>
          <div class="el-table el-table--enable-row-hover el-table--medium cache-chart">
            <div ref="commandstats" style="height: 420px" />
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCache.memoryInfoTitle') }}</h3>
              </div>
            </div>
          </template>
          <div class="el-table el-table--enable-row-hover el-table--medium cache-chart">
            <div ref="usedmemory" style="height: 420px" />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="Cache" lang="ts">
import type { EChartsType } from 'echarts/core';
import { getCache } from '@/api/monitor/cache';
import type { CacheVO } from '@/api/monitor/cache/types';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';

type EChartsRuntime = typeof import('echarts/core');

const { t } = useAppI18n();
const cache = ref<Partial<CacheVO>>({});
const commandstats = ref<HTMLDivElement>();
const usedmemory = ref<HTMLDivElement>();
// 命令统计图和内存仪表盘各自持有 canvas、事件和模型，页面失活时必须分别 dispose。
let commandstatsInstance: EChartsType | undefined;
let usedmemoryInstance: EChartsType | undefined;
// KeepAlive 只会让页面失活，不会销毁组件；异步请求、RAF 和 resize 回调都用它判断是否还允许操作 DOM。
let pageActive = false;
// resize listener 是全局资源，用显式标记保证 activated 重入时不会重复绑定。
let viewportResizeBound = false;
// 记录等待浏览器布局的 RAF，路由快速切走时可以取消，避免隐藏容器上继续 init ECharts。
let chartRenderFrameId: number | null = null;
let echartsRuntimePromise: Promise<EChartsRuntime> | undefined;

/** 动态加载 ECharts 最小运行时；只有用户真正停留在缓存监控页时才解析图表 chunk。 */
const loadEChartsRuntime = async (): Promise<EChartsRuntime> => {
  if (!echartsRuntimePromise) {
    echartsRuntimePromise = Promise.all([
      import('echarts/core'),
      import('echarts/lib/chart/pie.js'),
      import('echarts/lib/chart/gauge.js'),
      import('echarts/lib/component/tooltip.js'),
      import('echarts/lib/renderer/installCanvasRenderer.js')
    ]).then(([echartsRuntime, , , , canvasRenderer]) => {
      // 图表和 tooltip 精确入口会自注册；Canvas 渲染器只暴露 install，需要交给 core 注册。
      echartsRuntime.use([canvasRenderer.install]);
      return echartsRuntime;
    });
  }
  return echartsRuntimePromise;
};

/** 同步刷新两个 ECharts 画布尺寸，只在页面激活且已绑定全局 resize 时调用。 */
const handleResize = (): void => {
  commandstatsInstance?.resize();
  usedmemoryInstance?.resize();
};

/** 只在页面可见或激活时监听窗口 resize，避免多个缓存页后台同时响应全局尺寸变化。 */
const bindViewportResize = (): void => {
  if (viewportResizeBound) {
    return;
  }
  window.addEventListener('resize', handleResize);
  viewportResizeBound = true;
};

/** 与 bindViewportResize 成对释放，保证 deactivated 和 unmount 都不会遗留全局 listener。 */
const unbindViewportResize = (): void => {
  if (!viewportResizeBound) {
    return;
  }
  window.removeEventListener('resize', handleResize);
  viewportResizeBound = false;
};

/** 取消等待中的图表渲染；路由快速切走时不能让 RAF 在隐藏容器上继续 init ECharts。 */
const cancelScheduledChartRender = (): void => {
  if (chartRenderFrameId !== null) {
    window.cancelAnimationFrame(chartRenderFrameId);
    chartRenderFrameId = null;
  }
};

/** 释放 ECharts 实例持有的 canvas、事件和内部模型；缓存页再次激活时按当前 DOM 尺寸重建。 */
const disposeCharts = (): void => {
  cancelScheduledChartRender();
  commandstatsInstance?.dispose();
  usedmemoryInstance?.dispose();
  commandstatsInstance = undefined;
  usedmemoryInstance = undefined;
};

/** ECharts 官方要求 init 前容器已有宽高，否则会产生告警并把无效实例留在 console/heap 分析链路里。 */
const hasUsableChartSize = (element: HTMLDivElement): boolean => {
  return element.clientWidth > 0 && element.clientHeight > 0;
};

/** 缓存接口数据完整后才允许渲染图表，避免用半成品响应创建不可恢复的图表实例。 */
const hasChartData = (value: Partial<CacheVO>): value is CacheVO => {
  return Array.isArray(value.commandStats) && Boolean(value.info);
};

/** 在确认容器可见且有尺寸后创建图表，防止隐藏缓存页或 0 宽高容器触发 ECharts 初始化告警。 */
const renderCharts = (cacheData: CacheVO, echartsRuntime: EChartsRuntime): void => {
  const commandstatsElement = commandstats.value;
  const usedmemoryElement = usedmemory.value;
  if (!commandstatsElement || !usedmemoryElement) {
    throw new Error(t('app.monitorCache.chartContainerMissing'));
  }
  if (!hasUsableChartSize(commandstatsElement) || !hasUsableChartSize(usedmemoryElement)) {
    return;
  }

  // 重建前先释放旧实例，避免 ECharts 把旧 canvas、事件和模型继续挂在同一个 DOM 容器上。
  disposeCharts();
  commandstatsInstance = echartsRuntime.init(commandstatsElement, 'macarons');
  commandstatsInstance.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b} : {c} ({d}%)'
    },
    series: [
      {
        name: t('app.monitorCache.chart.command'),
        type: 'pie',
        roseType: 'radius',
        radius: [15, 95],
        center: ['50%', '38%'],
        // commandStats 已由后端按 Redis 命令聚合，前端只负责按 ECharts 饼图协议透传。
        data: cacheData.commandStats,
        animationEasing: 'cubicInOut',
        animationDuration: 1000
      }
    ]
  });
  usedmemoryInstance = echartsRuntime.init(usedmemoryElement, 'macarons');
  usedmemoryInstance.setOption({
    tooltip: {
      // tooltip/detail 保留后端带单位字符串，避免把 MB/GB 等展示语义丢给前端猜测。
      formatter: '{b} <br/>{a} : ' + cacheData.info.used_memory_human
    },
    series: [
      {
        name: t('app.monitorCache.chart.peak'),
        type: 'gauge',
        min: 0,
        max: 1000,
        detail: {
          formatter: cacheData.info.used_memory_human
        },
        data: [
          {
            // 仪表盘指针只能接收数字；展示文本仍用后端原始单位字符串，避免数值和单位解析分叉。
            value: parseFloat(cacheData.info.used_memory_human),
            name: t('app.monitorCache.chart.memoryUsage')
          }
        ]
      }
    ]
  });
};

/** 将图表初始化推迟到 Vue DOM 更新和浏览器布局之后，避免数据刚返回时读到旧尺寸。 */
const scheduleRenderCharts = (): void => {
  cancelScheduledChartRender();
  // 请求可能在页面切走后才返回；第一道门直接阻断隐藏缓存页的后续调度。
  if (!pageActive || !hasChartData(cache.value)) {
    return;
  }
  void nextTick(() => {
    // nextTick 只保证 Vue ref 更新完成，不保证用户仍停留在本页，因此异步边界后必须重新校验。
    if (!pageActive || !hasChartData(cache.value)) {
      return;
    }
    chartRenderFrameId = window.requestAnimationFrame(() => {
      chartRenderFrameId = null;
      // RAF 等浏览器完成一次布局后再读尺寸；如果这期间发生路由切换，就不能再初始化图表。
      if (!pageActive || !hasChartData(cache.value)) {
        return;
      }
      void loadEChartsRuntime()
        .then(echartsRuntime => {
          if (!pageActive || !hasChartData(cache.value)) {
            return;
          }
          renderCharts(cache.value, echartsRuntime);
        })
        .catch(error => {
          throw new Error(`Failed to load monitor cache chart runtime: ${String(error)}`);
        });
    });
  });
};

/** 拉取 Redis 缓存概览并调度图表渲染；接口完成前保持全局 loading，避免图表显示旧数据。 */
const getList = async (): Promise<void> => {
  modal.loading(t('app.monitorCache.loading'));
  try {
    const res = await getCache();
    cache.value = res.data;
    // 数据返回后不立刻 init ECharts，先走可见性和尺寸检查，避免隐藏缓存页创建无效实例。
    scheduleRenderCharts();
  } finally {
    modal.closeLoading();
  }
};

onMounted(() => {
  pageActive = true;
  bindViewportResize();
  getList();
});

onActivated(() => {
  pageActive = true;
  bindViewportResize();
  scheduleRenderCharts();
});

onDeactivated(() => {
  pageActive = false;
  unbindViewportResize();
  disposeCharts();
});

onBeforeUnmount(() => {
  pageActive = false;
  unbindViewportResize();
  disposeCharts();
});
</script>

<style lang="scss" scoped>
.cache-grid {
  row-gap: 12px;
}

.cache-table {
  overflow: hidden;
  border: 1px solid var(--app-surface-border);
  border-radius: 10px;
}

.cache-table table {
  border-collapse: collapse;
}

.cache-chart {
  overflow: hidden;
  border-radius: 10px;
}
</style>
