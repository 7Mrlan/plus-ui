import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { MenuAssignedRole, MenuForm, MenuQuery, MenuTreeOption, MenuVO, RoleAppMenuTree } from './types';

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

/**
 * 查询指定菜单已授权的角色列表。
 *
 * @remarks
 * 删除确认框用返回的角色名称和权限字符解释强制删除的影响；空列表表示当前菜单没有角色关联。
 */
export const getMenuAssignedRoles = (menuId: string | number): AxiosPromise<MenuAssignedRole[]> => {
  return request({
    url: '/system/menu/assignedRoles/' + menuId,
    method: 'get'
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

/**
 * 查询角色可分配的应用菜单树。
 *
 * @remarks
 * 新接口按 apps 分组返回菜单树，调用方需要保持应用分组和菜单权限语义分离。
 */
export const roleAppMenuTreeselect = (roleId: string | number): AxiosPromise<RoleAppMenuTree> => {
  return request({
    url: '/system/menu/roleAppMenuTreeselect/' + roleId,
    method: 'get'
  });
};

/**
 * 导入指定应用下的菜单 Excel 文件。
 *
 * @remarks
 * 该接口不是通用文件上传入口；文件通过 multipart/form-data 的 `file` 字段提交，`appId` 作为路径变量绑定导入目标应用。
 */
export const importMenu = (appId: string | number, data: FormData): AxiosPromise<null> => {
  return request({
    url: '/system/menu/import/' + appId,
    method: 'post',
    data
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
