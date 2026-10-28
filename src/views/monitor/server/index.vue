<template>
  <div class="p-2 app-container monitor-server-page">
    <div class="server-toolbar">
      <label for="monitor-server-ip">{{ t('monitorDashboard.serverIp') }}</label>
      <el-select id="monitor-server-ip" v-model="selectedIp" :loading="loading" :disabled="loading || servers.length === 0" :placeholder="t('monitorDashboard.noResources')" class="server-ip-select">
        <el-option v-for="item in servers" :key="item.sys?.computerIp" :label="item.sys?.computerIp" :value="item.sys?.computerIp ?? ''" />
      </el-select>
      <el-button :loading="loading" @click="loadServers">{{ t('monitorDashboard.refresh') }}</el-button>
    </div>
    <el-alert v-if="serverError" :title="serverError" type="error" :closable="false" show-icon />
    <el-row v-loading="loading" :gutter="12" class="server-grid">
      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>CPU</h3></div>
            </div>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item :label="t('app.monitorServer.field.cpuNum')">{{ server.cpu?.cpuNum ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.cpuTotal')">{{ formatPercent(server.cpu?.total) }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.cpuUsed')">{{ formatPercent(server.cpu?.used) }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.cpuSys')">{{ formatPercent(server.cpu?.sys) }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.cpuFree')">{{ formatPercent(server.cpu?.free) }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>{{ t('app.monitorServer.memoryTitle') }}</h3></div>
            </div>
          </template>
          <hyn-table
            :rows="memoryRows"
            :columns="memoryTableColumns"
            :row-key="getMemoryRowKey"
            :empty-text="t('app.monitorServer.empty.memory')"
          />
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>{{ t('app.monitorServer.serverInfoTitle') }}</h3></div>
            </div>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item :label="t('app.monitorServer.field.computerName')">{{ server.sys?.computerName ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.osName')">{{ server.sys?.osName ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.computerIp')">{{ server.sys?.computerIp ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.osArch')">{{ server.sys?.osArch ?? '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>{{ t('app.monitorServer.clrInfoTitle') }}</h3></div>
            </div>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item :label="t('app.monitorServer.field.clrName')">{{ server.clr?.name ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.clrVersion')">{{ server.clr?.version ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.startTime')">{{ server.clr?.startTime ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.runTime')">{{ server.clr?.runTime ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.home')" :span="2">{{ server.clr?.home ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.userDir')" :span="2">{{ server.sys?.userDir ?? '-' }}</el-descriptions-item>
            <el-descriptions-item :label="t('app.monitorServer.field.inputArgs')" :span="2">{{ server.clr?.inputArgs ?? '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="24">
        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading"><h3>{{ t('app.monitorServer.diskTitle') }}</h3></div>
            </div>
          </template>
          <hyn-table
            :rows="diskRows"
            :columns="diskTableColumns"
            :row-key="getDiskRowKey"
            :empty-text="t('app.monitorServer.empty.disk')"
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
import { useServerMonitor } from '@/hooks/useServerMonitor';
import type { ServerMetricValue, ServerVO, SysFileInfo } from '@/api/monitor/server/types';
import type { HynTableColumn, HynTableKey } from '@/components/Hyn/types';
import { useAppI18n } from '@/utils/i18n';

/** 内存表格的展示行，同时承载宿主内存和 CLR 内存两组后端指标。 */
interface MemoryRow {
  key: string;
  label: string;
  mem: string;
  clr: string;
}

// 后端监控接口当前用固定中文哨兵表示无数据，展示时必须转换为本地化文案。
const SERVER_EMPTY_VALUE = String.fromCharCode(0x6682, 0x65e0);
const { t } = useAppI18n();
/** 与看板共用完整设备采样列表，IP 切换同步影响本页全部监控表格。 */
const { servers, selectedIp, server: selectedServer, serverLoading: loading, serverError, loadServers } = useServerMonitor();
/** 未选择设备时使用空展示对象，各指标继续显示无数据占位。 */
const server = computed<ServerVO>(() => selectedServer.value ?? {});

/** 格式化服务监控指标，兼容数字、带单位字符串和后端暂无数据占位。 */
const formatMetric = (value: ServerMetricValue | undefined, unit = ''): string => {
  if (value == null || value === '') {
    return '-';
  }
  if (typeof value === 'number') {
    return `${value}${unit}`;
  }
  if (value === SERVER_EMPTY_VALUE) {
    return t('app.monitorServer.value.noData');
  }
  if (value.endsWith(unit)) {
    return value;
  }
  return `${value}${unit}`;
};

const formatPercent = (value?: ServerMetricValue): string => {
  return formatMetric(value, '%');
};

const memoryRows = computed<MemoryRow[]>(() => [
  {
    key: 'total',
    label: t('app.monitorServer.memory.total'),
    mem: server.value.mem ? formatMetric(server.value.mem.total, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.total, 'M') : '-'
  },
  {
    key: 'used',
    label: t('app.monitorServer.memory.used'),
    mem: server.value.mem ? formatMetric(server.value.mem.used, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.used, 'M') : '-'
  },
  {
    key: 'free',
    label: t('app.monitorServer.memory.free'),
    mem: server.value.mem ? formatMetric(server.value.mem.free, 'G') : '-',
    clr: server.value.clr ? formatMetric(server.value.clr.free, 'M') : '-'
  },
  {
    key: 'usage',
    label: t('app.monitorServer.memory.usage'),
    mem: server.value.mem ? formatPercent(server.value.mem.usage) : '-',
    clr: server.value.clr ? formatPercent(server.value.clr.usage) : '-'
  }
]);
const diskRows = computed<SysFileInfo[]>(() => server.value.sysFiles ?? []);
// 内存表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const memoryTableColumns = computed<HynTableColumn<MemoryRow>[]>(() => [
  { key: 'label', label: t('app.monitorServer.field.property'), prop: 'label', minWidth: 120 },
  { key: 'mem', label: t('app.monitorServer.memoryTitle'), prop: 'mem', minWidth: 120 },
  { key: 'clr', label: 'CLR', prop: 'clr', minWidth: 120 }
]);
// 磁盘表格列协议集中维护列宽、插槽、权限按钮和行级操作，避免模板重复拼列。
const diskTableColumns = computed<HynTableColumn<SysFileInfo>[]>(() => [
  { key: 'dirName', label: t('app.monitorServer.field.dirName'), prop: 'dirName', minWidth: 180 },
  { key: 'sysTypeName', label: t('app.monitorServer.field.sysTypeName'), prop: 'sysTypeName', minWidth: 130 },
  { key: 'typeName', label: t('app.monitorServer.field.typeName'), prop: 'typeName', minWidth: 120 },
  { key: 'total', label: t('app.monitorServer.field.total'), prop: 'total', width: 110 },
  { key: 'free', label: t('app.monitorServer.field.free'), prop: 'free', width: 110 },
  { key: 'used', label: t('app.monitorServer.field.used'), prop: 'used', width: 110 },
  { key: 'usage', label: t('app.monitorServer.field.usage'), prop: 'usage', width: 120, slot: 'usage' }
]);

/** 返回内存表稳定主键。 */
const getMemoryRowKey = (row: MemoryRow): HynTableKey => row.key;

/** 返回磁盘表稳定主键。 */
const getDiskRowKey = (row: SysFileInfo): HynTableKey => row.dirName;

onMounted(() => {
  void loadServers();
});
</script>

<style lang="scss" scoped>
.server-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.server-ip-select {
  width: 220px;
}

.server-grid {
  row-gap: 12px;
}

.text-danger {
  color: var(--el-color-danger);
}
</style>
