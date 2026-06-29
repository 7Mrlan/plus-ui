// 与运维远端钩子的 type 白名单保持一致，branch-tree-sync 也会读取这个列表。
const commitTypes = ['feat', 'fix', 'docs', 'refactor', 'chore', 'style', 'perf', 'test', 'build', 'revert'];

export default {
  // 继承标准提交解析规则，只收窄 type 白名单并关闭中文标题大小写校验。
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', commitTypes],
    'subject-case': [0]
  }
};

export { commitTypes };
