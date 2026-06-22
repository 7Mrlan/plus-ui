<template>
  <div class="p-2 app-container monitor-server-page">
    <el-row v-loading="loading" :gutter="12" class="server-grid">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>CPU</h3></div>
            </div>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="核心数">{{ server.cpu?.cpuNum ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="使用率">{{ formatPercent(server.cpu?.total) }}</el-descriptions-item>
            <el-descriptions-item label="用户使用率">{{ formatPercent(server.cpu?.used) }}</el-descriptions-item>
            <el-descriptions-item label="系统使用率">{{ formatPercent(server.cpu?.sys) }}</el-descriptions-item>
            <el-descriptions-item label="当前空闲率">{{ formatPercent(server.cpu?.free) }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>内存</h3></div>
            </div>
          </template>
          <hyn-table
            :rows="memoryRows"
            :columns="memoryTableColumns"
            :row-key="getMemoryRowKey"
            empty-text="暂无内存数据"
          />
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>服务器信息</h3></div>
            </div>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="服务器名称">{{ server.sys?.computerName ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="操作系统">{{ server.sys?.osName ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="服务器IP">{{ server.sys?.computerIp ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="系统架构">{{ server.sys?.osArch ?? '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>.NET CLR 信息</h3></div>
            </div>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label=".NET 名称">{{ server.clr?.name ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label=".NET 版本">{{ server.clr?.version ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="启动时间">{{ server.clr?.startTime ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="运行时长">{{ server.clr?.runTime ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="安装路径" :span="2">{{ server.clr?.home ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="项目路径" :span="2">{{ server.sys?.userDir ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="运行参数" :span="2">{{ server.clr?.inputArgs ?? '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>磁盘状态</h3></div>
            </div>
          </template>
          <hyn-table
            :rows="diskRows"
            :columns="diskTableColumns"
            :row-key="getDiskRowKey"
            empty-text="暂无磁盘数据"
          >
            <template #usage="{ row }">
              <span :class="{ 'text-danger': row.usage > 80 }">{{ row.usage }}%</span>
            </template>
          </hyn-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="Server" lang="ts">
import { getServer } from '@/api/monitor/server';
import type { ServerMetricValue, ServerVO, SysFileInfo } from '@/api/monitor/server/types';
import HynTable from '@/components/HynTable/index.vue';
import type { HynTableColumn, HynTableKey } from '@/components/HynTable/types';

interface MemoryRow {
  label: string;
  mem: string;
  clr: string;
}

const loading = ref(false);
const server = ref<ServerVO>({});

const formatMetric = (value: ServerMetricValue | undefined, unit = ''): string => {
  if (value == null || value === '') {
    return '-';
  }
  if (typeof value === 'number') {
    return `${value}${unit}`;
  }
  if (value === '暂无' || value.endsWith(unit)) {
    return value;
  }
  return `${value}${unit}`;
};

const formatPercent = (value?: ServerMetricValue): string => {
  return formatMetric(value, '%');
};

const memoryRows = computed<MemoryRow[]>(() => [
  {
    label: '总内存',
    mem: server.value.mem ? formatMetric(server.value.mem.total, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.total, 'M') : '-'
  },
  {
    label: '已用内存',
    mem: server.value.mem ? formatMetric(server.value.mem.used, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.used, 'M') : '-'
  },
  {
    label: '剩余内存',
    mem: server.value.mem ? formatMetric(server.value.mem.free, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.free, 'M') : '-'
  },
  {
    label: '使用率',
    mem: server.value.mem ? formatPercent(server.value.mem.usage) : '-',
    clr: server.value.clr ? formatPercent(server.value.clr.usage) : '-'
  }
]);
const diskRows = computed<SysFileInfo[]>(() => server.value.sysFiles ?? []);
const memoryTableColumns: HynTableColumn<MemoryRow>[] = [
  { key: 'label', label: '属性', prop: 'label', minWidth: 120 },
  { key: 'mem', label: '内存', prop: 'mem', minWidth: 120 },
  { key: 'clr', label: 'CLR', prop: 'clr', minWidth: 120 }
];
const diskTableColumns: HynTableColumn<SysFileInfo>[] = [
  { key: 'dirName', label: '盘符路径', prop: 'dirName', minWidth: 180 },
  { key: 'sysTypeName', label: '文件系统', prop: 'sysTypeName', minWidth: 130 },
  { key: 'typeName', label: '盘符类型', prop: 'typeName', minWidth: 120 },
  { key: 'total', label: '总大小', prop: 'total', width: 110 },
  { key: 'free', label: '可用大小', prop: 'free', width: 110 },
  { key: 'used', label: '已用大小', prop: 'used', width: 110 },
  { key: 'usage', label: '已用百分比', prop: 'usage', width: 120, slot: 'usage' }
];

/** 返回内存表稳定主键。 */
const getMemoryRowKey = (row: MemoryRow): HynTableKey => row.label;

/** 返回磁盘表稳定主键。 */
const getDiskRowKey = (row: SysFileInfo): HynTableKey => row.dirName;

const getList = async () => {
  loading.value = true;
  try {
    const res = await getServer();
    server.value = res.data ?? {};
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.server-grid {
  row-gap: 12px;
}

.text-danger {
  color: var(--el-color-danger);
}
</style>
