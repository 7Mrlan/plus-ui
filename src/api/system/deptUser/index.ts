import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { DeptAdminReplacePayload, DeptUserVO } from './types';

/**
 * 查询指定部门的管理员关系列表。
 *
 * @remarks
 * 接口只返回关系字段，页面需要按 userId 额外加载用户详情用于标签回显。
 */
export const listDeptUsers = (deptId: string | number): AxiosPromise<DeptUserVO[]> => {
  return request({
    url: '/system/deptUser/list/' + deptId,
    method: 'get'
  });
};

/**
 * 替换指定部门的管理员最终集合。
 *
 * @remarks
 * 对应后端 `PUT /system/deptUser`：已有管理员跳过、新增管理员插入、userIds 集合外管理员删除。
 */
export const replaceDeptAdmins = (data: DeptAdminReplacePayload): AxiosPromise<number> => {
  return request({
    url: '/system/deptUser',
    method: 'put',
    data: data
  });
};
