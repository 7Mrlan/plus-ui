export default {
  // 路由国际化
  route: {
    dashboard: '首页',
    document: '项目文档',
    moreMenu: '更多菜单',
    '首页': '首页',
    '个人中心': '个人中心',
    '系统管理': '系统管理',
    '系统监控': '系统监控',
    '系统工具': '系统工具',
    '用户管理': '用户管理',
    '角色管理': '角色管理',
    '菜单管理': '菜单管理',
    '部门管理': '部门管理',
    '岗位管理': '岗位管理',
    '字典管理': '字典管理',
    '参数设置': '参数设置',
    '通知公告': '通知公告',
    '操作日志': '操作日志',
    '登录日志': '登录日志',
    '在线用户': '在线用户',
    '定时任务': '定时任务',
    '数据监控': '数据监控',
    '服务监控': '服务监控',
    '缓存监控': '缓存监控',
    '缓存列表': '缓存列表',
    '代码生成': '代码生成',
    '表单构建': '表单构建',
    '系统接口': '系统接口',
    '项目官网': '项目官网'
  },
  common: {
    confirm: '确定',
    cancel: '取消',
    close: '关闭',
    refresh: '刷新',
    select: '选择',
    switch: '切换'
  },
  tagsView: {
    refresh: '刷新页面',
    closeCurrent: '关闭当前',
    closeOthers: '关闭其他',
    closeLeft: '关闭左侧',
    closeRight: '关闭右侧',
    closeAll: '全部关闭',
    fullscreen: '全屏显示',
    exitFullscreen: '退出全屏'
  },
  // 登录页面国际化
  login: {
    username: '用户名',
    password: '密码',
    code: '验证码',
    refreshCode: '刷新验证码',
    login: '登 录',
    logging: '登 录 中...',
    rememberPassword: '记住我',
    switchRegisterPage: '立即注册',
    rule: {
      username: {
        required: '请输入您的账号'
      },
      password: {
        required: '请输入您的密码'
      },
      code: {
        required: '请输入验证码'
      }
    },
    social: {
      wechat: '微信登录',
      maxkey: 'MaxKey登录',
      topiam: 'TopIam登录',
      gitee: 'Gitee登录',
      github: 'Github登录'
    }
  },
  // 注册页面国际化
  register: {
    username: '用户名',
    password: '密码',
    confirmPassword: '确认密码',
    register: '注 册',
    registering: '注 册 中...',
    registerSuccess: '恭喜你，您的账号 {username} 注册成功！',
    switchLoginPage: '使用已有账户登录',
    rule: {
      username: {
        required: '请输入您的账号',
        length: '用户账号长度必须介于 {min} 和 {max} 之间'
      },
      password: {
        required: '请输入您的密码',
        length: '用户密码长度必须介于 {min} 和 {max} 之间',
        pattern: '不能包含非法字符：{strings}'
      },
      confirmPassword: {
        required: '请再次输入您的密码',
        equalToPassword: '两次输入的密码不一致'
      }
    }
  },
  // 导航栏国际化
  navbar: {
    full: '全屏',
    language: '语言',
    dashboard: '首页',
    document: '项目文档',
    message: '消息',
    layoutSize: '布局大小',
    layoutSetting: '布局设置',
    personalCenter: '个人中心',
    logout: '退出登录',
    logoutConfirm: '确定注销并退出系统吗？',
    systemTip: '系统提示'
  },
  menuSearch: {
    placeholder: '菜单搜索，支持标题、URL模糊查询',
    resultPrefix: '找到',
    resultSuffix: '个结果',
    emptyPrefix: '未找到',
    emptySuffix: '相关菜单',
    emptyTip: '试试其他关键词或路径'
  },
  language: {
    switchSuccess: '切换语言成功！'
  }
};
