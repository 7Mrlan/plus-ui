/** 30 分钟预聚合得到的当日和历史总览。 */
export interface DashboardSummary {
  /** 今日成功登录的去重用户数。 */
  todayLoginUsers: number;
  /** 今日登录成功次数。 */
  todayLoginCount: number;
  /** 今日登录失败次数。 */
  todayLoginFailCount: number;
  /** 今日 SSO 应用授权次数。 */
  todayAuthCount: number;
  /** 今日 SSO 授权码发放异常次数。 */
  todayAuthFailCount: number;
  /** 今日产生过授权的去重应用数。 */
  todayAuthApps: number;
  /** 历史登录成功次数。 */
  totalLoginCount: number;
  /** 历史登录失败次数。 */
  totalLoginFailCount: number;
  /** 历史 SSO 应用授权次数。 */
  totalAuthCount: number;
  /** 历史 SSO 授权异常次数。 */
  totalAuthFailCount: number;
  /** 历史被授权过的去重应用数。 */
  totalAuthApps: number;
}

/** 后端支持的统计周期；周按周一、月按月初对齐。 */
export type DashboardStatType = 'hour' | 'day' | 'week' | 'month';

/** 按时间范围和周期查询趋势，日期均为本地日历日期。 */
export interface DashboardTrendQuery {
  /** 开始日期，格式 yyyy-MM-dd。 */
  beginDate: string;
  /** 结束日期，格式 yyyy-MM-dd。 */
  endDate: string;
  /** 后端聚合粒度。 */
  statType: DashboardStatType;
}

/** 趋势中的单个服务端周期；去重值不可跨周期求和。 */
export interface DashboardTrendPoint {
  /** 周期起点，小时和月份的格式由 statType 决定。 */
  time: string;
  /** 周期内登录成功次数。 */
  loginCount: number;
  /** 周期内登录失败次数。 */
  loginFailCount: number;
  /** 周期内成功登录的去重用户数。 */
  loginUsers: number;
  /** 周期内新增用户数，包含批量同步和停用账号。 */
  newUsers: number;
  /** 周期内 SSO 应用授权次数。 */
  authCount: number;
  /** 周期内 SSO 应用授权异常次数。 */
  authFailCount: number;
  /** 周期内授权过的去重应用数。 */
  authApps: number;
}

/** 排行接口按日历日期查询，单次时间跨度不超过 366 天。 */
export interface DashboardRankQuery {
  /** 排行开始日期，包含当日。 */
  beginDate: string;
  /** 排行结束日期，包含当日。 */
  endDate: string;
  /** 后端将返回条数约束到 1 至 50。 */
  limit: number;
}

/** 应用授权排行中的成功授权次数和按日累计的授权用户人次。 */
export interface DashboardAppRank {
  /** 应用授权日志中记录的应用名称。 */
  appName: string;
  /** 所选日期范围内成功授权总次数。 */
  authCount: number;
  /** 按日去重后相加的用户人次，不是跨天去重用户数。 */
  authUsers: number;
}

/** 按成功登录次数排序的用户统计。 */
export interface DashboardUserRank {
  /** 用户排行接口返回的姓名，按实际 JSON 的小写 nickName 字段读取。 */
  nickName: string;
  /** 用户账号或工号。 */
  userName: string;
  /** 所选日期范围内的成功登录次数。 */
  loginCount: number;
  /** 所选日期范围内的失败登录次数。 */
  loginFailCount: number;
}
