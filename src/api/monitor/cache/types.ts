export interface CacheVO {
  commandStats: Array<{ name: string; value: string }>;

  dbSize: number;

  info: { [key: string]: string };
}

export interface CacheNameVO {
  cacheName: string;
  remark: string;
}

export interface CacheValueVO {
  cacheName: string;
  cacheKey: string;
  cacheValue: string;
}
