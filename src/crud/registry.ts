import type { HynCrudSchema } from '@/components/Hyn/types';
import { normalizeResourcePath } from '@/api/resource';

/**
 * 页面编码到 schema 的本地注册表。
 *
 * @remarks
 * `src/views/**\/schema.ts` 由 Vite 自动扫描，业务页面只新增自己的文件，不改这里。
 * 后续换成后端下发时，需要把 `getCrudSchema` 改成异步加载，并补齐 loading、
 * 错误态和版本校验。
 */
const schemaRegistry = new Map<string, HynCrudSchema<any>>();

/** 需要传入完整 HYN 字段配置才能渲染的控件类型。 */
const advancedFormFieldTypes = new Set([
  'treeSelect',
  'deptSelect',
  'remoteSelect',
  'iconSelect',
  'editor',
  'imageUpload',
  'fileUpload',
  'filePicker',
  'cron'
]);

/**
 * 注册一个页面 schema，并在注册阶段完成最基本的合法性校验。
 *
 * @param schema 页面 schema。
 * @param source schema 文件路径，仅用于错误信息定位。
 * @throws schema 缺少 code、rowKey、columns、resource 非法、列 key 重复或复杂字段缺少 config 时抛出。
 */
export function registerCrudSchema(schema: HynCrudSchema<any>, source = ''): void {
  const location = source ? `${source}: ` : '';
  if (!schema?.code) {
    throw new Error(`[crud] ${location}schema.code 不能为空`);
  }
  if (schemaRegistry.has(schema.code)) {
    throw new Error(`[crud] ${location}schema.code 重复注册: ${schema.code}`);
  }
  if (!schema.rowKey) {
    throw new Error(`[crud] ${location}${schema.code} 缺少 rowKey`);
  }
  if (!Array.isArray(schema.columns) || schema.columns.length === 0) {
    throw new Error(`[crud] ${location}${schema.code} 缺少 columns`);
  }
  normalizeResourcePath(schema.resource);

  const columnKeys = new Set<string>();
  schema.columns.forEach(column => {
    const columnKey = column.key ?? column.prop;
    if (!column.prop || !columnKey) {
      throw new Error(`[crud] ${location}${schema.code} 存在缺少 prop 的列`);
    }
    if (columnKeys.has(columnKey)) {
      throw new Error(`[crud] ${location}${schema.code} 列 key 重复: ${columnKey}`);
    }
    columnKeys.add(columnKey);
  });

  (schema.search ?? []).forEach(field => {
    if (field.prop === 'pageNum' || field.prop === 'pageSize') {
      throw new Error(`[crud] ${location}${schema.code} 搜索字段不能使用分页保留名: ${field.prop}`);
    }
  });

  const formProps = new Set<string>();
  (schema.form?.fields ?? []).forEach(field => {
    if (!field.prop) {
      throw new Error(`[crud] ${location}${schema.code} 存在缺少 prop 的表单字段`);
    }
    if (formProps.has(field.prop)) {
      throw new Error(`[crud] ${location}${schema.code} 表单字段 prop 重复: ${field.prop}`);
    }
    formProps.add(field.prop);
    if (advancedFormFieldTypes.has(field.type) && !field.config) {
      throw new Error(`[crud] ${location}${schema.code} 字段 ${field.prop} 的类型 ${field.type} 必须提供 config`);
    }
  });

  schemaRegistry.set(schema.code, schema);
}

/** 按页面编码读取 schema；未注册时返回 undefined。 */
export function getCrudSchema(code?: string | null): HynCrudSchema<any> | undefined {
  if (!code) {
    return undefined;
  }
  return schemaRegistry.get(code);
}

/** 所有业务页面目录下的 schema 文件，新增页面只需要放一个 default export。 */
const schemaModules = import.meta.glob('../views/**/schema.ts', {
  eager: true
}) as Record<string, { default?: HynCrudSchema<any> }>;

Object.entries(schemaModules).forEach(([path, module]) => {
  if (!module.default) {
    throw new Error(`[crud] ${path} 缺少 default export`);
  }
  registerCrudSchema(module.default, path);
});
