export interface HynComponentDocEntry {
  slug: string;
  title: string;
  caption: string;
  category: string;
  order: number;
  status: 'stable' | 'preview' | 'planned';
}

export const hynComponentDocEntries: HynComponentDocEntry[] = [
  {
    slug: 'virtual-tree-table',
    title: 'HynVirtualTreeTable',
    caption: '部门、组织、区域、分类、权限等大树默认方案',
    category: 'Data Display',
    order: 10,
    status: 'stable'
  },
  {
    slug: 'table',
    title: 'HynTable',
    caption: '大数据平铺列表、选择器、日志和审计表',
    category: 'Data Display',
    order: 20,
    status: 'stable'
  },
  {
    slug: 'entity-picker',
    title: 'HynEntityPicker',
    caption: '远程实体选择、虚拟下拉和弹窗表格选择',
    category: 'Data Entry',
    order: 30,
    status: 'preview'
  }
];

/**
 * 根据 slug 查找组件文档元信息，供本地自动路由和文档导航共用。
 */
export const getHynComponentDocEntry = (slug: string): HynComponentDocEntry | undefined => {
  return hynComponentDocEntries.find(entry => entry.slug === slug);
};

/**
 * 按展示顺序返回组件文档清单，避免各页面重复排序。
 */
export const getSortedHynComponentDocEntries = (): HynComponentDocEntry[] => {
  return hynComponentDocEntries.toSorted((left, right) => left.order - right.order);
};
