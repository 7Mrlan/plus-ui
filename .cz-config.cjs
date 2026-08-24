const typeKeywordMap = {
  feat: ["新增", "添加", "实现", "增加", "创建", "支持", "接入", "集成", "上线", "按钮", "功能", "页面", "组件"],
  fix: ["修复", "报错", "错误", "异常", "bug", "问题", "偶现", "失败", "崩溃", "白屏", "不生效", "不正确", "crash", "error", "fix"],
  docs: ["文档", "注释", "说明", "readme"],
  refactor: ["重构", "调整", "整理", "优化结构", "重写"],
  perf: ["性能", "缓存", "加载慢", "提速", "节流", "防抖"],
  style: ["格式", "样式", "空格", "缩进", "换行", "对齐"],
  test: ["测试", "用例", "单测"],
  build: ["打包", "构建", "依赖", "编译"],
  chore: ["配置", "脚本", "工具", "环境"]
};

const scopeKeywordMap = {
  sso: ["扫码", "钉钉", "sso", "授权", "oauth", "回调"],
  login: ["登录", "密码", "账号", "验证码"],
  workspace: ["首页", "工作台", "dashboard", "workspace", "面板"],
  app: ["应用", "application", "app", "卡片"],
  router: ["路由", "跳转", "导航", "redirect", "route"],
  menu: ["菜单", "导航", "menu"],
  role: ["角色", "权限", "role", "permission"],
  user: ["用户", "个人", "profile", "user"],
  api: ["接口", "api", "请求", "调用"],
  config: ["配置", "config", "参数"],
  layout: ["布局", "layout", "页脚", "header", "footer"],
  i18n: ["国际化", "i18n", "多语言", "语言包"]
};

function detectType(subject) {
  const lower = subject.toLowerCase();
  let bestMatch = null;
  let bestLen = 0;
  for (const [type, keywords] of Object.entries(typeKeywordMap)) {
    for (const kw of keywords) {
      if (lower.includes(kw) && kw.length > bestLen) {
        bestMatch = type;
        bestLen = kw.length;
      }
    }
  }
  return bestMatch;
}

function detectScope(subject) {
  const lower = subject.toLowerCase();
  let bestMatch = null;
  let bestLen = 0;
  for (const [scope, keywords] of Object.entries(scopeKeywordMap)) {
    for (const kw of keywords) {
      if (lower.includes(kw) && kw.length > bestLen) {
        bestMatch = scope;
        bestLen = kw.length;
      }
    }
  }
  return bestMatch;
}

function extractIssue(subject) {
  const match = subject.match(/(?:#?\s*)?(\d{4,6})/);
  return match ? match[1] : null;
}

function stripIssueFromSubject(subject) {
  return subject.replace(/(?:^|\s)(#?\s*\d{4,6})(?=\s|$)/g, "").trim();
}

module.exports = {
  types: [
    { value: "feat", name: "feat:     新功能" },
    { value: "fix", name: "fix:      修复" },
    { value: "docs", name: "docs:     文档变更" },
    { value: "refactor", name: "refactor: 重构" },
    { value: "chore", name: "chore:    构建过程或辅助工具的变动" },
    { value: "style", name: "style:    代码格式" },
    { value: "perf", name: "perf:     性能优化" },
    { value: "test", name: "test:     增加测试" },
    { value: "build", name: "build:    打包" },
    { value: "revert", name: "revert:   回退" }
  ],
  scopes: [],
  messages: {
    type: "请选择提交类型:",
    customScope: "请输入修改范围(可选,留空自动识别,如:扫码→sso):",
    subject: "请输入提交描述(如: 8354 扫码偶尔出现报错):",
    body: "请输入详细描述(可选):",
    footer: "请输入要关闭的issue(可选):",
    confirmCommit: "确认提交？(y = 确认, e = 编辑, n = 取消)"
  },
  skipQuestions: ["type", "scope", "body", "footer"],
  subjectLimit: 72,
  formatCommit: function (commit) {
    const subject = commit.subject || "";
    const cleaned = stripIssueFromSubject(subject);
    const issue = extractIssue(subject);

    commit.subject = cleaned || subject;
    if (issue) {
      commit.footer = "#" + issue;
    }

    if (!commit.type || commit.type === "feat") {
      const detectedType = detectType(subject);
      if (detectedType) commit.type = detectedType;
    }

    if (!commit.scope || commit.scope === "custom" || commit.scope === "") {
      const detectedScope = detectScope(subject);
      if (detectedScope) commit.scope = detectedScope;
    }

    return commit;
  }
};