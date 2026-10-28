import type { SysFileInfo } from '@/api/monitor/server/types';

/** 统一路径分隔符及末尾斜杠；仅 Windows 盘符路径忽略大小写。 */
function diskMountKey(disk: SysFileInfo): string {
  const path = disk.dirName.trim().replace(/\\/g, '/').replace(/\/+$/, '') || '/';
  return /^[a-z]:/i.test(path) ? path.toLowerCase() : path;
}

/** Docker overlay 是容器挂载视图，不作为看板的独立硬盘容量展示。 */
function isContainerOverlay(disk: SysFileInfo): boolean {
  const fileSystem = disk.sysTypeName.trim().toLowerCase();
  return fileSystem === 'overlay' || fileSystem === 'overlayfs' ||
    /^\/var\/lib\/docker\/(?:rootfs\/overlayfs|overlay2)\//.test(diskMountKey(disk));
}

/** 看板按挂载路径去重并排除容器 overlay；使用率相同的不同分区仍独立保留。 */
export function getResourceDisks(files: SysFileInfo[]): SysFileInfo[] {
  // 容量和百分比不足以识别物理设备，因此只合并同一路径，不猜测不同挂载之间的关系。
  return Array.from(new Map(files.filter(disk => !isContainerOverlay(disk)).map(disk => [diskMountKey(disk), disk])).values());
}
