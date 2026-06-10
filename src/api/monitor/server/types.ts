export type ServerMetricValue = number | string;

export interface CpuInfo {
  cpuNum: number;
  total: ServerMetricValue;
  sys: ServerMetricValue;
  used: ServerMetricValue;
  free: ServerMetricValue;
  wait?: ServerMetricValue;
}

export interface MemoryInfo {
  total: ServerMetricValue;
  used: ServerMetricValue;
  free: ServerMetricValue;
  usage: ServerMetricValue;
}

export interface ClrInfo extends MemoryInfo {
  name: string;
  version: string;
  startTime: string;
  runTime: string;
  home: string;
  inputArgs: string;
  max?: ServerMetricValue;
}

export interface SysInfo {
  computerName: string;
  computerIp: string;
  osName: string;
  osArch: string;
  userDir: string;
}

export interface SysFileInfo {
  dirName: string;
  sysTypeName: string;
  typeName: string;
  total: string;
  free: string;
  used: string;
  usage: number;
}

export interface ServerVO {
  cpu?: CpuInfo;
  mem?: MemoryInfo;
  clr?: ClrInfo;
  sys?: SysInfo;
  sysFiles?: SysFileInfo[];
}
