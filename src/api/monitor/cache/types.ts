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
