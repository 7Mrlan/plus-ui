<template>
  <div class="p-2 app-container monitor-cache-list-page">
    <el-row :gutter="12" class="cache-list-grid">
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>缓存列表</h3>
              </div>
              <div class="toolbar-actions">
                <el-button link type="primary" icon="RefreshRight" @click="refreshCacheNames"></el-button>
              </div>
            </div>
          </template>
          <hyn-table
            :rows="cacheNames"
            :columns="cacheNameTableColumns"
            :row-key="getCacheNameRowKey"
            :loading="loading"
            :current-row-key="currentCacheName"
            height="calc(100vh - 220px)"
            empty-text="暂无缓存数据"
            @row-click="handleCacheNameClick"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>键名列表</h3>
              </div>
              <div class="toolbar-actions">
                <el-button link type="primary" icon="RefreshRight" @click="refreshCacheKeys"></el-button>
              </div>
            </div>
          </template>
          <hyn-table
            :rows="cacheKeys"
            :columns="cacheKeyTableColumns"
            :row-key="getCacheKeyRowKey"
            :loading="keyLoading"
            :current-row-key="cacheForm.cacheKey"
            height="calc(100vh - 220px)"
            empty-text="暂无缓存键名"
            @row-click="handleCacheKeyClick"
          />
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="table-panel cache-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>缓存内容</h3>
              </div>
              <div class="toolbar-actions">
                <el-button link type="danger" @click="handleClearCacheAll">清理全部</el-button>
              </div>
            </div>
          </template>
          <el-form :model="cacheForm" label-width="90px" class="cache-content-form">
            <el-form-item label="缓存名称">
              <el-input v-model="cacheForm.cacheName" readonly />
            </el-form-item>
            <el-form-item label="缓存键名">
              <el-input v-model="cacheForm.cacheKey" readonly />
            </el-form-item>
            <el-form-item label="缓存内容">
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
import {
  clearCacheAll,
  clearCacheKey,
  clearCacheName,
  getCacheValue,
  listCacheKey,
  listCacheName
} from '@/api/monitor/cache';
import type { CacheNameVO, CacheValueVO } from '@/api/monitor/cache/types';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';
import modal from '@/plugins/modal';

interface CacheKeyRow {
  cacheKey: string;
}

const cacheNames = ref<CacheNameVO[]>([]);
const cacheKeys = ref<CacheKeyRow[]>([]);
const cacheForm = ref<CacheValueVO>({
  cacheName: '',
  cacheKey: '',
  cacheValue: ''
});
const loading = ref(false);
const keyLoading = ref(false);
const currentCacheName = ref('');
const cacheNameTableColumns = computed<HynTableColumn<CacheNameVO>[]>(() => [
  { key: 'index', label: '序号', type: 'index', width: 60, tooltip: false },
  {
    key: 'cacheName',
    label: '缓存名称',
    prop: 'cacheName',
    minWidth: 140,
    formatter: ({ value }) => formatCacheName(String(value ?? ''))
  },
  { key: 'remark', label: '备注', prop: 'remark', minWidth: 120 },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'clear',
        label: '清理',
        icon: Delete,
        onClick: handleClearCacheName
      }
    ]
  }
]);
const cacheKeyTableColumns = computed<HynTableColumn<CacheKeyRow>[]>(() => [
  { key: 'index', label: '序号', type: 'index', width: 60, tooltip: false },
  {
    key: 'cacheKey',
    label: '缓存键名',
    prop: 'cacheKey',
    minWidth: 180,
    formatter: ({ value }) => formatCacheKey(String(value ?? ''))
  },
  {
    key: 'action',
    label: '操作',
    align: 'center',
    fixed: 'right',
    actions: [
      {
        key: 'clear',
        label: '清理',
        icon: Delete,
        onClick: handleClearCacheKey
      }
    ]
  }
]);

const formatCacheName = (value: string): string => {
  return value.replace(/:$/, '');
};

const formatCacheKey = (value: string): string => {
  return currentCacheName.value ? value.replace(currentCacheName.value, '') : value;
};

/** 返回缓存名称稳定主键，供 HynTable 维护当前行高亮。 */
const getCacheNameRowKey = (row: CacheNameVO): HynTableKey => row.cacheName;

/** 返回缓存键稳定主键，供 HynTable 维护当前行高亮。 */
const getCacheKeyRowKey = (row: CacheKeyRow): HynTableKey => row.cacheKey;

const getCacheNames = async () => {
  loading.value = true;
  try {
    const res = await listCacheName();
    cacheNames.value = res.data ?? [];
  } finally {
    loading.value = false;
  }
};

const getCacheKeys = async (cacheName = currentCacheName.value) => {
  if (!cacheName) {
    return;
  }
  keyLoading.value = true;
  try {
    const res = await listCacheKey(cacheName);
    cacheKeys.value = (res.data ?? []).map(cacheKey => ({ cacheKey }));
    currentCacheName.value = cacheName;
  } finally {
    keyLoading.value = false;
  }
};

const refreshCacheNames = async () => {
  await getCacheNames();
  modal.msgSuccess('刷新缓存列表成功');
};

const refreshCacheKeys = async () => {
  await getCacheKeys();
  modal.msgSuccess('刷新键名列表成功');
};

const handleCacheNameClick = async (cacheNameRow: CacheNameVO) => {
  cacheForm.value = {
    cacheName: cacheNameRow.cacheName,
    cacheKey: '',
    cacheValue: ''
  };
  await getCacheKeys(cacheNameRow.cacheName);
};

const handleCacheKeyClick = async (row: CacheKeyRow) => {
  if (!currentCacheName.value) {
    return;
  }
  const cacheKey = row.cacheKey;
  const res = await getCacheValue(currentCacheName.value, cacheKey);
  cacheForm.value = res.data ?? {
    cacheName: currentCacheName.value,
    cacheKey,
    cacheValue: ''
  };
};

const handleClearCacheName = async (cacheNameRow: CacheNameVO) => {
  await clearCacheName(cacheNameRow.cacheName);
  modal.msgSuccess('清理缓存名称[' + cacheNameRow.cacheName + ']成功');
  await getCacheKeys();
};

const handleClearCacheKey = async (row: CacheKeyRow) => {
  const cacheKey = row.cacheKey;
  await clearCacheKey(cacheKey);
  modal.msgSuccess('清理缓存键名[' + cacheKey + ']成功');
  await getCacheKeys();
};

const handleClearCacheAll = async () => {
  await modal.confirm('是否确认清理全部缓存?');
  await clearCacheAll();
  cacheKeys.value = [];
  cacheForm.value = {
    cacheName: '',
    cacheKey: '',
    cacheValue: ''
  };
  modal.msgSuccess('清理全部缓存成功');
};

onMounted(() => {
  getCacheNames();
});
</script>

<style lang="scss" scoped>
.cache-list-grid {
  row-gap: 12px;
}

.cache-panel {
  min-height: calc(100vh - 120px);
}

.cache-content-form {
  padding-top: 8px;
}
</style>
