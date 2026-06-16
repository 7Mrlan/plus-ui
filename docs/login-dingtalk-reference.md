# 登录页钉钉专项参考

本文是 `D:\code\plus-ui\important.md` 的专项细化文档，供后续登录页、域账户登录、钉钉扫码与绑定改造继续参考。

## 当前执行状态

- 当前前端分支：`codex/login-special-test-20260615`
- 前端入口：`http://localhost/login`
- 后端来源：`.env.development` 的 `VITE_APP_BASE_URL = http://10.6.94.34:8443`，由后端同事本地服务提供。
- 本专项不启动、不同步、不管理后端、MySQL、Redis；只运行前端 Vite 服务和前端验证命令。

## 设计图与取舍原则

- 视觉源文件固定在 `D:\code\plus-ui\src\assets\login`。
- 登录页、扫码页、绑定页、绑定成功页的主视觉以设计图为准。
- 设计图里出现企业微信入口，但本专项只保留域账户登录和钉钉登录/绑定，所以企业微信入口必须隐藏。
- 域账户登录标题不保留右侧下拉箭头。
- 若视觉还原与缩放兼容冲突，优先保留已确认的缩放兼容逻辑，并暂停说明冲突点。

## 缩放与响应式基线

- 正确基线来自 `438a0469749d6da4ae141db866b4c04192addaec` 树中的 `src/views/login.vue`。
- 该基线的核心是：外层全屏 `flex` 居中、内容壳使用最大宽度 `grid`、通过 `960px` 和 `640px` 断点折叠。
- 禁止使用失败钉钉版本里的 fixed 1920 画布、全局 `transform: scale` 或新的舞台缩放体系。

## Design From Image 状态

- `.env.development` 已存在 `DESIGN_OPENAI_API_KEY`。
- `DESIGN_OPENAI_BASE_URL` 已按工具要求校准为 `https://api.zhongzhuan.pro/v1`。
- 本地提取器请求 `https://api.zhongzhuan.pro/v1/responses` 连续返回 `503 Service temporarily unavailable`。
- 因此当前阶段采用人工视觉解析设计图；这不是缺少 key，也不能声称已经生成可用 `design.json`。

## collectiveoauth 可用参考

本地参考仓库：`D:\code\collectiveoauth`

只允许参考以下功能信息：

- `wwwroot/lib/js/ddlogin.js` 暴露 `window.DTFrameLogin(container, options, success, error)`。
- `collectiveoauth` 没有可复用的静态钉钉二维码图片；真实二维码由 `DTFrameLogin` 向 `login.dingtalk.com/oauth2/auth?iframe=true` 创建 iframe 后生成。
- `Content/oauth-logo/dingtalk.png` 只是钉钉平台 logo，不能当作扫码二维码资源。
- 钉钉 iframe 参数包括 `client_id`、`redirect_uri`、`response_type=code`、`scope=openid`、`state`、`prompt`。
- 当前后端已确认 `GET /oauth2/clientId?authSource=DINGTALK_SCAN` 返回裸 JSON：`clientId` 和 `redirectUri`。
- 扫码成功后前端从回调结果里读取 `authCode`，再提交到登录接口。
- `DINGTALK_OAUTH2` 是 `collectiveoauth` 旧参考值；当前 plus-ui 对接 Swagger 时统一使用 `DINGTALK_SCAN`。
- `collectiveoauth` 旧接口名称包括 `POST /OAuth2/DingTalkOAuth2Login`、`POST /OAuth2/ADLogin`、`POST /OAuth2/BindDingTalkAD`、`GET /OAuth2/GetDingTalkBinding`、`POST /OAuth2/UnbindDingTalkAD`，只作为 historical reference。

## 当前 OAuth2 Swagger 契约

- Swagger/OpenAPI：`http://10.6.94.34:8443/swagger/OAuth2/swagger.json`。
- 前端开发代理：`.env.development` 的 `VITE_APP_BASE_API = /dev-api` 转发到 `VITE_APP_BASE_URL = http://10.6.94.34:8443`；代码中不要硬编码内网后端地址。
- 二维码配置：`GET /oauth2/clientId?authSource=DINGTALK_SCAN`。2026-06-16 实测完整地址返回 `200`，响应体包含 `clientId` 与 `redirectUri`。
- 扫码登录：`POST /oauth2/dingtalk/oauth2/login`，请求体为 `{ authCode, appId? }`，当前前端默认只发送 `authCode`。
- AD 登录：`POST /oauth2/ad/login`，请求体为 `{ username, password }`。绑定成功后前端使用同一组 AD 凭据登录，必须从明确 token 字段读取系统 token。
- 钉钉绑定：`POST /oauth2/dingtalk/bind`，请求体严格为 `{ dingTalkUserId, dingTalkUsername, adUsername, adPassword }`。
- 绑定查询与解绑：`GET /oauth2/dingtalk/binding?dingtalkUserId=...`、`POST /oauth2/dingtalk/unbind`，当前登录流程暂不调用。

禁止参考或复制以下内容：

- collectiveoauth 的 Bootstrap 页面样式。
- 多平台第三方登录集合页。
- 调试日志面板、调试按钮、接口测试区等演示项目 UI。

## 失败版本经验

历史提交 `9fe58b5 checkpoint login ding talk redesign` 是失败改造版本，只能作为反例和少量类型/API 命名参考。

可借鉴点：

- OAuth 接口与类型应该集中到独立 adapter。
- 钉钉 iframe 全局类型应放在独立 `.d.ts`。
- 脚本加载应该是独立工具函数。

禁用点：

- 不允许把登录页写成近 2000 行单文件。
- 不允许在页面里散落接口路径和响应解析。
- 不允许复制失败版本的固定舞台缩放方案。
- 不允许恢复企业微信等非本专项登录入口。

## 接口实现约束

- dev fixture 只能通过明确的开发联调按钮触发，不能作为生产静默 fallback。
- OAuth 接口与响应归一化集中在 `src/api/oauth/*`，页面组件只消费阶段状态和归一化结果。
- 后端没有返回 RuoYi 兼容系统 token 时，前端不得伪造登录，不得自动进入系统。
