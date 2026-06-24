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
    slug: 'table',
    title: 'HynTable',
    caption: '普通分页 CRUD 默认表格，统一列配置、tooltip 和操作列',
    category: 'Data Display',
    order: 10,
    status: 'stable'
  },
  {
    slug: 'form',
    title: 'HynForm',
    caption: '项目标准表单协议，统一 label、字段栅格、控件宽度和内部对齐',
    category: 'Data Entry',
    order: 18,
    status: 'stable'
  },
  {
    slug: 'dialog',
    title: 'HynDialog',
    caption: '普通新增、编辑、详情弹窗默认入口，底层复用 el-dialog',
    category: 'Feedback',
    order: 20,
    status: 'stable'
  },
  {
    slug: 'cron-expression',
    title: 'HynCronExpression',
    caption: 'Quartz Cron 表达式字段组件，表单内轻量输入，生成器和解析库按需加载',
    category: 'Data Entry',
    order: 22,
    status: 'stable'
  },
  {
    slug: 'table-dialog',
    title: 'HynTableDialog',
    caption: '筛选、批量操作、表格和分页组成的日志/审计/授权弹窗',
    category: 'Feedback',
    order: 25,
    status: 'stable'
  },
  {
    slug: 'virtual-table',
    title: 'HynVirtualTable',
    caption: '大数据平铺列表、授权弹窗、日志和审计表',
    category: 'Data Display',
    order: 30,
    status: 'stable'
  },
  {
    slug: 'virtual-tree-table',
    title: 'HynVirtualTreeTable',
    caption: '部门、组织、区域、分类、权限等大树默认方案',
    category: 'Data Display',
    order: 40,
    status: 'stable'
  },
  {
    slug: 'entity-picker',
    title: 'HynRemoteSelect / HynEntityPicker',
    caption: '表单内远程实体选择和弹窗表格跨页选择',
    category: 'Data Entry',
    order: 50,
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
