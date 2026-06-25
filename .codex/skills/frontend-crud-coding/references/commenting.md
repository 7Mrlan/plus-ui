# 中文注释工程规范

本文件约束 plus-ui 的 TS/Vue 注释方式。目标不是增加注释数量，而是让人类同事和新窗口 AI 能快速理解字段、契约、边界和失败行为。

## 基本原则

- 注释使用中文，代码标识符、协议名、TSDoc 标签和无法翻译的专有名词保持英文。
- 公共契约使用 TSDoc 风格块注释：`/** ... */`。实现内部的局部原因可使用 `//`。
- 注释解释“代码使用者必须知道的信息”，不复述变量名、类型或语法。
- 不确定的后端字段、枚举、权限、租户、数据范围和兼容返回结构不要猜；记录为 `needs-contract`，等待 Swagger/OpenAPI、真实调用点或用户确认。
- 注释不得掩盖坏命名。遇到只能复述代码的注释，优先改进命名和类型；如果当前任务不允许改行为或命名，则记录问题，不写伪解释。

## 必须注释的对象

- 所有导出函数、组合式函数、store action、API 封装、工具函数。
- 所有公共类型、API `VO` / `Form` / `Query` / `DTO` / `Result` 字段。
- HYN 组件的 props、emits、slots、expose、adapter、composable 返回值和公共字段配置。
- 复杂本地辅助函数，尤其是会影响请求、缓存、权限、路由、虚拟列表、选择状态、错误处理和兼容返回结构的函数。
- 生成模板输出的公共声明，避免未来代码生成继续制造弱注释。

## 注释应包含的信息

- 字段：业务含义、来源契约、展示或提交方向、枚举/字典、空值语义、大小写原因、兼容结构、权限/缓存/路由副作用。
- 函数：适用场景、入参特殊要求、返回值包装形态、副作用、失败行为、不能替代的边界。
- 复杂逻辑：为什么这么做、不变量、被保护的用户体验或框架限制。
- HYN 公共类型：谁能使用、谁不能使用、是否属于内部实现、和 Element Plus 原能力的对应关系。

## 合格示例

```ts
/**
 * 用户授权应用列表查询参数。
 *
 * @remarks
 * 后端 RuoYi.Net 契约使用 PascalCase 字段，不能改成 camelCase，否则网关无法绑定筛选条件。
 */
export interface UserOAuthAppQuery extends PageQuery {
  /** 应用主键，来源于 OAuth 应用表。 */
  AppId?: string | number;
}
```

```ts
/**
 * 静默加载当前用户资料。
 *
 * @remarks
 * 登录页用它校验浏览器残留 token。401 会由请求层标记为已处理，不弹出重新登录确认框。
 */
export function getInfoSilently(): AxiosPromise<UserInfo> {
  // ...
}
```

## 不合格示例

```ts
/** 查询列表 */
export function listUser(query: UserQuery) {}

/** 请求参数 */
query: UserQuery;

/**
 * @param data
 * @returns {*}
 */
export const addUser = (data: UserForm) => {};
```

这些注释没有解释业务契约、返回形态、失败行为或字段语义，会让 AI 误以为信息已经充分。

## TSDoc 标签约定

- `@remarks`：补充业务约束、兼容原因、不能误用的边界。
- `@param`：只在参数含义不明显、存在格式/空值/副作用要求时使用。
- `@returns`：只在返回结构、包装层或空值语义不明显时使用。
- `@throws`：函数会主动抛出特定错误，且调用方需要处理时使用。
- `@deprecated`：保留兼容入口但禁止新代码继续使用时使用，并写明替代方案。
- `@defaultValue`：公共 prop 或配置项存在业务默认值时使用。
- `@see`：指向 Swagger/OpenAPI、HYN 文档页或项目 reference。

## AI Coding 流程

1. 改 TS/Vue/API/types/HYN 前先读本文件。
2. 先读真实代码和接口契约，再写注释；不要根据字段名脑补。
3. 每次新增或修改导出符号、公共类型、API 字段时，同步补注释。
4. 批量补注释按目录或公共边界分批提交 diff，不混入业务逻辑。
5. 运行 `pnpm comment:audit -- --scope <path>` 查看缺注释、弱注释和需要契约确认的候选项。

## 审计分类

- `missing`：必注对象缺少中文 TSDoc。
- `weak`：注释存在但只是复述名称、过短、含 `@param data` / `@returns {*} ` 等低信息模板。
- `needs-contract`：字段或函数涉及后端契约、权限、状态、租户、数据范围、兼容结构，但缺少可确认说明。

## 权威依据

- Google TypeScript Style Guide：注释应提供代码本身不能表达的信息，避免显而易见的复述。https://google.github.io/styleguide/tsguide.html
- TSDoc：为 TypeScript 文档注释提供统一语法和工具生态。https://tsdoc.org/pages/intro/using_tsdoc/
- TypeScript JSDoc Reference：编辑器和工具可消费 JSDoc/TSDoc 信息。https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html
- TypeScript `removeComments`：编译输出可剥离注释；本项目已启用。https://www.typescriptlang.org/tsconfig/#removeComments
- OpenAI Codex AGENTS.md：项目级指令应短小，细则放入仓库 reference。https://developers.openai.com/codex/guides/agents-md
- Diataxis：文档按 reference、how-to、explanation 等职责分层，避免重复堆叠。https://docs.divio.com/documentation-system/
