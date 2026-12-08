import type { HynCrudSchema } from '@/components/Hyn/types';
import { normalizeResourcePath } from '@/api/resource';
import { isAdvancedFormFieldType } from '@/components/Hyn/HynCrudPage/constants';

/**
 * 页面编码到 schema 的本地注册表。
 *
 * @remarks
 * `src/views/**\/schema.ts` 由 Vite 自动扫描，业务页面只新增自己的文件，不改这里。
 * 校验失败只影响对应页面；但 eager 模式下 schema 模块在 import 阶段求值，
 * 文件顶层不要写有副作用的初始化代码，否则仍会影响整个 CRUD 路由。
 * 后续换成后端下发时，需要把 `getCrudSchema` 改成异步加载，并补齐 loading、
 * 错误态和版本校验。
 */
const schemaRegistry = new Map<string, HynCrudSchema<any>>();
/** 注册失败原因，按 code 存一份，供页面展示。 */
const schemaErrors = new Map<string, string>();

/** 记录失败原因；同一个键只保留第一条，避免后面的坏文件覆盖真正的错误。 */
function recordSchemaError(key: string, message: string): void {
  if (!schemaErrors.has(key)) {
    schemaErrors.set(key, message);
  }
}

/**
 * 注册一个页面 schema，并在注册阶段完成最基本的合法性校验。
 *
 * @param schema 页面 schema。
 * @param source schema 文件路径，仅用于错误信息定位。
 * @throws schema 缺少 code、rowKey、columns、resource 非法、列 key 重复、字段配置冲突时抛出。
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
    const advancedConfig = 'config' in field ? field.config : undefined;
    if (isAdvancedFormFieldType(field.type)) {
      if (!advancedConfig) {
        throw new Error(`[crud] ${location}${schema.code} 字段 ${field.prop} 的类型 ${field.type} 必须提供 config`);
      }
      if (advancedConfig.type !== field.type) {
        throw new Error(
          `[crud] ${location}${schema.code} 字段 ${field.prop} 的 config.type=${String(advancedConfig.type)} 与字段类型 ${field.type} 不一致`
        );
      }
    }
    if (field.type === 'slot' && 'config' in field) {
      throw new Error(`[crud] ${location}${schema.code} 字段 ${field.prop} 是 slot 字段，不能同时提供 config`);
    }
    if (field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') {
      const hasDict = 'dict' in field && Boolean(field.dict);
      const hasOptions = 'options' in field && Array.isArray(field.options);
      if (hasDict === hasOptions) {
        throw new Error(`[crud] ${location}${schema.code} 字段 ${field.prop} 必须在 dict 和 options 中二选一`);
      }
    }
  });

  const detailProps = new Set<string>();
  (schema.detail?.fields ?? []).forEach(field => {
    if (!field.prop) {
      throw new Error(`[crud] ${location}${schema.code} 存在缺少 prop 的查看字段`);
    }
    if (detailProps.has(field.prop)) {
      throw new Error(`[crud] ${location}${schema.code} 查看字段 prop 重复: ${field.prop}`);
    }
    detailProps.add(field.prop);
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

/** 按页面编码读取注册失败原因；用于页面展示错误态。 */
export function getCrudSchemaError(code?: string | null): string | undefined {
  if (!code) {
    return undefined;
  }
  return schemaErrors.get(code);
}

/** 所有业务页面目录下的 schema 文件，新增页面只需要放一个 default export。 */
const schemaModules = import.meta.glob('../views/**/schema.ts', {
  eager: true
}) as Record<string, { default?: HynCrudSchema<any> }>;

Object.entries(schemaModules).forEach(([path, module]) => {
  try {
    if (!module.default) {
      throw new Error(`${path} 缺少 default export`);
    }
    registerCrudSchema(module.default, path);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = typeof module.default?.code === 'string' ? module.default.code : undefined;
    if (code) {
      recordSchemaError(code, message);
    }
    // 单页配置失败不能拖垮其他 CRUD 页面，错误留在页面上展示。
    console.error(`[crud] ${path} 注册失败: ${message}`);
  }
});
