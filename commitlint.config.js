// 提交 type 白名单必须与运维远端钩子保持一致，branch-tree-sync 也会读取这个列表生成同步提交。
const commitTypes = [
  'feat', // 新功能 feature
  'fix', // 修复 bug
  'docs', // 文档注释
  'refactor', // 重构：既不新增功能，也不是修复 bug
  'chore', // 构建过程、辅助工具、仓库维护等杂项变动
  'style', // 代码格式：不影响代码运行的变动
  'perf', // 性能优化
  'test', // 增加或调整测试
  'build', // 打包、构建系统或依赖变更
  'revert' // 回退提交
];

export default {
  // 继承标准提交解析规则，只覆盖本项目与运维一致的校验项。
  extends: ['@commitlint/config-conventional'],
  rules: {
    // type-enum 要求提交信息必须以白名单 type 开头，不符合时本地 commit-msg 钩子会拒绝提交。
    'type-enum': [2, 'always', commitTypes],
    // subject-case 关闭标题大小写校验，避免中文提交标题被英文大小写规则误伤。
    'subject-case': [0]
  }
};

export { commitTypes };
