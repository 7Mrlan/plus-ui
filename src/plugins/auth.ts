import { useUserStore } from '@/store/modules/user';

/**
 * 判断当前用户是否拥有指定权限或通配权限。
 */
const authPermission = (permission: string): boolean => {
  const all_permission = '*:*:*';
  const permissions: string[] = useUserStore().permissions;
  if (permission && permission.length > 0) {
    return permissions.some(v => {
      return all_permission === v || v === permission;
    });
  } else {
    return false;
  }
};

/**
 * 判断当前用户是否拥有指定角色或超级管理员角色。
 */
const authRole = (role: string): boolean => {
  const super_admin = 'admin';
  const roles = useUserStore().roles;
  if (role && role.length > 0) {
    return roles.some(v => {
      return super_admin === v || v === role;
    });
  } else {
    return false;
  }
};

export default {
  // 校验单个必需权限。
  hasPermi(permission: string): boolean {
    return authPermission(permission);
  },
  // 校验是否拥有任一必需权限。
  hasPermiOr(permissions: string[]): boolean {
    return permissions.some(item => {
      return authPermission(item);
    });
  },
  // 校验是否拥有全部必需权限。
  hasPermiAnd(permissions: string[]): boolean {
    return permissions.every(item => {
      return authPermission(item);
    });
  },
  // 校验单个必需角色。
  hasRole(role: string): boolean {
    return authRole(role);
  },
  // 校验是否拥有任一必需角色。
  hasRoleOr(roles: string[]): boolean {
    return roles.some(item => {
      return authRole(item);
    });
  },
  // 校验是否拥有全部必需角色。
  hasRoleAnd(roles: string[]): boolean {
    return roles.every(item => {
      return authRole(item);
    });
  }
};
