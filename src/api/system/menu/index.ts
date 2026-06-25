import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { MenuForm, MenuQuery, MenuTreeOption, MenuVO, RoleMenuTree } from './types';

// 查询菜单列表
/**
 * 查询菜单列表。
 *
 * @remarks
 * 查询参数通过 query string 发送，返回结构以当前 API 适配器类型为准。
 */
export const listMenu = (query?: MenuQuery): AxiosPromise<MenuVO[]> => {
  return request({
    url: '/system/menu/list',
    method: 'get',
    params: query
  });
};

// 查询菜单详细
/**
 * 查询菜单详情。
 *
 * @remarks
 * 主键来自列表行、路由参数或选择状态，返回值用于详情展示或编辑回显。
 */
export const getMenu = (menuId: string | number): AxiosPromise<MenuVO> => {
  return request({
    url: '/system/menu/' + menuId,
    method: 'get'
  });
};

// 查询菜单下拉树结构
/**
 * 调用接口接口。
 *
 * @remarks
 * 请求路径和参数保持当前后端契约，前端不在 API 层改写业务语义。
 */
export const treeselect = (): AxiosPromise<MenuTreeOption[]> => {
  return request({
    url: '/system/menu/treeselect',
    method: 'get'
  });
};

// 根据角色ID查询菜单下拉树结构
/**
 * 调用MenuTreeselect接口。
 *
 * @remarks
 * 请求路径和参数保持当前后端契约，前端不在 API 层改写业务语义。
 */
export const roleMenuTreeselect = (roleId: string | number): Promise<RoleMenuTree> => {
  return request({
    url: '/system/menu/roleMenuTreeselect/' + roleId,
    method: 'get'
  });
};

// 新增菜单
/**
 * 新增菜单。
 *
 * @remarks
 * 请求体使用表单对象，字段必须与后端新增接口契约保持一致。
 */
export const addMenu = (data: MenuForm) => {
  return request({
    url: '/system/menu',
    method: 'post',
    data
  });
};

// 修改菜单
/**
 * 修改菜单。
 *
 * @remarks
 * 请求体通常需要包含主键字段，具体校验以后端保存接口为准。
 */
export const updateMenu = (data: MenuForm) => {
  return request({
    url: '/system/menu',
    method: 'put',
    data
  });
};

// 删除菜单
/**
 * 删除菜单。
 *
 * @remarks
 * 支持单个或批量主键的接口由后端决定，页面调用前必须完成二次确认。
 */
export const delMenu = (menuId: string | number) => {
  return request({
    url: '/system/menu/' + menuId,
    method: 'delete'
  });
};
