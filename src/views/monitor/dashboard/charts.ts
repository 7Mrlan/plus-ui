import type { EChartsOption } from 'echarts';
import type { DashboardTrendPoint } from '@/api/monitor/dashboard/types';

/** 三个主趋势各自使用独立的后端周期指标。 */
export type DashboardTrendField = 'loginUsers' | 'authCount' | 'authApps';

/** 保留后端返回的完整时间作 tooltip，只缩短坐标轴上的展示。 */
function formatTimeLabel(value: string): string {
  if (value.includes(' ')) return value.slice(-5);
  if (value.length === 10) return value.slice(5).replace('-', '/');
  return value;
}

/** 构建单指标折线；授权次数和应用数都是该周期的值，不显示为历史累计。 */
export function createTrendOption(
  points: DashboardTrendPoint[],
  field: DashboardTrendField,
  label: string,
  color: string,
  areaColor: string
): EChartsOption | null {
  if (points.length === 0) return null;
  return {
    animation: false,
    grid: { left: 3, right: 10, top: 12, bottom: 6, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map(point => point.time),
      axisLine: { lineStyle: { color: '#E3EAF2' } },
      axisTick: { show: false },
      axisLabel: { color: '#8A98AB', fontSize: 10, hideOverlap: true, formatter: formatTimeLabel }
    },
    yAxis: {
      type: 'value',
      min: 0,
      splitNumber: 2,
      minInterval: 1,
      axisLabel: { color: '#8A98AB', fontSize: 10 },
      splitLine: { lineStyle: { color: '#EDF0F5' } }
    },
    series: [{
      type: 'line',
      name: label,
      data: points.map(point => point[field]),
      showSymbol: points.length === 1,
      symbolSize: 6,
      smooth: 0.15,
      lineStyle: { color, width: 2 },
      itemStyle: { color },
      areaStyle: { color: areaColor }
    }]
  };
}

/** 登录成功和失败是各周期的次数，可以按时间逐柱对照。 */
export function createSecurityOption(
  points: DashboardTrendPoint[],
  successLabel: string,
  failureLabel: string
): EChartsOption | null {
  if (points.length === 0) return null;
  return {
    animation: false,
    grid: { left: 3, right: 4, top: 8, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: points.map(point => point.time),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#E3EAF2' } },
      axisLabel: { color: '#8A98AB', fontSize: 10, hideOverlap: true, formatter: formatTimeLabel }
    },
    yAxis: { type: 'value', min: 0, splitNumber: 2, minInterval: 1, axisLabel: { show: false }, splitLine: { lineStyle: { color: '#EDF0F5' } } },
    series: [
      { type: 'bar', name: successLabel, stack: 'login', data: points.map(point => point.loginCount), barMaxWidth: 12, itemStyle: { color: '#BDCEF7', borderRadius: [2, 2, 0, 0] } },
      { type: 'bar', name: failureLabel, stack: 'login', data: points.map(point => point.loginFailCount), barMaxWidth: 12, itemStyle: { color: '#E27978', borderRadius: [2, 2, 0, 0] } }
    ]
  };
}

/** 今日小时数据由独立的 hour 请求提供；单时间点时用细线提示，避免阴影铺满图表。 */
export function createHourlyOption(points: DashboardTrendPoint[], label: string): EChartsOption | null {
  if (points.length === 0) return null;
  const peak = Math.max(...points.map(point => point.loginCount));
  return {
    animation: false,
    grid: { left: 3, right: 4, top: 8, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: '#C3D4D2', type: 'dashed' } } },
    xAxis: {
      type: 'category',
      data: points.map(point => point.time),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#E3EAF2' } },
      axisLabel: { color: '#8A98AB', fontSize: 10, hideOverlap: true, formatter: formatTimeLabel }
    },
    yAxis: { type: 'value', min: 0, splitNumber: 2, minInterval: 1, axisLabel: { show: false }, splitLine: { show: false } },
    series: [{
      type: 'bar',
      name: label,
      barMaxWidth: 14,
      data: points.map(point => ({
        value: point.loginCount,
        itemStyle: { color: peak > 0 && point.loginCount === peak ? '#138C85' : '#D9ECE9', borderRadius: [3, 3, 0, 0] }
      }))
    }]
  };
}

/** 新增用户是每日计数，可直接画柱并相加；后端批量同步的尖峰必须保留。 */
export function createNewUsersOption(points: DashboardTrendPoint[], label: string): EChartsOption | null {
  if (points.length === 0) return null;
  return {
    animation: false,
    grid: { left: 0, right: 0, top: 2, bottom: 0 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'category', data: points.map(point => point.time), show: false },
    yAxis: { type: 'value', min: 0, show: false },
    series: [{ type: 'bar', name: label, data: points.map(point => point.newUsers), barMaxWidth: 6, itemStyle: { color: '#85C8C0', borderRadius: [2, 2, 0, 0] } }]
  };
}
