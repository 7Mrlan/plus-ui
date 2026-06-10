import { defineStore } from 'pinia';
import { computed, reactive } from 'vue';

export interface NoticeItem {
  messageId?: string | number;
  title?: string;
  category?: string;
  type?: string;
  source?: string;
  read: boolean;
  message: string;
  content?: string;
  data?: Record<string, any> | null;
  path?: string;
  timestamp?: number;
  time: string;
}

export const useNoticeStore = defineStore('notice', () => {
  const state = reactive({
    notices: [] as NoticeItem[]
  });

  const unreadCount = computed(() => state.notices.filter(item => !item.read).length);

  /**
   * 构建稳定 key，让重复推送事件更新同一条通知。
   */
  const buildNoticeKey = (notice: NoticeItem) => {
    if (notice.messageId !== undefined && notice.messageId !== null) {
      return String(notice.messageId);
    }
    return [notice.type, notice.source, notice.timestamp, notice.message].join(':');
  };

  /**
   * 批量或单条更新后保持最新通知排在最前。
   */
  const sortNotices = () => {
    state.notices.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  };

  /**
   * 用已排序的服务端或推送列表替换全部通知。
   */
  const setNotices = (notices: NoticeItem[]) => {
    state.notices = [...notices];
    sortNotices();
  };

  /**
   * 插入新通知，或按相同 key 合并到已有通知。
   */
  const addNotice = (notice: NoticeItem) => {
    const key = buildNoticeKey(notice);
    const index = state.notices.findIndex(item => buildNoticeKey(item) === key);
    if (index > -1) {
      state.notices[index] = {
        ...state.notices[index],
        ...notice
      };
    } else {
      state.notices.unshift(notice);
    }
    sortNotices();
  };

  /**
   * 后端提供消息 id 时将单条通知标记为已读。
   */
  const markRead = (messageId?: string | number) => {
    if (messageId === undefined || messageId === null) {
      return;
    }
    const target = state.notices.find(item => String(item.messageId) === String(messageId));
    if (target) {
      target.read = true;
    }
  };

  /**
   * 使用后端消息 id 批量标记通知已读。
   */
  const markReadBatch = (messageIds: Array<string | number>) => {
    const idSet = new Set(messageIds.map(item => String(item)));
    state.notices.forEach(item => {
      if (item.messageId !== undefined && item.messageId !== null && idSet.has(String(item.messageId))) {
        item.read = true;
      }
    });
  };

  /**
   * 将所有带后端 id 的通知标记为已读。
   */
  const readAll = () => {
    markReadBatch(
      state.notices
        .map(item => item.messageId)
        .filter((item): item is string | number => item !== undefined && item !== null)
    );
  };

  /**
   * 清除当前会话中的所有内存通知。
   */
  const clearNotice = () => {
    state.notices = [];
  };
  return {
    state,
    unreadCount,
    setNotices,
    addNotice,
    markRead,
    markReadBatch,
    readAll,
    clearNotice
  };
});
