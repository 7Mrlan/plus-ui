import cache from '@/plugins/cache';

const MESSAGE_READ_KEY = 'message_read_ids';
const MAX_READ_IDS = 300;

/**
 * 构建用户维度的已读消息 id 本地缓存 key。
 */
const buildCacheKey = (userId: string | number) => `${MESSAGE_READ_KEY}:${userId}`;

/**
 * 去重并限制已读消息 id 缓存数量，避免本地缓存无限增长。
 */
const normalizeIds = (ids: Array<string | number>) => {
  const values = ids.map(item => String(item)).filter(item => !!item);
  return Array.from(new Set(values)).slice(0, MAX_READ_IDS);
};

/**
 * 读取某个用户已标记为已读的消息 id 缓存。
 */
export const getMessageReadIds = (userId: string | number) => {
  if (!userId) {
    return [] as string[];
  }
  const ids = cache.local.getJSON(buildCacheKey(userId));
  return Array.isArray(ids) ? normalizeIds(ids) : [];
};

/**
 * 判断单个消息 id 是否已存在于用户本地已读缓存。
 */
export const isMessageRead = (userId: string | number, messageId?: string | number) => {
  if (!userId || messageId === undefined || messageId === null) {
    return false;
  }
  return getMessageReadIds(userId).includes(String(messageId));
};

/**
 * 在本地缓存中将单条消息标记为已读。
 */
export const markMessageRead = (userId: string | number, messageId?: string | number) => {
  if (!userId || messageId === undefined || messageId === null) {
    return [];
  }
  return markMessageReadBatch(userId, [messageId]);
};

/**
 * 批量标记消息已读，并保持最新缓存 id 在前。
 */
export const markMessageReadBatch = (userId: string | number, messageIds: Array<string | number>) => {
  if (!userId) {
    return [] as string[];
  }
  const current = getMessageReadIds(userId);
  const next = normalizeIds([...messageIds, ...current]);
  cache.local.setJSON(buildCacheKey(userId), next);
  return next;
};
