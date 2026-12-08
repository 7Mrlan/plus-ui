import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request, { download } from '@/utils/request';

/**
 * 允许的资源路径：至少两段，只接受字母、数字、下划线和中划线。
 *
 * @remarks
 * 资源路径直接参与 URL 拼接，必须在校验阶段拦住空值、`..`、协议头和多余斜杠。
 */
const RESOURCE_PATH_PATTERN = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)+$/;

/** 通用列表查询参数；业务查询字段由页面自行追加。 */
export interface ResourceListQuery extends Record<string, unknown> {
  /** 当前页码，从 1 开始。 */
  pageNum?: number;
  /** 每页条数。 */
  pageSize?: number;
}

/**
 * 按后端 resource 约定生成的六个标准接口。
 *
 * @remarks
 * 约定与 RuoYi 现有控制器保持一致：`/{resource}/list`、`/{resource}/{id}`、
 * POST/PUT `/{resource}`、DELETE `/{resource}/{ids}`、POST `/{resource}/export`。
 */
export interface ResourceApi {
  /** 归一化后的资源路径，例如 `/system/post`。 */
  readonly resource: string;
  /** 查询分页列表。 */
  list<TRow>(query?: ResourceListQuery): AxiosPromise<PageResult<TRow>>;
  /** 查询单条详情。 */
  get<TRow>(id: string | number): AxiosPromise<TRow>;
  /** 新增记录；请求体直接交给后端，不在这里做字段裁剪。 */
  add(data: unknown): AxiosPromise<unknown>;
  /** 修改记录；主键由请求体携带，URL 只使用资源根路径。 */
  update(data: unknown): AxiosPromise<unknown>;
  /** 删除记录，支持单个主键或主键数组。 */
  remove(ids: string | number | Array<string | number>): AxiosPromise<unknown>;
  /** 导出查询结果，文件名由调用方提供。 */
  export(query: Record<string, unknown>, fileName: string): Promise<unknown>;
}

/**
 * 把 `system/post` 归一化为 `/system/post`，并校验路径合法性。
 *
 * @throws 资源路径为空或不符合约定时抛出，避免把非法 URL 发到后端。
 */
export function normalizeResourcePath(resource: string): string {
  // 先去掉首尾空白和多余斜杠，避免拼接出 `//` 或空路径段。
  const normalized = String(resource ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  // 只接受安全字符和至少两段路径，拦住协议头、路径回溯和查询串。
  if (!RESOURCE_PATH_PATTERN.test(normalized)) {
    throw new Error(`[resource] 非法资源路径: ${String(resource)}`);
  }
  return `/${normalized}`;
}

/**
 * 资源接口的本地校验错误。
 *
 * @remarks
 * 请求发出前就会抛出，界面层可以据此区分“本地参数错误”和“后端请求失败”。
 */
export class ResourceApiValidationError extends Error {
  /** 记录请求发出前的校验失败原因，消息会直接展示给调用方。 */
  constructor(message: string) {
    super(`[resource] ${message}`);
    this.name = 'ResourceApiValidationError';
  }
}

/**
 * 规范化单个主键：拒绝空值、路径分隔符和 `.` / `..`，其余字符做 URL 编码。
 *
 * @remarks
 * 主键直接进入 URL 路径，必须挡住 `../` 造成的路径回溯，也避免 `?`、`#` 截断请求。
 */
function normalizeIdentifier(id: string | number): string {
  if (typeof id === 'number') {
    if (!Number.isFinite(id)) {
      throw new ResourceApiValidationError('记录主键必须是有限数字');
    }
    return String(id);
  }
  if (typeof id !== 'string' || id.length === 0) {
    throw new ResourceApiValidationError('记录主键不能为空');
  }
  if (id === '.' || id === '..' || id.includes('/') || id.includes('\\')) {
    throw new ResourceApiValidationError(`非法记录主键: ${id}`);
  }
  return encodeURIComponent(id);
}

/**
 * 按资源路径创建通用 CRUD 接口。
 *
 * @remarks
 * 这是纯工厂函数，不持有业务状态；同一个页面重复调用得到的接口行为一致。
 */
export function createResourceApi(resource: string): ResourceApi {
  // 路径只校验一次，六个端点复用同一个 basePath，避免每页重复拼接口。
  const basePath = normalizeResourcePath(resource);

  return {
    resource: basePath,

    list<TRow>(query: ResourceListQuery = {}): AxiosPromise<PageResult<TRow>> {
      return request({
        url: `${basePath}/list`,
        method: 'get',
        params: query
      }) as AxiosPromise<PageResult<TRow>>;
    },

    get<TRow>(id: string | number): AxiosPromise<TRow> {
      return request({
        url: `${basePath}/${normalizeIdentifier(id)}`,
        method: 'get'
      }) as AxiosPromise<TRow>;
    },

    add(data: unknown): AxiosPromise<unknown> {
      return request({
        url: basePath,
        method: 'post',
        data
      }) as AxiosPromise<unknown>;
    },

    update(data: unknown): AxiosPromise<unknown> {
      return request({
        url: basePath,
        method: 'put',
        data
      }) as AxiosPromise<unknown>;
    },

    remove(ids: string | number | Array<string | number>): AxiosPromise<unknown> {
      // 批量删除按 RuoYi 约定拼成逗号分隔主键；空数组直接拒绝，避免发出空 DELETE。
      let pathIds: string;
      if (Array.isArray(ids)) {
        if (ids.length === 0) {
          throw new ResourceApiValidationError('删除主键列表不能为空');
        }
        pathIds = ids.map(normalizeIdentifier).join(',');
      } else {
        pathIds = normalizeIdentifier(ids);
      }
      return request({
        url: `${basePath}/${pathIds}`,
        method: 'delete'
      }) as AxiosPromise<unknown>;
    },

    export(query: Record<string, unknown>, fileName: string): Promise<unknown> {
      // 文件名在发出请求前校验，避免后端返回流后才发现下载名无效。
      if (!fileName) {
        throw new ResourceApiValidationError('导出文件名不能为空');
      }
      return download(`${basePath}/export`, query, fileName);
    }
  };
}
