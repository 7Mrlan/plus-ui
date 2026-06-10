import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { DbTableForm, DbTableQuery, DbTableVO, GenTableDetailPayload, TableQuery, TableVO } from './types';

export type { GenTableDetailPayload } from './types';

/**
 * 查询已导入的代码生成表定义。
 */
export const listTable = (query: TableQuery): AxiosPromise<PageResult<TableVO>> => {
  return request({
    url: '/tool/gen/list',
    method: 'get',
    params: query
  });
};
/**
 * 查询可导入代码生成器的数据库表。
 */
export const listDbTable = (query: DbTableQuery): AxiosPromise<PageResult<DbTableVO>> => {
  return request({
    url: '/tool/gen/db/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询单表的代码生成元数据和字段配置。
 */
export const getGenTable = (tableId: string | number): AxiosPromise<GenTableDetailPayload> => {
  return request({
    url: '/tool/gen/' + tableId,
    method: 'get'
  });
};

/**
 * 在预览或生成代码前保存代码生成元数据。
 */
export const updateGenTable = (data: DbTableForm): AxiosPromise<unknown> => {
  return request({
    url: '/tool/gen',
    method: 'put',
    data: data
  });
};

/**
 * 将选中的数据库表导入代码生成元数据表。
 */
export const importTable = (data: { tables: string }): AxiosPromise<unknown> => {
  return request({
    url: '/tool/gen/importTable',
    method: 'post',
    params: data
  });
};

/**
 * 预览已导入表对应的生成文件。
 */
export const previewTable = (tableId: string | number) => {
  return request({
    url: '/tool/gen/preview/' + tableId,
    method: 'get'
  });
};

/**
 * 触发带自定义输出路径配置的后端代码生成。
 */
export const genCode = (tableName: string): AxiosPromise<unknown> => {
  return request({
    url: '/tool/gen/genCode/' + tableName,
    method: 'get'
  });
};

/**
 * 删除已导入的代码生成表元数据。
 */
export const delTable = (tableId: string | number | Array<string | number>) => {
  return request({
    url: '/tool/gen/' + tableId,
    method: 'delete'
  });
};

/**
 * 将已导入的代码生成元数据同步为当前数据库表结构。
 */
export const synchDb = (tableName: string) => {
  return request({
    url: '/tool/gen/synchDb/' + tableName,
    method: 'get'
  });
};
