import type { LocationQueryRaw, RouteLocationNormalizedLoaded } from 'vue-router';
import type { Ref } from 'vue';
import { ref } from 'vue';
import type { UserQuery } from '@/api/system/user/types';
import {
  appendRouteQueryValue,
  readPositiveRouteQueryNumber,
  readRouteQueryValue,
  userListPageRouteQueryKeys,
  userListRouteQueryKeys,
  type UserListPageRouteQueryKey,
  type UserListRouteQueryKey
} from './userModel';

interface UseUserRouteStateOptions {
  /** 当前路由对象，组合式函数只读取 query，不负责导航。 */
  route: RouteLocationNormalizedLoaded;
  /** 用户列表查询参数，恢复返回状态时会写入筛选、分页和部门条件。 */
  queryParams: Ref<UserQuery>;
  /** 日期范围查询状态，和 `useDateRangeQuery` 共享同一份 ref。 */
  dateRange: Ref<any>;
  /** 同步左侧部门树当前选中节点，避免 query 恢复后树高亮丢失。 */
  setDeptTreeCurrentKey: (key: string | number | undefined) => void;
}

/**
 * 管理用户列表从分配角色页返回时的 query 状态恢复。
 *
 * @remarks
 * 该流程只属于用户管理页面：跳转前把筛选、分页和日期范围塞入路由，返回后只消费一次，防止 keep-alive 激活时重复刷新列表。
 */
export function useUserRouteState(options: UseUserRouteStateOptions) {
  const lastAppliedRouteQuerySignature = ref('');

  /** 读取日期范围，供跳转到分配角色页时恢复用户列表查询条件。 */
  function resolveDateRangeRouteValues(): [string | undefined, string | undefined] {
    const value = options.dateRange.value;
    if (!Array.isArray(value)) {
      return [undefined, undefined];
    }
    return [value[0] ? String(value[0]) : undefined, value[1] ? String(value[1]) : undefined];
  }

  /** 构造跳转到分配角色页时需要随路由携带的用户列表查询态。 */
  function buildAuthRoleReturnQuery(): LocationQueryRaw {
    const filterQuery = userListRouteQueryKeys.reduce<LocationQueryRaw>((query, key: UserListRouteQueryKey) => {
      return appendRouteQueryValue(query, key, options.queryParams.value[key]);
    }, {});
    const pageQuery = userListPageRouteQueryKeys.reduce<LocationQueryRaw>(
      (query, key: UserListPageRouteQueryKey) => {
        return appendRouteQueryValue(query, key, options.queryParams.value[key]);
      },
      filterQuery
    );
    const [beginTime, endTime] = resolveDateRangeRouteValues();
    return appendRouteQueryValue(appendRouteQueryValue(pageQuery, 'beginTime', beginTime), 'endTime', endTime);
  }

  /** 生成稳定签名，避免 keep-alive 激活时重复按同一份 query 刷新列表。 */
  function buildRouteQuerySignature(): string {
    const params = new URLSearchParams();
    [...userListRouteQueryKeys, ...userListPageRouteQueryKeys, 'beginTime', 'endTime'].forEach(key => {
      const value = readRouteQueryValue(options.route.query[key]);
      if (value !== undefined) {
        params.set(key, value);
      }
    });
    return params.toString();
  }

  /** 从分配角色页返回时，按路由 query 恢复用户列表查询态。 */
  function restoreRouteQueryState(): boolean {
    const signature = buildRouteQuerySignature();
    if (!signature || signature === lastAppliedRouteQuerySignature.value) {
      return false;
    }
    userListRouteQueryKeys.forEach((key: UserListRouteQueryKey) => {
      const value = readRouteQueryValue(options.route.query[key]);
      options.queryParams.value[key] = value ?? '';
    });
    options.queryParams.value.pageNum = readPositiveRouteQueryNumber(options.route.query.pageNum) ?? 1;
    options.queryParams.value.pageSize = readPositiveRouteQueryNumber(options.route.query.pageSize) ?? 10;
    options.setDeptTreeCurrentKey(options.queryParams.value.deptId || undefined);
    const beginTime = readRouteQueryValue(options.route.query.beginTime);
    const endTime = readRouteQueryValue(options.route.query.endTime);
    options.dateRange.value = [beginTime ?? '', endTime ?? ''];
    lastAppliedRouteQuerySignature.value = signature;
    return true;
  }

  return {
    buildAuthRoleReturnQuery,
    restoreRouteQueryState
  };
}
