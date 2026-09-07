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
    customScope: "请输入修改范围(如: sso, workspace, report):",
    subject: "请输入提交描述(如: 8354 扫码偶尔出现报错):",
    body: "请输入详细描述(可选):",
    footer: "请输入要关闭的issue(可选):",
    confirmCommit: "确认提交？(y = 确认, e = 编辑, n = 取消)"
  },
  skipQuestions: ["body", "footer"],
  subjectLimit: 72,
  formatCommit: function (commit) {
    const subject = commit.subject || "";
    const cleaned = stripIssueFromSubject(subject);
    const issue = extractIssue(subject);

    commit.subject = cleaned || subject;

    if (issue) {
      commit.footer = "#" + issue;
    }

    return commit;
  }
};
