/**
 * 缓存监控返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface CacheVO {
  /**
   * Redis 命令统计信息。
   */
  commandStats: Array<{ name: string; value: string }>;
  /**
   * Redis 数据库 key 数量。
   */
  dbSize: number;
  /**
   * Redis 信息文本或信息对象。
   */
  info: { [key: string]: string };
}
/**
 * 缓存名称返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface CacheNameVO {
  /**
   * 缓存名称。
   */
  cacheName: string;
  /**
   * 业务备注，展示或提交时不参与核心状态判断。
   */
  remark: string;
}
/** 缓存键分页查询条件，页码从 1 开始，页容量不超过 100。 */
export interface CacheKeyPageQuery {
  /** 当前缓存分组内的页码，从 1 开始。 */
  pageIndex: number;
  /** 单次返回的键数量，服务端限制为 1~100。 */
  pageSize: number;
}

/** 缓存键分页结果，键名可直接用于查看缓存值和清理缓存。 */
export interface CacheKeyPageVO extends CacheKeyPageQuery {
  /** 当前分组匹配到的全部缓存键数量。 */
  total: number;
  /** 当前页键名，已由服务端去掉 Redis 实例前缀。 */
  rows: string[];
  /** 服务端根据实际页码计算的上一页标记。 */
  hasPrevPages: boolean;
  /** 服务端根据实际页码和总数计算的下一页标记。 */
  hasNextPages: boolean;
}

/**
 * 缓存键值返回对象。
 *
 * @remarks
 * 字段来源于后端响应，页面只展示或回填，不在类型层修改语义。
 */
export interface CacheValueVO {
  /**
   * 缓存名称。
   */
  cacheName: string;
  /**
   * Redis 缓存键名，用于定位缓存名称下的具体条目。
   */
  cacheKey: string;
  /**
   * Redis 缓存值内容，前端仅用于监控页展示。
   */
  cacheValue: string;
}
