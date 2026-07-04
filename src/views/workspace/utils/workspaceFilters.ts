import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import {
  getAppIdKey,
  getCategoryLabel,
  normalizeCategory
} from './applicationPresentation';
import type { WorkspaceCategoryOption } from '../types';

/** 分类筛选的固定文案入口，避免工具函数直接依赖 i18n 实例。 */
interface WorkspaceCategoryLabels {
  all: string;
  uncategorized: string;
}

/**
 * 生成收藏应用 ID 集合，供首页卡片快速判断收藏态。
 */
export function createFavoriteAppIds(apps: UserOAuthAppVO[]): Set<string> {
  return new Set(apps.map(app => getAppIdKey(app)));
}

/**
 * 基于应用清单和系统字典生成分类筛选项。
 */
export function createWorkspaceCategories(
  apps: UserOAuthAppVO[],
  dictOptions: DictDataOption[],
  allCategoryValue: string,
  labels: WorkspaceCategoryLabels
): WorkspaceCategoryOption[] {
  // 先按真实应用列表统计数量，再用系统字典补齐没有应用的分类选项。
  const countMap = apps.reduce<Map<string, number>>((result, app) => {
    const category = normalizeCategory(app.appCategory);
    result.set(category, (result.get(category) ?? 0) + 1);
    return result;
  }, new Map<string, number>());
  const dictOptionsMap = dictOptions.reduce<Map<string, WorkspaceCategoryOption>>((result, item) => {
    const value = normalizeCategory(item.value);
    result.set(value, {
      value,
      label: item.label || value,
      count: countMap.get(value) ?? 0
    });
    return result;
  }, new Map<string, WorkspaceCategoryOption>());
  const extraOptions = Array.from(countMap.entries())
    .filter(([value]) => !dictOptionsMap.has(value))
    .map(([value, count]) => ({
      value,
      // 后端返回了字典外分类时仍展示该分类，空分类统一落到“未分类”文案。
      label: getCategoryLabel(value, dictOptions, labels.uncategorized),
      count
    }));
  return [
    {
      value: allCategoryValue,
      label: labels.all,
      count: apps.length
    },
    ...Array.from(dictOptionsMap.values()),
    ...extraOptions
  ];
}

/**
 * 根据分类筛选首页全部应用列表。
 */
export function filterWorkspaceApplications(apps: UserOAuthAppVO[], activeCategory: string, allCategoryValue: string): UserOAuthAppVO[] {
  return apps.filter(app => {
    const matchesCategory = activeCategory === allCategoryValue || normalizeCategory(app.appCategory) === activeCategory;
    return matchesCategory;
  });
}
