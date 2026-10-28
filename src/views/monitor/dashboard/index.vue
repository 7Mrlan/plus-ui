<template>
  <main class="dashboard-page" :aria-label="t('monitorDashboard.title')">
    <section class="dashboard-panel dashboard-toolbar" :aria-label="t('monitorDashboard.dateFilter')">
      <span class="date-filter-label">{{ t('monitorDashboard.dateFilter') }}</span>
        <div class="range-controls">
          <div class="range-presets" role="group" :aria-label="t('monitorDashboard.trendTitle')">
            <button type="button" :class="{ selected: preset === 7 }" :aria-pressed="preset === 7" @click="chooseRecent(7)">{{ t('monitorDashboard.recent7') }}</button>
            <button type="button" :class="{ selected: preset === 30 }" :aria-pressed="preset === 30" @click="chooseRecent(30)">{{ t('monitorDashboard.recent30') }}</button>
          </div>
          <el-date-picker
            v-model="dateRange"
            class="range-picker"
            type="daterange"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :range-separator="t('monitorDashboard.rangeSeparator')"
            :start-placeholder="t('monitorDashboard.startDate')"
            :end-placeholder="t('monitorDashboard.endDate')"
            @change="handleRangeChange"
          />
        </div>
      <p v-if="rangeError" class="range-error" role="alert">{{ rangeError }}</p>
    </section>
    <section class="dashboard-panel overview-panel">
      <header class="overview-header">
        <div class="overview-copy">
          <h1>{{ t('monitorDashboard.title') }}</h1>
          <p>{{ t('monitorDashboard.subtitle') }}</p>
        </div>
        <div class="overview-status">
          <div class="online-status" :title="errors.online || undefined">
            <span class="online-dot" />
            <span>{{ t('monitorDashboard.online') }}</span>
            <strong>{{ formatNumber(onlineCount) }}</strong>
            <span>{{ t('monitorDashboard.person') }}</span>
          </div>
          <span class="update-note">{{ t('monitorDashboard.refreshNote') }}</span>
        </div>
        <button class="refresh-action" type="button" :aria-label="t('monitorDashboard.refresh')" @click="refresh">
          <el-icon><Refresh /></el-icon>
          <span>{{ t('monitorDashboard.refresh') }}</span>
        </button>
      </header>

      <div v-if="errors.summary" class="summary-error" role="alert">{{ t('monitorDashboard.loadFailed') }}：{{ errors.summary }}</div>
      <div class="metrics-grid" :aria-busy="loading.summary">
        <article v-for="metric in metricCards" :key="metric.todayKey" class="metric-card" :class="`metric-${metric.tone}`">
          <div class="metric-body">
            <svg-icon :icon-class="metric.icon" class="metric-icon" aria-hidden="true" />
            <div class="metric-content">
              <p class="metric-label">
                <span class="metric-label-text">{{ metric.label }}</span>
                <span class="metric-badge">{{ t('monitorDashboard.todayBadge') }}</span>
              </p>
              <div class="metric-value-line">
                <strong class="metric-value">{{ formatNumber(summary?.[metric.todayKey]) }}</strong>
                <span class="metric-unit">{{ metric.unit }}</span>
              </div>
              <p class="metric-caption">{{ metric.caption }}</p>
            </div>
            <svg v-if="metric.points" class="metric-spark" viewBox="0 0 82 24" preserveAspectRatio="none" aria-hidden="true">
              <polygon :points="`0,24 ${metric.points} 82,24`" :fill="metric.color" fill-opacity="0.06" />
              <polyline :points="metric.points" fill="none" :stroke="metric.color" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
            </svg>
          </div>
          <div class="metric-total">
            <span class="metric-total-label">{{ metric.totalLabel }}</span>
            <strong class="metric-total-value">{{ formatNumber(summary?.[metric.totalKey]) }}</strong>
            <span class="metric-total-unit">{{ metric.totalUnit }}</span>
          </div>
        </article>
      </div>
    </section>

    <section class="dashboard-panel trend-panel">
      <header class="section-header trend-header">
        <div class="section-heading">
          <h2>{{ t('monitorDashboard.trendTitle') }}</h2>
          <p>{{ t('monitorDashboard.trendDescription') }}</p>
        </div>

      </header>

      <div class="trend-grid">
        <article class="trend-column">
          <h3>{{ t('monitorDashboard.loginUsersTrend') }}</h3>
          <div class="trend-plot">
            <DashboardChart :option="loginTrendOption" :loading="loading.trend" :error="errors.trend" :label="t('monitorDashboard.loginUsersTrend')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
        </article>
        <article class="trend-column">
          <h3>{{ t('monitorDashboard.authCountTrend') }}</h3>
          <div class="trend-plot">
            <DashboardChart :option="authTrendOption" :loading="loading.trend" :error="errors.trend" :label="t('monitorDashboard.authCountTrend')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
        </article>
        <article class="trend-column">
          <h3>{{ t('monitorDashboard.authAppsTrend') }}</h3>
          <div class="trend-plot">
            <DashboardChart :option="appTrendOption" :loading="loading.trend" :error="errors.trend" :label="t('monitorDashboard.authAppsTrend')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
        </article>
      </div>
      <p class="panel-note">{{ t('monitorDashboard.trendNote') }}</p>
    </section>

    <section class="dashboard-panel security-panel">
      <header class="section-header security-header">
        <h2>{{ t('monitorDashboard.securityTitle') }}</h2>
        <p>{{ t('monitorDashboard.securityDescription') }}</p>
      </header>
      <div class="security-grid">
        <article class="security-column">
          <div class="chart-card-heading">
            <div class="icon-heading">
              <svg-icon icon-class="login-security" class="section-icon" aria-hidden="true" />
              <h3>{{ t('monitorDashboard.loginSecurity') }}</h3>
            </div>
            <span class="failure-badge">{{ t('monitorDashboard.failureRate') }} {{ formatFailureRate(failureRate) }}</span>
          </div>
          <div class="chart-summary login-summary">
            <div class="login-counts">
              <div>
                <strong>{{ formatNumber(selectedLoginCount) }}</strong>
                <p>{{ t('monitorDashboard.successLogins') }}</p>
              </div>
              <div class="failure-count">
                <strong>{{ formatNumber(selectedLoginFailures) }}</strong>
                <p>{{ t('monitorDashboard.failedLogins') }}</p>
              </div>
            </div>
            <div class="security-legend">
              <span><i class="legend-success" />{{ t('monitorDashboard.success') }}</span>
              <span><i class="legend-failure" />{{ t('monitorDashboard.failure') }}</span>
            </div>
          </div>
          <div class="security-plot">
            <DashboardChart :option="securityOption" :loading="loading.trend" :error="errors.trend" :label="t('monitorDashboard.loginSecurity')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
          <p class="security-footer warning-text">{{ t('monitorDashboard.todayAuthFailure', { count: formatNumber(summary?.todayAuthFailCount) }) }}</p>
        </article>

        <article class="security-column hourly-column">
          <div class="chart-card-heading">
            <div class="icon-heading">
              <svg-icon icon-class="hourly-login" class="section-icon" aria-hidden="true" />
              <h3>{{ t('monitorDashboard.hourlyTitle') }}</h3>
            </div>
            <span class="small-caption">{{ t('monitorDashboard.hourlyDescription') }}</span>
          </div>
          <div class="chart-summary">
            <div>
              <strong>{{ peakHour ? formatPeakHour(peakHour.time) : '—' }}</strong>
              <p>{{ peakHour ? t('monitorDashboard.peakDescription') : t('monitorDashboard.noPeak') }}</p>
            </div>
          </div>
          <div class="security-plot">
            <DashboardChart :option="hourlyOption" :loading="loading.hourly" :error="errors.hourly" :label="t('monitorDashboard.hourlyTitle')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
          <p class="security-footer peak-text">{{ peakHour ? t('monitorDashboard.peakCount', { count: formatNumber(peakHour.loginCount) }) : '—' }}</p>
        </article>
      </div>
    </section>

    <section class="operations-grid">
      <article class="dashboard-panel operation-panel">
        <div class="icon-heading">
          <svg-icon icon-class="app-authorizations" class="section-icon" aria-hidden="true" />
          <h2>{{ t('monitorDashboard.appRank') }}</h2>
        </div>
        <p class="operation-caption">{{ t('monitorDashboard.appRankDescription') }}</p>
        <div v-if="loading.appRank" class="rank-state" role="status">{{ t('monitorDashboard.loading') }}</div>
        <div v-else-if="errors.appRank" class="rank-state error-text" role="alert">{{ errors.appRank }}</div>
        <div v-else-if="appRank.length === 0" class="rank-state">{{ t('monitorDashboard.emptyRank') }}</div>
        <ol v-else class="app-rank-list" tabindex="0" :aria-label="t('monitorDashboard.appRank')">
          <li v-for="app in appRank" :key="app.appName" class="app-rank-row">
            <div class="rank-label-line"><span :title="app.appName">{{ app.appName }}</span><span>{{ formatNumber(app.authCount) }}</span></div>
            <div class="rank-track"><span :style="{ width: rankWidth(app.authCount, maxAppCount) }" /></div>
          </li>
        </ol>
      </article>

      <article class="dashboard-panel operation-panel user-panel">
        <div class="icon-heading">
          <svg-icon icon-class="active-users" class="section-icon" aria-hidden="true" />
          <h2>{{ t('monitorDashboard.userRank') }}</h2>
        </div>
        <p class="operation-caption">{{ t('monitorDashboard.userRankDescription') }}</p>
        <div v-if="loading.userRank" class="user-rank-state" role="status">{{ t('monitorDashboard.loading') }}</div>
        <div v-else-if="errors.userRank" class="user-rank-state error-text" role="alert">{{ errors.userRank }}</div>
        <div v-else-if="userRank.length === 0" class="user-rank-state">{{ t('monitorDashboard.emptyRank') }}</div>
        <ol v-else class="user-rank-list" tabindex="0" :aria-label="t('monitorDashboard.userRank')">
          <li v-for="(user, index) in userRank" :key="user.userName" class="user-rank-row">
            <span class="user-avatar" :class="index < 3 ? `avatar-${index}` : 'avatar-rest'">{{ index + 1 }}</span>
            <span class="user-name" :title="user.nickName">{{ user.nickName }}</span>
            <span class="user-track"><i :style="{ width: rankWidth(user.loginCount, maxUserCount) }" /></span>
            <strong>{{ formatNumber(user.loginCount) }}</strong>
          </li>
        </ol>
        <div class="growth-block">
          <div class="growth-copy">
            <span>{{ t('monitorDashboard.newUsers') }}</span>
            <div><strong>{{ selectedNewUsers === null ? '—' : `+${formatNumber(selectedNewUsers)}` }}</strong><small>{{ t('monitorDashboard.newUsersCaption') }}</small></div>
          </div>
          <div class="growth-plot">
            <DashboardChart :option="growthOption" :loading="loading.trend" :error="errors.trend" :label="t('monitorDashboard.newUsers')" :loading-text="t('monitorDashboard.loading')" :empty-text="t('monitorDashboard.emptyTrend')" />
          </div>
        </div>
      </article>

      <article class="dashboard-panel operation-panel resource-panel">
        <div class="resource-heading">
          <div class="icon-heading">
            <svg-icon icon-class="service-resources" class="section-icon" aria-hidden="true" />
            <h2>{{ t('monitorDashboard.resources') }}</h2>
          </div>
          <span v-if="server" class="resource-badge">{{ t('monitorDashboard.resourceAvailable') }}</span>
        </div>
        <p class="operation-caption">{{ t('monitorDashboard.resourcesDescription') }}</p>
        <el-select v-model="selectedIp" class="resource-ip-select" :aria-label="t('monitorDashboard.serverIp')" :loading="serverLoading" :disabled="serverLoading || servers.length === 0" :placeholder="t('monitorDashboard.noResources')">
          <el-option v-for="item in servers" :key="item.sys?.computerIp" :label="item.sys?.computerIp" :value="item.sys?.computerIp ?? ''" />
        </el-select>
        <div v-if="serverLoading" class="rank-state" role="status">{{ t('monitorDashboard.loading') }}</div>
        <div v-else-if="serverError" class="rank-state error-text" role="alert">{{ serverError }}</div>
        <div v-else-if="!server" class="rank-state">{{ t('monitorDashboard.noResources') }}</div>
        <div v-else class="resource-metrics" tabindex="0" :aria-label="t('monitorDashboard.resources')">
          <div class="resource-item">
            <div class="resource-label"><span>{{ t('monitorDashboard.cpu') }}</span><strong>{{ formatPercent(cpuUsage) }}</strong></div>
            <div class="resource-track"><span class="resource-cpu" :style="{ width: percentWidth(cpuUsage) }" /></div>
          </div>
          <div class="resource-item">
            <div class="resource-label"><span>{{ t('monitorDashboard.memory') }}</span><strong>{{ formatPercent(memoryUsage) }}</strong></div>
            <div class="resource-track"><span class="resource-memory" :style="{ width: percentWidth(memoryUsage) }" /></div>
          </div>
          <div v-for="disk in resourceDisks" :key="disk.dirName" class="resource-item">
            <div class="resource-label"><span :title="disk.dirName">{{ t('monitorDashboard.disk') }} · {{ disk.dirName }}</span><strong>{{ formatPercent(parsePercent(disk.usage)) }}</strong></div>
            <div class="resource-track"><span class="resource-disk" :style="{ width: percentWidth(parsePercent(disk.usage)) }" /></div>
          </div>
          <p v-if="resourceDisks.length === 0" class="resource-note">{{ t('monitorDashboard.noDisks') }}</p>
          <p class="resource-note">{{ t('monitorDashboard.resourceNote') }}</p>
        </div>
      </article>
    </section>

    <aside class="dashboard-panel notice-panel" :class="{ 'notice-active': summary && summary.todayAuthFailCount > 0 }">
      <svg-icon icon-class="dashboard-warning" class="notice-icon" aria-hidden="true" />
      <div>
        <strong>{{ summary ? (summary.todayAuthFailCount > 0 ? t('monitorDashboard.authWarning', { count: formatNumber(summary.todayAuthFailCount) }) : t('monitorDashboard.authNormal')) : '—' }}</strong>
        <p>{{ summary ? t('monitorDashboard.loginFailureNote', { count: formatNumber(summary.todayLoginFailCount) }) : t('monitorDashboard.loadFailed') }}</p>
      </div>
    </aside>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import type { DashboardTrendPoint } from '@/api/monitor/dashboard/types';
import type { ServerMetricValue } from '@/api/monitor/server/types';
import DashboardChart from './components/DashboardChart.vue';
import { createHourlyOption, createNewUsersOption, createSecurityOption, createTrendOption, type DashboardTrendField } from './charts';
import { useDashboard } from './useDashboard';
import { getResourceDisks } from './resources';

/** 顶部卡片同时展示今日值与累计值，两个数值必须各自标明口径。 */
interface MetricCard {
  /** 汇总接口中的今日数值字段，作为卡片主数值。 */
  todayKey: 'todayLoginUsers' | 'todayAuthCount' | 'todayAuthApps';
  /** 汇总接口中的累计数值字段，作为卡片底部的次要数值。 */
  totalKey: 'totalLoginCount' | 'totalAuthCount' | 'totalAuthApps';
  /** 当前语言下的业务名称。 */
  label: string;
  /** 主数值下方的统计口径。 */
  caption: string;
  /** 今日数值单位。 */
  unit: string;
  /** 累计数值前的说明文字，需与今日值区分量纲。 */
  totalLabel: string;
  /** 累计数值单位。 */
  totalUnit: string;
  /** 项目 SVG 精灵中的图标名称。 */
  icon: string;
  /** 控制背景和数值颜色的样式名。 */
  tone: 'blue' | 'violet' | 'teal';
  /** 根据真实每日数据绘制迷你曲线的颜色。 */
  color: string;
  /** 所选日期的真实趋势点；数据不足时不绘制。 */
  points: string;
}

const { t, summary, trend, hourly, appRank, userRank, servers, selectedIp, server, serverLoading, serverError, onlineCount, dateRange, preset, loading, errors, rangeError, selectedLoginCount, selectedLoginFailures, selectedNewUsers, failureRate, peakHour, chooseRecent, handleRangeChange, refresh } = useDashboard();

/** 三张卡片以今日数值为主、累计数值为辅；迷你线仍表示所选日期的每日变化。 */
const metricCards = computed<MetricCard[]>(() => [
  { todayKey: 'todayLoginUsers', totalKey: 'totalLoginCount', label: t('monitorDashboard.loginUsers'), caption: t('monitorDashboard.todayLoginCaption'), unit: t('monitorDashboard.person'), totalLabel: t('monitorDashboard.totalLoginLabel'), totalUnit: t('monitorDashboard.times'), icon: 'daily-login-users', tone: 'blue', color: '#3768E8', points: sparklinePoints(trend.value, 'loginUsers') },
  { todayKey: 'todayAuthCount', totalKey: 'totalAuthCount', label: t('monitorDashboard.authCount'), caption: t('monitorDashboard.todayAuthCaption'), unit: t('monitorDashboard.times'), totalLabel: t('monitorDashboard.totalAuthLabel'), totalUnit: t('monitorDashboard.times'), icon: 'authorization-count', tone: 'violet', color: '#7B63C9', points: sparklinePoints(trend.value, 'authCount') },
  { todayKey: 'todayAuthApps', totalKey: 'totalAuthApps', label: t('monitorDashboard.authApps'), caption: t('monitorDashboard.todayAuthAppsCaption'), unit: t('monitorDashboard.application'), totalLabel: t('monitorDashboard.totalAuthAppsLabel'), totalUnit: t('monitorDashboard.application'), icon: 'authorized-apps', tone: 'teal', color: '#138C85', points: sparklinePoints(trend.value, 'authApps') }
]);

/** 三幅趋势图使用各自的纵轴，避免累计卡片数值压缩每日数据。 */
const loginTrendOption = computed(() => createTrendOption(trend.value, 'loginUsers', t('monitorDashboard.loginUsersTrend'), '#3768E8', '#EFF4FF'));
/** 授权曲线展示各日成功授权次数，而非未经后端确认的历史累计序列。 */
const authTrendOption = computed(() => createTrendOption(trend.value, 'authCount', t('monitorDashboard.authCountTrend'), '#7B63C9', '#F5F1FD'));
/** 应用数按日去重，跨日期不能相加。 */
const appTrendOption = computed(() => createTrendOption(trend.value, 'authApps', t('monitorDashboard.authAppsTrend'), '#138C85', '#ECF8F5'));
/** 登录安全柱按所选日期同时显示成功次数和失败次数。 */
const securityOption = computed(() => createSecurityOption(trend.value, t('monitorDashboard.success'), t('monitorDashboard.failure')));
/** 小时柱使用今日独立查询，不受历史日期选择影响。 */
const hourlyOption = computed(() => createHourlyOption(hourly.value, t('monitorDashboard.hourlyDescription')));
/** 新增用户趋势保留后端统计中的批量同步尖峰。 */
const growthOption = computed(() => createNewUsersOption(trend.value, t('monitorDashboard.newUsers')));

/** 排行条宽度仅与当前接口返回的最大值比较，不改变真实计数。 */
const maxAppCount = computed(() => Math.max(0, ...appRank.value.map(item => item.authCount)));
/** 用户排行条以当前返回的最大登录次数归一化。 */
const maxUserCount = computed(() => Math.max(0, ...userRank.value.map(item => item.loginCount)));

/** 服务器监控页用 cpu.total 表示整体 CPU 使用率，cpu.used 只表示用户使用率。 */
const cpuUsage = computed(() => parsePercent(server.value?.cpu?.total));
/** 内存使用率直接读取服务器监控的 mem.usage 字段。 */
const memoryUsage = computed(() => parsePercent(server.value?.mem?.usage));
/** 当前设备仅展示去重后的非容器挂载，IP 切换时同步更新。 */
const resourceDisks = computed(() => getResourceDisks(server.value?.sysFiles ?? []));

/** 数值缺失时显示占位，0 仍显示为真实零值。 */
function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : new Intl.NumberFormat().format(value);
}

/** 对现有服务器采样的数字或百分数字符串做校验，不把缺失值解释为 0。 */
function parsePercent(value: ServerMetricValue | null | undefined): number | null {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const parsed = Number(String(value).trim().replace(/%$/, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

/** 资源采样保留后端数值精度；缺失时不显示虚构数值。 */
function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

/** 失败率保留两位小数，与资源采样百分比的展示精度区分。 */
function formatFailureRate(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(2)}%`;
}

/** 进度条只限制视觉宽度，文本仍显示接口原始百分比。 */
function percentWidth(value: number | null): string {
  return `${value === null ? 0 : Math.max(0, Math.min(100, value))}%`;
}

/** 排名条按最大值归一化；全零时不产生无效宽度。 */
function rankWidth(value: number, max: number): string {
  return `${max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0}%`;
}

/** 卡片内的短线使用真实每日点，平值数据落在中线，不填充示例曲线。 */
function sparklinePoints(points: DashboardTrendPoint[], field: DashboardTrendField): string {
  if (points.length < 2) return '';
  const values = points.map(point => point[field]);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  // 每张卡片独立归一化纵轴，平值时使用中线避免除以零。
  return values.map((value, index) => {
    const x = index / (values.length - 1) * 82;
    const y = maximum === minimum ? 12 : 22 - (value - minimum) / (maximum - minimum) * 20;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

/** 小时接口返回整点字符串，末小时以 24:00 作为区间终点。 */
function formatPeakHour(time: string): string {
  const hour = Number(time.slice(11, 13));
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return '—';
  return `${String(hour).padStart(2, '0')}:00 – ${String(hour + 1).padStart(2, '0')}:00`;
}
</script>

<style scoped lang="scss" src="./dashboard.scss"></style>
