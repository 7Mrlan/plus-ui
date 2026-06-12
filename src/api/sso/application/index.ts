import type { PageResult } from '@/api/types';
import type { ApplicationForm, ApplicationQuery, ApplicationStatus, ApplicationVO } from '@/api/sso/application/types';
import type { AxiosPromise } from '@/utils/api-types';

const DEFAULT_PAGE_NUM = 1;
const DEFAULT_PAGE_SIZE = 10;

// 当前公司 SSO 应用管理后端契约尚未确认，先用本地 mock 支撑设计稿页面联调。
let mockApplications: ApplicationVO[] = [
  {
    id: '1',
    appName: 'OA办公系统',
    appCode: 'sso_app_oa_2024',
    appId: 'app_2f8a3c1e',
    status: 'online',
    authType: 'authorization_code',
    createTime: '2026-06-08',
    logoText: 'OA',
    logoColor: '#1769e8'
  },
  {
    id: '2',
    appName: 'CRM系统',
    appCode: 'sso_app_crm_2024',
    appId: 'app_5b7d9e2f',
    status: 'online',
    authType: 'authorization_code',
    createTime: '2026-06-08',
    logoText: 'CR',
    logoColor: '#12a8d8'
  },
  {
    id: '3',
    appName: '报表平台',
    appCode: 'sso_app_report_2024',
    appId: 'app_8c4a1b3d',
    status: 'online',
    authType: 'client_credentials',
    createTime: '2026-06-08',
    logoText: '报',
    logoColor: '#18d63f'
  },
  {
    id: '4',
    appName: 'BI分析平台',
    appCode: 'sso_app_bi_2024',
    appId: 'app_3e6c8d5a',
    status: 'reviewing',
    authType: 'authorization_code',
    createTime: '2026-06-08',
    logoText: 'BI',
    logoColor: '#ff9b22'
  },
  {
    id: '5',
    appName: '旧版HR系统',
    appCode: 'sso_app_hr_legacy',
    appId: 'app_1a2b3c4d',
    status: 'offline',
    authType: 'implicit',
    createTime: '2026-06-08',
    logoText: '旧',
    logoColor: '#a5a7ab'
  },
  {
    id: '6',
    appName: '新电商后台',
    appCode: 'sso_app_ecom_2024',
    appId: 'app_9f0e2d7c',
    status: 'draft',
    authType: '-',
    createTime: '2026-06-08',
    logoText: '新',
    logoColor: '#1769e8'
  }
];

/**
 * 查询应用管理列表的本地 mock 数据，支持关键字、状态和分页过滤。
 */
export function listApplication(query: ApplicationQuery): AxiosPromise<PageResult<ApplicationVO>> {
  const keyword = query.keyword?.trim().toLowerCase();
  const pageNum = Number(query.pageNum || DEFAULT_PAGE_NUM);
  const pageSize = Number(query.pageSize || DEFAULT_PAGE_SIZE);
  const filteredList = mockApplications.filter((item) => {
    const keywordMatched =
      !keyword || item.appName.toLowerCase().includes(keyword) || item.appCode.toLowerCase().includes(keyword) || item.appId.toLowerCase().includes(keyword);
    const statusMatched = !query.status || item.status === query.status;
    return keywordMatched && statusMatched;
  });
  const startIndex = (pageNum - 1) * pageSize;
  return mockResponse({
    rows: filteredList.slice(startIndex, startIndex + pageSize),
    total: filteredList.length
  });
}

/**
 * 根据应用主键读取详情，未命中时返回空错误，方便页面保持真实接口的失败语义。
 */
export function getApplication(id: string): AxiosPromise<ApplicationVO> {
  const application = mockApplications.find((item) => item.id === id);
  if (!application) {
    return mockReject(`应用不存在：${id}`);
  }
  return mockResponse({ ...application });
}

/**
 * 新增应用 mock 记录，并补齐列表展示所需的创建时间、头像文案和 AppId。
 */
export function addApplication(form: ApplicationForm): AxiosPromise<void> {
  const application: ApplicationVO = {
    id: createMockId(),
    appName: form.appName,
    appCode: form.appCode,
    appId: form.appId || createMockAppId(),
    status: form.status,
    authType: form.authType,
    createTime: getTodayText(),
    logoText: createLogoText(form.appName),
    logoColor: form.logoColor,
    remark: form.remark
  };
  mockApplications = [application, ...mockApplications];
  return mockResponse(undefined);
}

/**
 * 更新应用 mock 记录，保留创建时间与列表顺序，未命中时返回明确错误。
 */
export function updateApplication(form: ApplicationForm): AxiosPromise<void> {
  if (!form.id) {
    return mockReject('更新应用时缺少 id');
  }
  const targetIndex = mockApplications.findIndex((item) => item.id === form.id);
  if (targetIndex < 0) {
    return mockReject(`应用不存在：${form.id}`);
  }
  const current = mockApplications[targetIndex];
  mockApplications[targetIndex] = {
    ...current,
    appName: form.appName,
    appCode: form.appCode,
    appId: form.appId,
    status: form.status,
    authType: form.authType,
    logoText: createLogoText(form.appName),
    logoColor: form.logoColor,
    remark: form.remark
  };
  return mockResponse(undefined);
}

/**
 * 删除一个或多个应用 mock 记录，模拟标准 CRUD 删除接口。
 */
export function delApplication(ids: string | string[]): AxiosPromise<void> {
  const idList = Array.isArray(ids) ? ids : [ids];
  mockApplications = mockApplications.filter((item) => !idList.includes(item.id));
  return mockResponse(undefined);
}

/**
 * 切换应用状态，用于上线、下线、审核通过、驳回等列表行操作。
 */
export function changeApplicationStatus(id: string, status: ApplicationStatus): AxiosPromise<void> {
  const targetIndex = mockApplications.findIndex((item) => item.id === id);
  if (targetIndex < 0) {
    return mockReject(`应用不存在：${id}`);
  }
  mockApplications[targetIndex] = {
    ...mockApplications[targetIndex],
    status,
    authType: status === 'draft' ? '-' : mockApplications[targetIndex].authType
  };
  return mockResponse(undefined);
}

/**
 * 构造与 AxiosPromise 兼容的本地响应对象，避免页面感知 mock 与真实接口差异。
 */
function mockResponse<T>(data: T): AxiosPromise<T> {
  return Promise.resolve({ data } as Awaited<AxiosPromise<T>>);
}

/**
 * 构造与 AxiosPromise 兼容的失败响应，保留异步调用链的错误行为。
 */
function mockReject<T>(message: string): AxiosPromise<T> {
  return Promise.reject(new Error(message));
}

/**
 * 生成 mock 主键，避免新增记录与初始静态数据冲突。
 */
function createMockId(): string {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

/**
 * 生成 mock AppId，保持页面展示格式与设计稿一致。
 */
function createMockAppId(): string {
  return `app_${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * 从应用名称生成两位头像文案，中文应用优先取首字。
 */
function createLogoText(appName: string): string {
  const normalizedName = appName.trim();
  if (!normalizedName) {
    return 'AP';
  }
  const asciiLetters = normalizedName.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return normalizedName.slice(0, 1);
}

/**
 * 生成当前日期字符串，模拟后端创建时间字段。
 */
function getTodayText(): string {
  return new Date().toISOString().slice(0, 10);
}
