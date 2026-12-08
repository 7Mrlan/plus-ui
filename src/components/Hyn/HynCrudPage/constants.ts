/**
 * 通用 CRUD 页面的共享常量。
 *
 * @remarks
 * 注册表和渲染器共用同一份复杂控件清单，避免新增控件类型时只改一处。
 */
export const HYN_CRUD_ADVANCED_FIELD_TYPES = [
  'treeSelect',
  'deptSelect',
  'remoteSelect',
  'iconSelect',
  'editor',
  'imageUpload',
  'fileUpload',
  'filePicker',
  'cron'
] as const;

/** 必须提供完整 HYN 字段配置的控件类型。 */
export type HynCrudAdvancedFieldType = (typeof HYN_CRUD_ADVANCED_FIELD_TYPES)[number];

/** 判断字段类型是否需要完整 HYN 字段配置。 */
export function isAdvancedFormFieldType(type: string): type is HynCrudAdvancedFieldType {
  return (HYN_CRUD_ADVANCED_FIELD_TYPES as readonly string[]).includes(type);
}

/** 表格单元格插槽前缀。 */
export const HYN_CRUD_CELL_SLOT_PREFIX = 'cell:';

/** 表单字段插槽前缀。 */
export const HYN_CRUD_FIELD_SLOT_PREFIX = 'field:';
