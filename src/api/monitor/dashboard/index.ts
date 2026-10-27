import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { DashboardAppRank, DashboardRankQuery, DashboardSummary, DashboardTrendPoint, DashboardTrendQuery, DashboardUserRank } from './types';

/** 获取预聚合的当日与历史汇总，不从前端日志列表推算总量。 */
export function getDashboardSummary(): AxiosPromise<DashboardSummary> {
  return request({ url: '/monitor/dashboard/summary', method: 'get' });
}

/** 获取服务端已按周期补零的登录、授权和新增用户趋势。 */
export function getDashboardTrend(query: DashboardTrendQuery): AxiosPromise<DashboardTrendPoint[]> {
  return request({ url: '/monitor/dashboard/trend', method: 'get', params: query });
}

/** 获取指定日期内按授权次数降序排列的应用。 */
export function getDashboardAppRank(query: DashboardRankQuery): AxiosPromise<DashboardAppRank[]> {
  return request({ url: '/monitor/dashboard/app-rank', method: 'get', params: query });
}

/** 获取指定日期内按成功登录次数降序排列的用户。 */
export function getDashboardUserRank(query: DashboardRankQuery): AxiosPromise<DashboardUserRank[]> {
  return request({ url: '/monitor/dashboard/user-rank', method: 'get', params: query });
}
