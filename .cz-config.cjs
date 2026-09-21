/** 三位 Issue 编号只在描述开头作为独立 token 识别，避免正文普通数字触发自动关联。 */
const leadingThreeDigitIssuePattern = /^\s*#?\s*(\d{3})(?=\s|$)/;

/** 提取 CZ 描述中的 Issue 编号；三位编号接受开头前缀，4–6 位保留旧匹配规则。 */
function extractIssue(subject) {
  const leadingShortIssue = subject.match(leadingThreeDigitIssuePattern);
  if (leadingShortIssue) {
    return leadingShortIssue[1];
  }
  const match = subject.match(/(?:#?\s*)?(\d{4,6})/);
  return match ? match[1] : null;
}

/** 从描述中移除可自动关联的独立编号，保留实际变更描述作为主题正文。 */
function stripIssueFromSubject(subject) {
  const withShortIssueRemoved = subject.replace(leadingThreeDigitIssuePattern, "");
  return withShortIssueRemoved.replace(/(?:^|\s)(#?\s*\d{4,6})(?=\s|$)/g, "").trim();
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
    // 明示编号可在描述开头输入，避免三位真实 Issue 号被当作普通标题文字。
    subject: "请输入提交描述(可在开头填写3-6位真实Issue编号):",
    body: "请输入详细描述(可选):",
    footer: "请输入要关闭的issue(可选):",
    confirmCommit: "确认提交？(y = 确认, e = 编辑, n = 取消)"
  },
  skipQuestions: ["body", "footer"],
  subjectLimit: 72,
  /**
   * 规范 CZ 标题并保留 Issue 关闭脚注。
   *
   * @param {object} commit CZ 解析出的提交字段。
   * @returns {object} 保留原字段、补齐 Issue 标题后缀和关闭脚注的新提交对象。
   */
  formatCommit: function (commit) {
    const subject = commit.subject || "";
    const cleaned = stripIssueFromSubject(subject);
    const issue = extractIssue(subject);
    const commitSubject = cleaned || subject;
    const issueSuffix = issue ? "(#" + issue + ")" : "";
    const subjectWithIssue =
      issue && commitSubject && !commitSubject.endsWith(issueSuffix)
        ? commitSubject + ' ' + issueSuffix
        : commitSubject;

    return {
      ...commit,
      subject: subjectWithIssue,
      ...(issue ? { footer: "#" + issue } : {})
    };
  }
};
