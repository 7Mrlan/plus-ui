export interface CpuInfo {
  cpuNum: number;
  total: number;
  sys: number;
  used: number;
  free: number;
}

export interface MemoryInfo {
  total: number;
  used: number;
  free: number;
  usage: number;
}

export interface ClrInfo extends MemoryInfo {
  name: string;
  version: string;
  startTime: string;
  runTime: string;
  home: string;
  inputArgs: string;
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
