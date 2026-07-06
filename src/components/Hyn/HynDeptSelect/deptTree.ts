import type { DeptTreeVO } from '@/api/system/dept/types';
import { deptTreeSelect } from '@/api/system/user';

let deptTreeCache: DeptTreeVO[] | undefined;
let deptTreeRequest: Promise<DeptTreeVO[]> | undefined;

/**
 * 部门树请求选项。
 */
export interface HynDeptTreeRequestOptions {
  /** 是否返回缓存树的副本；层级树模式需要隔离 Element Plus 内部节点状态。 */
  clone: boolean;
}

/**
 * 从用户管理部门树接口读取部门节点，并在 HynDeptSelect 实例之间共享本次会话缓存。
 *
 * @remarks
 * 平铺模式只读消费部门树，可以直接复用缓存；层级树模式返回副本，避免 Element Plus 树节点内部状态污染共享缓存。
 */
export async function requestHynDeptTreeOptions(options: HynDeptTreeRequestOptions): Promise<DeptTreeVO[]> {
  if (deptTreeCache) {
    return options.clone ? cloneHynDeptTree(deptTreeCache) : deptTreeCache;
  }
  if (!deptTreeRequest) {
    deptTreeRequest = deptTreeSelect()
      .then(response => {
        deptTreeCache = response.data;
        return deptTreeCache;
      })
      .finally(() => {
        deptTreeRequest = undefined;
      });
  }
  const deptTree = await deptTreeRequest;
  return options.clone ? cloneHynDeptTree(deptTree) : deptTree;
}

/**
 * 复制部门树，避免组件本地过滤或 Element Plus 树节点状态污染共享缓存。
 */
export function cloneHynDeptTree(deptList: DeptTreeVO[]): DeptTreeVO[] {
  return deptList.map(dept => ({
    ...dept,
    children: dept.children?.length ? cloneHynDeptTree(dept.children) : []
  }));
}
