import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, reactive, ref } from 'vue';
import { getDashboardAppRank, getDashboardSummary, getDashboardTrend, getDashboardUserRank } from '@/api/monitor/dashboard';
import type { DashboardAppRank, DashboardSummary, DashboardTrendPoint, DashboardUserRank } from '@/api/monitor/dashboard/types';
import { list as listOnline } from '@/api/monitor/online';
import { getServer } from '@/api/monitor/server';
import type { ServerVO } from '@/api/monitor/server/types';
import { useAppI18n } from '@/utils/i18n';

/** 各接口独立记录状态，避免服务器监控或单个排行失败影响其他区域。 */
interface DashboardLoading {
  /** 当日和历史汇总。 */
  summary: boolean;
  /** 所选日期的每日趋势。 */
  trend: boolean;
  /** 今日小时趋势。 */
  hourly: boolean;
  /** 应用授权排行。 */
  appRank: boolean;
  /** 用户登录排行。 */
  userRank: boolean;
  /** 服务器资源采样。 */
  server: boolean;
  /** 当前在线人数。 */
  online: boolean;
}

/** 每个区域保留自己的接口错误，不能把失败响应当作零数据。 */
interface DashboardErrors {
  /** 汇总接口失败原因。 */
  summary: string;
  /** 每日趋势或日期范围失败原因。 */
  trend: string;
  /** 今日小时趋势失败原因。 */
  hourly: string;
  /** 应用排行失败原因。 */
  appRank: string;
  /** 用户排行失败原因。 */
  userRank: string;
  /** 服务器资源接口失败原因。 */
  server: string;
  /** 在线人数接口失败原因。 */
  online: string;
}

/** 按浏览器本地日历生成日期，避免 toISOString 的 UTC 偏移。 */
function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 生成包含今天在内的最近 N 天日期范围，不修改输入日期。 */
function createRecentRange(today: Date, days: number): [string, string] {
  const first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1);
  return [formatLocalDate(first), formatLocalDate(today)];
}

/** 保留后端或网络错误的原始原因，供对应面板解释失败。 */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 聚合可相加的次数类字段；去重用户数和去重应用数不能使用此函数。 */
function sumCounts(points: DashboardTrendPoint[], field: 'loginCount' | 'loginFailCount' | 'newUsers'): number | null {
  if (points.length === 0) return null;
  return points.reduce((total, point) => total + point[field], 0);
}

/** 按接口契约加载看板；日期切换时旧请求不能覆盖新范围。 */
export function useDashboard() {
  const { t } = useAppI18n();
  const summary = ref<DashboardSummary | null>(null);
  const trend = ref<DashboardTrendPoint[]>([]);
  const hourly = ref<DashboardTrendPoint[]>([]);
  const appRank = ref<DashboardAppRank[]>([]);
  const userRank = ref<DashboardUserRank[]>([]);
  const server = ref<ServerVO | null>(null);
  const onlineCount = ref<number | null>(null);
  const dateRange = ref<[string, string] | null>(createRecentRange(new Date(), 30));
  const preset = ref<7 | 30 | null>(30);
  const loading = reactive<DashboardLoading>({ summary: false, trend: false, hourly: false, appRank: false, userRank: false, server: false, online: false });
  const errors = reactive<DashboardErrors>({ summary: '', trend: '', hourly: '', appRank: '', userRank: '', server: '', online: '' });
  let active = false;
  let rangeVersion = 0;
  let refreshVersion = 0;

  /** 排行接口最多查询 366 天；清空或超长范围会阻止三个范围请求。 */
  const rangeError = computed((): string => {
    const range = dateRange.value;
    if (!range || range.length !== 2 || !range[0] || !range[1] || range[0] > range[1]) return t('monitorDashboard.rangeInvalid');
    const start = Date.parse(`${range[0]}T00:00:00Z`);
    const end = Date.parse(`${range[1]}T00:00:00Z`);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return t('monitorDashboard.rangeInvalid');
    if (end - start > 366 * 24 * 60 * 60 * 1000) return t('monitorDashboard.rangeTooLong');
    return '';
  });

  /** 所选日期内的成功登录次数，可对每日次数求和。 */
  const selectedLoginCount = computed(() => sumCounts(trend.value, 'loginCount'));
  /** 所选日期内的失败登录次数，用于计算失败率。 */
  const selectedLoginFailures = computed(() => sumCounts(trend.value, 'loginFailCount'));
  /** 新增用户按日期归属，连续天数可相加。 */
  const selectedNewUsers = computed(() => sumCounts(trend.value, 'newUsers'));
  /** 失败率分母为成功和失败总次数；没有登录记录时不显示 0%。 */
  const failureRate = computed((): number | null => {
    const success = selectedLoginCount.value;
    const failure = selectedLoginFailures.value;
    if (success === null || failure === null || success + failure === 0) return null;
    return failure / (success + failure) * 100;
  });
  /** 小时峰值来自当日完整序列；全零时不虚构高峰时段。 */
  const peakHour = computed((): DashboardTrendPoint | null => {
    if (hourly.value.length === 0) return null;
    const peak = hourly.value.reduce((highest, point) => point.loginCount > highest.loginCount ? point : highest);
    return peak.loginCount > 0 ? peak : null;
  });

  /** 在页面仍处于激活状态且请求版本未变化时，才允许落入对应区域。 */
  function isCurrent(version: number, current: number): boolean {
    return active && version === current;
  }

  /** 读取总览卡片，较早的刷新不能覆盖最新一次结果。 */
  async function loadSummary(version: number): Promise<void> {
    loading.summary = true;
    errors.summary = '';
    try {
      const response = await getDashboardSummary();
      if (isCurrent(version, refreshVersion)) summary.value = response.data;
    } catch (error) {
      if (isCurrent(version, refreshVersion)) {
        summary.value = null;
        errors.summary = errorMessage(error);
      }
    } finally {
      if (isCurrent(version, refreshVersion)) loading.summary = false;
    }
  }

  /** 读取今日小时数据；该请求独立于用户选择的历史范围。 */
  async function loadHourly(version: number): Promise<void> {
    loading.hourly = true;
    errors.hourly = '';
    const today = formatLocalDate(new Date());
    try {
      const response = await getDashboardTrend({ beginDate: today, endDate: today, statType: 'hour' });
      if (isCurrent(version, refreshVersion)) hourly.value = response.data;
    } catch (error) {
      if (isCurrent(version, refreshVersion)) {
        hourly.value = [];
        errors.hourly = errorMessage(error);
      }
    } finally {
      if (isCurrent(version, refreshVersion)) loading.hourly = false;
    }
  }

  /** 复用系统监控的已有接口；无采样和无权限都保留为独立面板状态。 */
  async function loadServer(version: number): Promise<void> {
    loading.server = true;
    errors.server = '';
    try {
      const response = await getServer();
      if (isCurrent(version, refreshVersion)) server.value = response.data;
    } catch (error) {
      if (isCurrent(version, refreshVersion)) {
        server.value = null;
        errors.server = errorMessage(error);
      }
    } finally {
      if (isCurrent(version, refreshVersion)) loading.server = false;
    }
  }

  /** 在线列表只读取分页总数，不在看板上展示或聚合登录 IP。 */
  async function loadOnline(version: number): Promise<void> {
    loading.online = true;
    errors.online = '';
    try {
      const response = await listOnline({ pageNum: 1, pageSize: 1, ipaddr: '', userName: '' });
      if (isCurrent(version, refreshVersion)) onlineCount.value = response.data.total;
    } catch (error) {
      if (isCurrent(version, refreshVersion)) {
        onlineCount.value = null;
        errors.online = errorMessage(error);
      }
    } finally {
      if (isCurrent(version, refreshVersion)) loading.online = false;
    }
  }

  /** 每日趋势、应用排行和用户排行分别处理错误，使用同一个日期版本防止竞态。 */
  async function loadRangeData(): Promise<void> {
    const version = ++rangeVersion;
    const range = dateRange.value;
    if (rangeError.value || !range) {
      trend.value = [];
      appRank.value = [];
      userRank.value = [];
      errors.trend = rangeError.value;
      errors.appRank = rangeError.value;
      errors.userRank = rangeError.value;
      loading.trend = false;
      loading.appRank = false;
      loading.userRank = false;
      return;
    }
    const [beginDate, endDate] = range;
    loading.trend = true;
    loading.appRank = true;
    loading.userRank = true;
    errors.trend = '';
    errors.appRank = '';
    errors.userRank = '';
    const trendRequest = getDashboardTrend({ beginDate, endDate, statType: 'day' }).then(response => {
      if (isCurrent(version, rangeVersion)) trend.value = response.data;
    }).catch(error => {
      if (isCurrent(version, rangeVersion)) { trend.value = []; errors.trend = errorMessage(error); }
    }).finally(() => { if (isCurrent(version, rangeVersion)) loading.trend = false; });
    const appRequest = getDashboardAppRank({ beginDate, endDate, limit: 5 }).then(response => {
      if (isCurrent(version, rangeVersion)) appRank.value = response.data;
    }).catch(error => {
      if (isCurrent(version, rangeVersion)) { appRank.value = []; errors.appRank = errorMessage(error); }
    }).finally(() => { if (isCurrent(version, rangeVersion)) loading.appRank = false; });
    const userRequest = getDashboardUserRank({ beginDate, endDate, limit: 3 }).then(response => {
      if (isCurrent(version, rangeVersion)) userRank.value = response.data;
    }).catch(error => {
      if (isCurrent(version, rangeVersion)) { userRank.value = []; errors.userRank = errorMessage(error); }
    }).finally(() => { if (isCurrent(version, rangeVersion)) loading.userRank = false; });
    await Promise.all([trendRequest, appRequest, userRequest]);
  }

  /** 快捷范围以今天为结束日，并与排行接口共享同一组日期。 */
  function chooseRecent(days: 7 | 30): void {
    preset.value = days;
    dateRange.value = createRecentRange(new Date(), days);
    void loadRangeData();
  }

  /** 手动日期变更后立即刷新依赖日期的三个区域。 */
  function handleRangeChange(): void {
    preset.value = null;
    void loadRangeData();
  }

  /** 手动刷新全部独立接口；后端数据本身按 30 分钟周期更新。 */
  async function refresh(): Promise<void> {
    const version = ++refreshVersion;
    await Promise.all([loadSummary(version), loadHourly(version), loadServer(version), loadOnline(version), loadRangeData()]);
  }

  /** 路由首次挂载和 KeepAlive 再激活都刷新统计，但不会重复请求。 */
  function activate(): void {
    if (active) return;
    active = true;
    void refresh();
  }

  /** 离开页面后失效所有在途请求，防止旧页面响应污染下一次进入。 */
  function deactivate(): void {
    if (!active) return;
    active = false;
    refreshVersion += 1;
    rangeVersion += 1;
  }

  onMounted(activate);
  onActivated(activate);
  onDeactivated(deactivate);
  onBeforeUnmount(deactivate);

  return { t, summary, trend, hourly, appRank, userRank, server, onlineCount, dateRange, preset, loading, errors, rangeError, selectedLoginCount, selectedLoginFailures, selectedNewUsers, failureRate, peakHour, chooseRecent, handleRangeChange, refresh };
}
