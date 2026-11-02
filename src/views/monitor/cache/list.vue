<template>
  <div class="p-2 app-container monitor-cache-list-page">
    <el-row :gutter="12" class="cache-list-grid">
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCacheList.cacheNameTitle') }}</h3>
              </div>
              <div class="toolbar-actions">
                <el-button
                  link
                  type="primary"
                  icon="RefreshRight"
                  :title="t('app.monitorCacheList.action.refreshCacheNames')"
                  :aria-label="t('app.monitorCacheList.action.refreshCacheNames')"
                  @click="refreshCacheNames"
                ></el-button>
              </div>
            </div>
          </template>
          <hyn-table
            :rows="cacheNames"
            :columns="cacheNameTableColumns"
            :row-key="getCacheNameRowKey"
            :loading="loading"
            :current-row-key="currentCacheName"
            max-height="max(220px, calc(100vh - var(--app-header-height) - var(--app-tags-height) - 240px))"
            :empty-text="t('app.monitorCacheList.empty.cacheNames')"
            @row-click="handleCacheNameClick"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCacheList.cacheKeyTitle') }}</h3>
              </div>
              <div class="toolbar-actions">
                <el-button
                  link
                  type="primary"
                  icon="RefreshRight"
                  :title="t('app.monitorCacheList.action.refreshCacheKeys')"
                  :aria-label="t('app.monitorCacheList.action.refreshCacheKeys')"
                  @click="refreshCacheKeys"
                ></el-button>
              </div>
            </div>
          </template>
          <hyn-table
            :rows="cacheKeys"
            :columns="cacheKeyTableColumns"
            :row-key="getCacheKeyRowKey"
            :loading="keyLoading"
            :current-row-key="cacheForm.cacheKey"
            max-height="max(220px, calc(100vh - var(--app-header-height) - var(--app-tags-height) - 240px))"
            :empty-text="t('app.monitorCacheList.empty.cacheKeys')"
            @row-click="handleCacheKeyClick"
          />
          <pagination
            v-show="keyTotal > 0"
            v-model:page="keyQuery.pageIndex"
            v-model:limit="keyQuery.pageSize"
            :total="keyTotal"
            :page-sizes="[10, 20, 50, 100]"
            :pager-count="5"
            :auto-scroll="false"
            layout="total, sizes, prev, pager, next"
            class="cache-key-pagination"
            @pagination="getCacheKeys()"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.monitorCacheList.cacheContentTitle') }}</h3>
              </div>
              <div class="toolbar-actions">
                <el-button link type="danger" @click="handleClearCacheAll">
                  {{ t('app.monitorCacheList.action.clearAll') }}
                </el-button>
              </div>
            </div>
          </template>
          <el-form :model="cacheForm" label-width="90px" class="cache-content-form">
            <el-form-item :label="t('app.monitorCacheList.field.cacheName')">
              <el-input v-model="cacheForm.cacheName" readonly />
            </el-form-item>
            <el-form-item :label="t('app.monitorCacheList.field.cacheKey')">
              <el-input v-model="cacheForm.cacheKey" readonly />
            </el-form-item>
            <el-form-item :label="t('app.monitorCacheList.field.cacheValue')">
              <el-input v-model="cacheForm.cacheValue" type="textarea" :rows="10" readonly />
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="CacheList" lang="ts">
import { Delete } from '@element-plus/icons-vue';
import type { CacheKeyPageQuery, CacheNameVO, CacheValueVO } from '@/api/monitor/cache/types';
import type { HynTableColumn, HynTableKey } from '@/components/Hyn/types';
import {
  clearCacheAll,
  clearCacheKey,
  clearCacheName,
  getCacheValue,
  listCacheKey,
  listCacheName
} from '@/api/monitor/cache';
import modal from '@/plugins/modal';
import { useAppI18n } from '@/utils/i18n';

/** 缓存键表格行结构，将分页结果中的键名包装为 HynTable 对象行。 */
interface CacheKeyRow {
  /** 服务端返回的原始键名，查看和删除时保留分组前缀。 */
  cacheKey: string;
}

const { t } = useAppI18n();
const cacheNames = ref<CacheNameVO[]>([]);
/** 当前选中缓存名称下的一页键列表，翻页或切换分组后整体替换。 */
const cacheKeys = ref<CacheKeyRow[]>([]);
/** 当前分组的分页条件，切换分组时回到第一页。 */
const keyQuery = ref<CacheKeyPageQuery>({
  /** 页码遵循 getKeysPage 从 1 开始的约定。 */
  pageIndex: 1,
  /** 默认仅请求 10 个键，避免大分组一次返回全部数据。 */
  pageSize: 10
});
/** 当前分组匹配到的键总数，由分页接口返回。 */
const keyTotal = ref(0);
/** 只接受最后一次列表请求，防止快速切换分组或页码时旧响应覆盖新数据。 */
let keyRequestId = 0;
/** 翻页、切换分组或选择其他键时，使先前的缓存值请求失效。 */
let valueRequestId = 0;
/** 缓存内容查看表单，展示当前缓存名称、缓存键和后端返回值。 */
const cacheForm = ref<CacheValueVO>({
  cacheName: '',
  cacheKey: '',
  cacheValue: ''
});
const loading = ref(false);
const keyLoading = ref(false);
const currentCacheName = ref('');
// 缓存名称列协议只描述缓存分组，点击后才加载该分组下的具体键列表。
const cacheNameTableColumns = computed<HynTableColumn<CacheNameVO>[]>(() => [
  { key: 'index', label: t('app.common.index'), type: 'index', width: 60 },
  {
    key: 'cacheName',
    label: t('app.monitorCacheList.field.cacheName'),
    prop: 'cacheName',
    minWidth: 140,
    formatter: ({ value }) => formatCacheName(String(value ?? ''))
  },
  { key: 'remark', label: t('app.common.remark'), prop: 'remark', minWidth: 120 },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'clear',
        label: t('app.monitorCacheList.action.clear'),
        icon: Delete,
        onClick: handleClearCacheName
      }
    ]
  }
]);
// 缓存键列协议只描述当前分组下的键，清理操作必须和选中的缓存名称绑定。
const cacheKeyTableColumns = computed<HynTableColumn<CacheKeyRow>[]>(() => [
  { key: 'index', label: t('app.common.index'), type: 'index', width: 60 },
  {
    key: 'cacheKey',
    label: t('app.monitorCacheList.field.cacheKey'),
    prop: 'cacheKey',
    minWidth: 180,
    formatter: ({ value }) => formatCacheKey(String(value ?? ''))
  },
  {
    key: 'action',
    label: t('app.common.action'),
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'clear',
        label: t('app.monitorCacheList.action.clear'),
        icon: Delete,
        onClick: handleClearCacheKey
      }
    ]
  }
]);

const formatCacheName = (value: string): string => {
  return value.replace(/:$/, '');
};

/** 仅隐藏键名前的当前分组；完整键名与分组名相同时保留原文，避免显示为空。 */
const formatCacheKey = (value: string): string => {
  return currentCacheName.value && value.startsWith(currentCacheName.value) && value !== currentCacheName.value
    ? value.slice(currentCacheName.value.length)
    : value;
};

/** 返回缓存名称稳定主键，供 HynTable 维护当前行高亮。 */
const getCacheNameRowKey = (row: CacheNameVO): HynTableKey => row.cacheName;

/** 返回缓存键稳定主键，供 HynTable 维护当前行高亮。 */
const getCacheKeyRowKey = (row: CacheKeyRow): HynTableKey => row.cacheKey;

/** 加载缓存分组；首次进入或原分组消失时自动选择首个分组并加载第一页键名。 */
const getCacheNames = async () => {
  loading.value = true;
  try {
    /** 以服务端当前分组列表校验选择，已有有效选择时保留当前查看上下文。 */
    const res = await listCacheName();
    cacheNames.value = res.data;
    if (!cacheNames.value.some(row => row.cacheName === currentCacheName.value)) {
      currentCacheName.value = cacheNames.value[0]?.cacheName ?? '';
      keyQuery.value.pageIndex = 1;
      keyTotal.value = 0;
      keyRequestId++;
      keyLoading.value = false;
      cacheKeys.value = [];
      resetCacheValue();
      await getCacheKeys();
    }
  } finally {
    loading.value = false;
  }
};

/** 清空已选键及缓存值，同时阻止此前的详情响应重新填回表单。 */
const resetCacheValue = () => {
  valueRequestId++;
  cacheForm.value = {
    /** 保留当前分组，翻页后右侧仍能显示所属缓存名称。 */
    cacheName: currentCacheName.value,
    /** 新页未选择键时不沿用上一次选择。 */
    cacheKey: '',
    /** 清除已失去当前页上下文的缓存内容。 */
    cacheValue: ''
  };
};

/** 按当前分组和分页条件加载键；总数缩减导致页码越界时重新加载最后一页。 */
const getCacheKeys = async (): Promise<void> => {
  /** 固定本次请求的分组，避免等待期间读取到新选择。 */
  const cacheName = currentCacheName.value;
  if (!cacheName) {
    return;
  }
  /** 本次请求序号，只有最新请求可以更新表格及 loading。 */
  const requestId = ++keyRequestId;
  keyLoading.value = true;
  cacheKeys.value = [];
  resetCacheValue();
  try {
    /** 复制分页参数，避免请求发出前被后续翻页修改。 */
    const res = await listCacheKey(cacheName, { ...keyQuery.value });
    if (requestId !== keyRequestId) {
      return;
    }
    keyTotal.value = res.data.total;
    keyQuery.value.pageIndex = res.data.pageIndex;
    keyQuery.value.pageSize = res.data.pageSize;
    /** 缓存过期或删除可能使当前页超出总页数；空分组仍保留第一页。 */
    const lastPage = Math.max(1, Math.ceil(res.data.total / res.data.pageSize));
    if (res.data.pageIndex > lastPage) {
      keyQuery.value.pageIndex = lastPage;
      await getCacheKeys();
      return;
    }
    cacheKeys.value = res.data.rows.map(cacheKey => ({
      /** 查看和删除继续使用接口返回的完整键名，不自行拼接分组。 */
      cacheKey
    }));
  } finally {
    if (requestId === keyRequestId) {
      keyLoading.value = false;
    }
  }
};

const refreshCacheNames = async () => {
  await getCacheNames();
  modal.msgSuccess(t('app.monitorCacheList.message.refreshCacheNamesSuccess'));
};

/** 刷新当前分组的键；尚未选择分组时先加载名称并建立默认选择。 */
const refreshCacheKeys = async () => {
  if (currentCacheName.value) {
    await getCacheKeys();
  } else {
    await getCacheNames();
  }
  if (currentCacheName.value) {
    modal.msgSuccess(t('app.monitorCacheList.message.refreshCacheKeysSuccess'));
  }
};

/** 切换缓存分组后从第一页取键，清除旧分组的总数和缓存值。 */
const handleCacheNameClick = async (cacheNameRow: CacheNameVO) => {
  currentCacheName.value = cacheNameRow.cacheName;
  keyQuery.value.pageIndex = 1;
  keyTotal.value = 0;
  await getCacheKeys();
};

/** 读取所选键的缓存值，仅允许最新的详情请求回填当前查看内容。 */
const handleCacheKeyClick = async (row: CacheKeyRow) => {
  if (!currentCacheName.value) {
    return;
  }
  /** 新选择使此前的详情请求失效，翻页也会递增此序号。 */
  const requestId = ++valueRequestId;
  cacheForm.value.cacheKey = row.cacheKey;
  cacheForm.value.cacheValue = '';
  /** 分组和键名均直接沿用接口返回值，不修改原有查看接口。 */
  const res = await getCacheValue(currentCacheName.value, row.cacheKey);
  if (requestId === valueRequestId) {
    cacheForm.value = res.data;
  }
};

/** 清空指定分组后刷新当前键列表，当前分组被清空时回到第一页。 */
const handleClearCacheName = async (cacheNameRow: CacheNameVO) => {
  await clearCacheName(cacheNameRow.cacheName);
  modal.msgSuccess(t('app.monitorCacheList.message.clearCacheNameSuccess', { name: cacheNameRow.cacheName }));
  if (cacheNameRow.cacheName === currentCacheName.value) {
    keyQuery.value.pageIndex = 1;
  }
  await getCacheKeys();
};

/** 清空单个缓存键后刷新键列表，避免已删除键仍可被点击查看。 */
const handleClearCacheKey = async (row: CacheKeyRow) => {
  const cacheKey = row.cacheKey;
  await clearCacheKey(cacheKey);
  modal.msgSuccess(t('app.monitorCacheList.message.clearCacheKeySuccess', { key: cacheKey }));
  await getCacheKeys();
};

/** 清空全部缓存前必须二次确认，成功后同步清空本页所有查看状态。 */
const handleClearCacheAll = async () => {
  await modal.confirm(t('app.monitorCacheList.message.clearAllConfirm'));
  await clearCacheAll();
  keyRequestId++;
  currentCacheName.value = '';
  keyQuery.value.pageIndex = 1;
  keyTotal.value = 0;
  keyLoading.value = false;
  cacheKeys.value = [];
  resetCacheValue();
  modal.msgSuccess(t('app.monitorCacheList.message.clearAllSuccess'));
};

onMounted(() => {
  getCacheNames();
});
</script>

<style lang="scss" scoped>
.cache-list-grid {
  row-gap: 12px;
}

.cache-content-form {
  padding-top: 8px;
}

.cache-key-pagination :deep(.el-pagination) {
  flex-wrap: wrap;
  justify-content: flex-end;
  row-gap: 8px;
}
</style>
