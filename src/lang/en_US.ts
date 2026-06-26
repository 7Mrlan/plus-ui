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
    highFrequencyWarning: 'The next run interval is no more than 1 minute. Please confirm task duration and scheduler load.',
    actions: {
      confirm: 'Save',
      cancel: 'Close',
      generate: 'Generate',
      copy: 'Copy expression',
      copied: 'Expression copied',
      copyFailed: 'Failed to copy expression'
    },
    tabs: {
      second: 'Second',
      minute: 'Minute',
      hour: 'Hour',
      day: 'Day',
      month: 'Month',
      year: 'Year',
      configured: 'Configured in expression'
    },
    units: {
      second: 'second',
      minute: 'minute',
      hour: 'hour',
      secondShort: 'sec',
      minuteShort: 'min',
      hourPoint: "o'clock",
      month: 'month',
      year: 'year'
    },
    picker: {
      placeholder: 'Select',
      selectedCount: '{count} selected',
      clear: 'Clear'
    },
    simple: {
      notSpecifiedYear: 'Do not specify year',
      every: 'Every {unit}',
      intervalLabel: 'Interval',
      intervalPrefix: 'Every',
      intervalStepSuffix: '{unit}(s)',
      intervalStartPrefix: 'starting at',
      intervalStartSuffix: '{unit}',
      specific: 'Specific {unit}s',
      rangeLabel: 'Range',
      rangePrefix: 'From',
      rangeMiddle: 'to',
      rangeSuffix: '{unit}',
      fieldNames: {
        second: 'second',
        minute: 'minute',
        hour: 'hour',
        month: 'month',
        year: 'year'
      },
      startUnits: {
        second: 'sec',
        minute: 'min',
        hour: "o'clock",
        month: 'month',
        year: 'year'
      },
      intervalUnits: {
        second: 'sec',
        minute: 'min',
        hour: 'hour',
        month: 'month',
        year: 'year'
      },
      everyTitles: {
        second: 'Every second',
        minute: 'Every minute',
        hour: 'Every hour',
        month: 'Every month',
        year: 'Every year'
      },
      controls: {
        interval: 'Step',
        intervalStart: 'Start {unit}',
        rangeStart: 'Start {unit}',
        rangeEnd: 'End {unit}'
      },
      descriptions: {
        every: 'Use all available values in this field',
        notSpecifiedYear: 'Omit the year field and keep the rule open-ended',
        specific: 'Pick one or more fixed values',
        range: 'Use a closed range from start to end',
        second: {
          interval: 'Run every selected number of seconds, starting at a second'
        },
        minute: {
          interval: 'Run every selected number of minutes, starting at a minute'
        },
        hour: {
          interval: 'Run every selected number of hours, starting at an hour'
        },
        month: {
          interval: 'Run every selected number of months, starting at a month'
        },
        year: {
          interval: 'Run every selected number of years, starting at a year'
        }
      }
    },
    day: {
      dateGroup: 'Date rules',
      weekGroup: 'Weekday rules',
      weekHint: 'Quartz weekday numbers: 1=Sunday, 2=Monday, 3=Tuesday, 4=Wednesday, 5=Thursday, 6=Friday, 7=Saturday.',
      every: 'Every day',
      notSpecified: 'Do not specify day-of-month; run on every weekday field value',
      dayIntervalLabel: 'Day interval',
      dayIntervalPrefix: 'Every',
      dayIntervalStepSuffix: 'day(s)',
      dayIntervalStartPrefix: 'starting on day',
      dayIntervalStartSuffix: '',
      specificDay: 'Specific days',
      dayLabel: 'Day {day}',
      dayRangePrefix: 'Day from',
      dayRangeMiddle: 'to',
      dayRangeSuffix: '',
      lastDay: 'Last day of the month',
      lastWorkDay: 'Last weekday of the month',
      nearestWorkDayLabel: 'Nearest weekday',
      nearestWorkDayPrefix: 'Nearest weekday to day',
      nearestWorkDaySuffix: 'of the month',
      specificWeek: 'Specific weekdays',
      weekIntervalLabel: 'Weekday number interval (advanced)',
      weekIntervalPrefix: 'Start from',
      weekIntervalMiddle: 'and steps every',
      weekIntervalSuffix: 'weekday value(s)',
      weekRangePrefix: 'Weekday from',
      weekRangeMiddle: 'to',
      lastSpecificWeekLabel: 'Last weekday in month',
      lastSpecificWeekPrefix: 'Last',
      nthWeekLabel: 'Nth weekday in month',
      nthWeekPrefix: 'The',
      nthWeekMiddle: 'weekday occurrence of',
      controls: {
        interval: 'Step',
        startDay: 'Start day',
        nearestDay: 'Day',
        startWeek: 'Start weekday',
        weekday: 'Weekday',
        nth: 'Occurrence'
      },
      units: {
        day: 'day(s)',
        dayOfMonth: 'day',
        weekIndex: 'weekday value(s)',
        ordinal: ''
      },
      descriptions: {
        every: 'Run every calendar day',
        lastDay: 'Run on the last day of each month',
        lastWorkDay: 'Run on the last weekday of each month',
        dayInterval: 'Run every selected number of days from a day of month',
        daySpecific: 'Pick fixed days of month',
        nearestWorkDay: 'Run on the weekday nearest to a day of month',
        weekSpecific: 'Pick fixed weekdays',
        weekInterval: 'Advanced Quartz step syntax over weekday numbers',
        lastSpecificWeek: 'Run on the last selected weekday in the month',
        nthWeek: 'Run on the Nth selected weekday in the month'
      }
    },
    month: {
      monthLabel: 'Month {month}'
    },
    year: {
      yearLabel: '{year}'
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
