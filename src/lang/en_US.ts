export default {
  // 路由国际化
  route: {
    dashboard: 'Dashboard',
    document: 'Document',
    moreMenu: 'More',
    '首页': 'Home',
    '个人中心': 'Profile',
    '系统管理': 'System',
    '系统监控': 'Monitor',
    '系统工具': 'Tools',
    '用户管理': 'Users',
    '角色管理': 'Roles',
    '菜单管理': 'Menus',
    '部门管理': 'Departments',
    '岗位管理': 'Posts',
    '字典管理': 'Dictionaries',
    '参数设置': 'Config',
    '通知公告': 'Notices',
    '操作日志': 'Operation Logs',
    '登录日志': 'Login Logs',
    '在线用户': 'Online Users',
    '定时任务': 'Jobs',
    '数据监控': 'Druid',
    '服务监控': 'Server',
    '缓存监控': 'Cache',
    '缓存列表': 'Cache List',
    '代码生成': 'Code Generator',
    '表单构建': 'Form Builder',
    '系统接口': 'API Docs',
    '项目官网': 'Project Website'
  },
  common: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    close: 'Close',
    refresh: 'Refresh',
    select: 'Select',
    switch: 'Switch'
  },
  tagsView: {
    refresh: 'Refresh Page',
    closeCurrent: 'Close Current',
    closeOthers: 'Close Others',
    closeLeft: 'Close Left',
    closeRight: 'Close Right',
    closeAll: 'Close All',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen'
  },
  // 登录页面国际化
  login: {
    username: 'Username',
    password: 'Password',
    code: 'Captcha',
    refreshCode: 'Refresh captcha',
    login: 'Login',
    logging: 'Logging...',
    rememberPassword: 'Remember me',
    switchRegisterPage: 'Sign up now',
    rule: {
      username: {
        required: 'Please enter your account'
      },
      password: {
        required: 'Please enter your password'
      },
      code: {
        required: 'Please enter captcha'
      }
    },
    social: {
      wechat: 'Wechat Login',
      maxkey: 'MaxKey Login',
      topiam: 'TopIam Login',
      gitee: 'Gitee Login',
      github: 'Github Login'
    }
  },
  // 注册页面国际化
  register: {
    username: 'Username',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    register: 'Register',
    registering: 'Registering...',
    registerSuccess: 'Congratulations, your {username} account has been registered!',
    switchLoginPage: 'Log in with an existing account',
    rule: {
      username: {
        required: 'Please enter your account',
        length: 'The length of the user account must be between {min} and {max}'
      },
      password: {
        required: 'Please enter your password',
        length: 'The user password must be between {min} and {max} in length',
        pattern: "Can't contain illegal characters: {strings}"
      },
      confirmPassword: {
        required: 'Please enter your password again',
        equalToPassword: 'The password entered twice is inconsistent'
      }
    }
  },
  // 导航栏国际化
  navbar: {
    full: 'Full Screen',
    language: 'Language',
    dashboard: 'Dashboard',
    document: 'Document',
    message: 'Message',
    layoutSize: 'Layout Size',
    layoutSetting: 'Layout Setting',
    personalCenter: 'Personal Center',
    logout: 'Logout',
    logoutConfirm: 'Are you sure you want to log out?',
    systemTip: 'System Tip'
  },
  menuSearch: {
    placeholder: 'Search menus by title or URL',
    resultPrefix: 'Found',
    resultSuffix: 'results',
    emptyPrefix: 'No menus found for',
    emptySuffix: 'keyword',
    emptyTip: 'Try another keyword or path'
  },
  language: {
    switchSuccess: 'Switch language successful!'
  },
  quartzCron: {
    title: 'Generate Cron Expression',
    expression: 'Cron Expression',
    placeholder: 'Please enter a Quartz Cron expression',
    visualTitle: 'Visual Builder',
    summaryTitle: 'Expression Description',
    generatedExpression: 'Generated Result',
    nextRuns: 'Next 5 Runs',
    invalidExpression: 'Invalid Cron expression',
    rawModeTitle: 'Raw Expression Mode',
    rawModeMessage: 'The current expression contains Quartz syntax that the visual panel cannot edit safely. You can keep editing and validating it manually.',
    previewUnavailable: 'The expression passed validation, but the frontend cannot calculate upcoming run times for it.',
    actions: {
      confirm: 'Save',
      cancel: 'Close'
    },
    tabs: {
      second: 'Second',
      minute: 'Minute',
      hour: 'Hour',
      day: 'Day',
      month: 'Month',
      year: 'Year'
    },
    units: {
      second: 'second',
      minute: 'minute',
      hour: 'hour',
      month: 'month',
      year: 'year'
    },
    simple: {
      notSpecifiedYear: 'Do not specify year',
      every: 'Every {unit}',
      intervalPrefix: 'Every',
      intervalMiddle: '{unit}, starting from',
      intervalSuffix: '{unit}',
      specific: 'Specific {unit}s',
      rangePrefix: 'From',
      rangeMiddle: 'to'
    },
    day: {
      weekHint: 'Quartz weekday numbers: 1=Sunday, 2=Monday, 3=Tuesday, 4=Wednesday, 5=Thursday, 6=Friday, 7=Saturday.',
      every: 'Every day',
      notSpecified: 'Do not specify day-of-month; run on every weekday field value',
      dayIntervalPrefix: 'Every',
      dayIntervalMiddle: 'day(s), starting from day',
      dayIntervalSuffix: '',
      specificDay: 'Specific days',
      dayLabel: 'Day {day}',
      dayRangePrefix: 'Day from',
      dayRangeMiddle: 'to',
      dayRangeSuffix: '',
      lastDay: 'Last day of the month',
      lastWorkDay: 'Last weekday of the month',
      nearestWorkDayPrefix: 'Nearest weekday to day',
      nearestWorkDaySuffix: 'of the month',
      specificWeek: 'Specific weekdays',
      weekIntervalPrefix: 'Week field starts from',
      weekIntervalMiddle: 'and steps every',
      weekIntervalSuffix: 'weekday value(s)',
      weekRangePrefix: 'Weekday from',
      weekRangeMiddle: 'to',
      lastSpecificWeekPrefix: 'Last',
      nthWeekPrefix: 'The',
      nthWeekMiddle: 'weekday occurrence of'
    },
    week: {
      sunday: '1 - Sunday',
      monday: '2 - Monday',
      tuesday: '3 - Tuesday',
      wednesday: '4 - Wednesday',
      thursday: '5 - Thursday',
      friday: '6 - Friday',
      saturday: '7 - Saturday'
    },
    summary: {
      zh: '中文: ',
      en: 'English: '
    }
  }
};
