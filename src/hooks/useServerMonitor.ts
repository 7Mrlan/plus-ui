import { computed, onScopeDispose, ref } from 'vue';
import { getServerList } from '@/api/monitor/server';
import type { ServerVO } from '@/api/monitor/server/types';

/** 两个监控入口共用按 IP 选择采样的逻辑，每次刷新保留仍存在的设备。 */
export function useServerMonitor() {
  /** 列表接口返回完整采样，切换设备直接读取该列表。 */
  const servers = ref<ServerVO[]>([]);
  /** 用户当前选择的设备 IP；空列表时清空选择。 */
  const selectedIp = ref('');
  /** 资源加载期间供两个页面统一展示等待状态。 */
  const serverLoading = ref(false);
  /** 请求失败原因直接展示给用户，不能将失败解释为零使用率。 */
  const serverError = ref('');
  /** 刷新和页面销毁使旧请求失效，防止晚到响应覆盖新采样。 */
  let requestVersion = 0;
  /** 当前设备的 CPU、内存、磁盘都从同一个完整采样读取。 */
  const server = computed(() => servers.value.find(item => item.sys?.computerIp === selectedIp.value) ?? null);

  /** 重新获取设备列表；当前设备消失后选择新列表的首台设备。 */
  async function loadServers(): Promise<void> {
    const version = ++requestVersion;
    serverLoading.value = true;
    serverError.value = '';
    try {
      const response = await getServerList();
      if (version !== requestVersion) return;
      // 只有最新刷新可以替换采样，IP 切换不会额外请求或混用旧设备指标。
      servers.value = response.data;
      if (!servers.value.some(item => item.sys?.computerIp === selectedIp.value)) {
        selectedIp.value = servers.value[0]?.sys?.computerIp ?? '';
      }
    } catch (error) {
      if (version !== requestVersion) return;
      servers.value = [];
      selectedIp.value = '';
      serverError.value = error instanceof Error ? error.message : String(error);
    } finally {
      if (version === requestVersion) serverLoading.value = false;
    }
  }

  onScopeDispose(() => { requestVersion += 1; });
  return { servers, selectedIp, server, serverLoading, serverError, loadServers };
}
