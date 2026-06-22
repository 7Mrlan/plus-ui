# 登录页钉钉专项参考

本文细化 `important.md`，供后续登录页、域账户登录、钉钉扫码与绑定改造参考。

## 设计与响应式

- 视觉资源默认位于 `src/assets/login`。
- 登录页、扫码页、绑定页、绑定成功页的主视觉以设计图为准。
- 设计图里出现企业微信入口时，本项目仍只保留域账户登录和钉钉登录/绑定。
- 域账户登录标题不保留右侧下拉箭头。
- 正确缩放基线来自已确认的若依式全屏布局：外层全屏居中，内容壳使用最大宽度布局，并通过桌面和移动断点折叠。
- 禁止恢复失败版本里的 fixed 1920 画布、全局 `transform: scale` 或新的舞台缩放体系。

## 钉钉扫码参考

历史参考仓库：`D:\code\collectiveoauth`

只允许参考功能信息：

- `wwwroot/lib/js/ddlogin.js` 暴露 `window.DTFrameLogin(container, options, success, error)`。
- 真实二维码由 `DTFrameLogin` 向钉钉授权页创建 iframe 后生成。
- `Content/oauth-logo/dingtalk.png` 只是钉钉平台 logo，不能当作扫码二维码资源。
- 钉钉 iframe 参数包括 `client_id`、`redirect_uri`、`response_type=code`、`scope=openid`、`state`、`prompt`。

禁止复制：

- `collectiveoauth` 的 Bootstrap 页面样式。
- 多平台第三方登录集合页。
- 调试日志面板、调试按钮、接口测试区等演示 UI。

## OAuth2 接口契约

- 前端请求不要硬编码内网后端地址；通过 `.env.development` 的 `VITE_APP_BASE_API` 与 Vite proxy 访问后端。
- 钉钉二维码配置：`GET /oauth2/clientId?authSource=DINGTALK_OAUTH2`，响应体包含 `clientId` 与 `redirectUri`。
- 钉钉扫码登录：`POST /oauth2/dingtalk/oauth2/login`，请求体为 `{ authCode, appId? }`。
- 绑定查询：`GET /oauth2/dingtalk/binding?dingtalkUserId=...`。扫码登录成功后先查询绑定状态。
- 钉钉绑定：`POST /oauth2/dingtalk/bind`，请求体为 `{ dingTalkUserId, dingTalkUsername, adUsername, adPassword }`。
- 后端没有返回 RuoYi 兼容系统 token 时，前端不得伪造登录，不得自动进入系统。

## 实现边界

- OAuth 接口与响应归一化集中在 `src/api/oauth/*`；页面组件只消费阶段状态和归一化结果。
- 钉钉 iframe 全局类型应放在独立 `.d.ts`。
- 脚本加载应是独立工具函数。
- 不允许把登录页写成超大单文件。
- 不允许在页面里散落接口路径和响应解析。
- 不允许恢复企业微信等非本专项登录入口。

## 观测样例

以下是历史扫码样例，只能辅助推导字段含义，不能当作完整后端契约：

```json
{
  "code": 2000,
  "msg": null,
  "data": {
    "uuid": "kuTwiPwku29rqDGlx4erOXgiEiE",
    "username": "兰文星",
    "nickname": "兰文星",
    "source": "DINGTALK_OAUTH2",
    "token": {
      "accessToken": null,
      "openId": "zXA2LMolI2KaCIGPEiPzSOQiEiE",
      "accessCode": "0b60bf48d6ce3f4688bd0a10c72aa9f6",
      "unionId": "kuTwiPwku29rqDGlx4erOXgiEiE"
    }
  }
}
```
