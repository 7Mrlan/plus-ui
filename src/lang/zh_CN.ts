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
  },
  quartzCron: {
    title: '生成 Cron 表达式',
    expression: 'Cron 表达式',
    placeholder: '请输入 Quartz Cron 表达式',
    visualTitle: '可视化配置',
    summaryTitle: '表达式说明',
    generatedExpression: '生成结果',
    nextRuns: '最近 5 次执行时间',
    invalidExpression: 'Cron 表达式无效',
    rawModeTitle: '原始表达式模式',
    rawModeMessage: '当前表达式包含可视化面板暂不支持的 Quartz 写法，可以继续手动编辑并保存校验。',
    previewUnavailable: '当前表达式已校验通过，但前端无法计算最近执行时间。',
    highFrequencyWarning: '当前表达式最近触发间隔不超过 1 分钟，请确认任务执行耗时和调度压力。',
    actions: {
      confirm: '保存',
      cancel: '关闭',
      generate: '生成 / Generate',
      copy: '复制表达式',
      copied: '表达式已复制',
      copyFailed: '复制表达式失败'
    },
    tabs: {
      second: '秒',
      minute: '分',
      hour: '时',
      day: '天',
      month: '月',
      year: '年',
      configured: '已参与表达式'
    },
    units: {
      second: '秒',
      minute: '分钟',
      hour: '小时',
      secondShort: '秒',
      minuteShort: '分',
      hourPoint: '点',
      month: '月',
      year: '年'
    },
    picker: {
      placeholder: '请选择',
      selectedCount: '已选 {count} 项',
      clear: '清空'
    },
    simple: {
      notSpecifiedYear: '不指定年份',
      every: '每{unit}',
      intervalLabel: '按间隔执行',
      intervalPrefix: '每隔',
      intervalStepSuffix: '{unit}执行',
      intervalStartPrefix: '从第',
      intervalStartSuffix: '{unit}开始',
      specific: '指定{unit}（可多选）',
      rangeLabel: '指定范围',
      rangePrefix: '从第',
      rangeMiddle: '到第',
      rangeSuffix: '{unit}',
      fieldNames: {
        second: '秒',
        minute: '分钟',
        hour: '小时',
        month: '月份',
        year: '年份'
      },
      startUnits: {
        second: '秒',
        minute: '分钟',
        hour: '点',
        month: '月',
        year: '年'
      },
      intervalUnits: {
        second: '秒',
        minute: '分钟',
        hour: '小时',
        month: '个月',
        year: '年'
      },
      everyTitles: {
        second: '每秒',
        minute: '每分钟',
        hour: '每小时',
        month: '每月',
        year: '每年'
      },
      controls: {
        interval: '间隔',
        intervalStart: '起始{unit}',
        rangeStart: '起始{unit}',
        rangeEnd: '结束{unit}'
      },
      descriptions: {
        every: '使用该字段的全部可用值',
        notSpecifiedYear: '不输出年份字段，长期生效',
        specific: '选择一个或多个固定值',
        range: '按起始值和结束值组成闭区间',
        second: {
          interval: '每隔指定秒数执行，从指定秒开始'
        },
        minute: {
          interval: '每隔指定分钟执行，从指定分钟开始'
        },
        hour: {
          interval: '每隔指定小时执行，从指定整点开始'
        },
        month: {
          interval: '每隔指定月份执行，从指定月份开始'
        },
        year: {
          interval: '每隔指定年份执行，从指定年份开始'
        }
      }
    },
    day: {
      dateGroup: '日期规则',
      weekGroup: '星期规则',
      weekHint: 'Quartz 星期编号：1=周日，2=周一，3=周二，4=周三，5=周四，6=周五，7=周六。',
      every: '每一天',
      notSpecified: '不指定日字段，按周字段每天执行',
      dayIntervalLabel: '按日期间隔',
      dayIntervalPrefix: '每隔',
      dayIntervalStepSuffix: '天执行',
      dayIntervalStartPrefix: '从第',
      dayIntervalStartSuffix: '天开始',
      specificDay: '指定日期（可多选）',
      dayLabel: '{day} 日',
      dayRangePrefix: '日期从',
      dayRangeMiddle: '到',
      dayRangeSuffix: '日',
      lastDay: '本月最后一天',
      lastWorkDay: '本月最后一个工作日',
      nearestWorkDayLabel: '最近工作日',
      nearestWorkDayPrefix: '最接近本月第',
      nearestWorkDaySuffix: '日的工作日',
      specificWeek: '指定星期几（可多选）',
      weekIntervalLabel: '按星期编号间隔（高级）',
      weekIntervalPrefix: '从',
      weekIntervalMiddle: '开始，每隔',
      weekIntervalSuffix: '个星期值执行',
      weekRangePrefix: '星期从',
      weekRangeMiddle: '到',
      lastSpecificWeekLabel: '本月最后一个星期',
      lastSpecificWeekPrefix: '本月最后一个',
      nthWeekLabel: '本月第 N 个星期',
      nthWeekPrefix: '本月第',
      nthWeekMiddle: '个',
      controls: {
        interval: '间隔',
        startDay: '起始日期',
        nearestDay: '日期',
        startWeek: '起始星期',
        weekday: '星期',
        nth: '第几个'
      },
      units: {
        day: '天',
        dayOfMonth: '日',
        weekIndex: '个星期编号',
        ordinal: '个'
      },
      descriptions: {
        every: '每天执行，不限制日期',
        lastDay: '每月最后一天执行',
        lastWorkDay: '每月最后一个工作日执行',
        dayInterval: '每隔指定天数，从本月指定日期开始',
        daySpecific: '选择每月固定日期',
        nearestWorkDay: '匹配最接近指定日期的工作日',
        weekSpecific: '选择固定星期几执行',
        weekInterval: 'Quartz 高级写法，按星期编号步进',
        lastSpecificWeek: '匹配本月最后一个指定星期',
        nthWeek: '匹配本月第 N 个指定星期'
      }
    },
    month: {
      monthLabel: '{month} 月'
    },
    year: {
      yearLabel: '{year} 年'
    },
    week: {
      sunday: '1 - 周日',
      monday: '2 - 周一',
      tuesday: '3 - 周二',
      wednesday: '4 - 周三',
      thursday: '5 - 周四',
      friday: '6 - 周五',
      saturday: '7 - 周六'
    },
    summary: {
      zh: '中文：',
      en: 'English: '
    }
  }
};
