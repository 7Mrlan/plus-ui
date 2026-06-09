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
          <el-table
            v-loading="loading"
            class="data-table"
            :data="cacheNames"
            highlight-current-row
            height="calc(100vh - 220px)"
            @row-click="handleCacheNameClick"
          >
            <el-table-column label="序号" width="60" type="index" />
            <el-table-column label="缓存名称" align="center" prop="cacheName" :show-overflow-tooltip="true">
              <template #default="scope">{{ formatCacheName(scope.row.cacheName) }}</template>
            </el-table-column>
            <el-table-column label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
            <el-table-column label="操作" width="70" align="center" class-name="small-padding fixed-width">
              <template #default="scope">
                <el-tooltip content="清理" placement="top">
                  <el-button link type="primary" icon="Delete" @click.stop="handleClearCacheName(scope.row)" />
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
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
          <el-table
            v-loading="keyLoading"
            class="data-table"
            :data="cacheKeys"
            highlight-current-row
            height="calc(100vh - 220px)"
            @row-click="handleCacheKeyClick"
          >
            <el-table-column label="序号" width="60" type="index" />
            <el-table-column label="缓存键名" align="center" :show-overflow-tooltip="true">
              <template #default="scope">{{ formatCacheKey(scope.row.cacheKey) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center" class-name="small-padding fixed-width">
              <template #default="scope">
                <el-tooltip content="清理" placement="top">
                  <el-button link type="primary" icon="Delete" @click.stop="handleClearCacheKey(scope.row)" />
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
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
import {
  clearCacheAll,
  clearCacheKey,
  clearCacheName,
  getCacheValue,
  listCacheKey,
  listCacheName
} from '@/api/monitor/cache';
import type { CacheNameVO, CacheValueVO } from '@/api/monitor/cache/types';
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

const formatCacheName = (value: string): string => {
  return value.replace(/:$/, '');
};

const formatCacheKey = (value: string): string => {
  return currentCacheName.value ? value.replace(currentCacheName.value, '') : value;
};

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

const handleCacheNameClick = async (row: unknown) => {
  const cacheNameRow = row as CacheNameVO;
  cacheForm.value = {
    cacheName: cacheNameRow.cacheName,
    cacheKey: '',
    cacheValue: ''
  };
  await getCacheKeys(cacheNameRow.cacheName);
};

const handleCacheKeyClick = async (row: unknown) => {
  if (!currentCacheName.value) {
    return;
  }
  const cacheKey = (row as CacheKeyRow).cacheKey;
  const res = await getCacheValue(currentCacheName.value, cacheKey);
  cacheForm.value = res.data ?? {
    cacheName: currentCacheName.value,
    cacheKey,
    cacheValue: ''
  };
};

const handleClearCacheName = async (row: unknown) => {
  const cacheNameRow = row as CacheNameVO;
  await clearCacheName(cacheNameRow.cacheName);
  modal.msgSuccess('清理缓存名称[' + cacheNameRow.cacheName + ']成功');
  await getCacheKeys();
};

const handleClearCacheKey = async (row: unknown) => {
  const cacheKey = (row as CacheKeyRow).cacheKey;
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
