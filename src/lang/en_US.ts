export default {
  // 路由国际化
  route: {
    dashboard: 'Dashboard',
    document: 'Document',
    moreMenu: 'More',
    '首页': 'Home',
    '个人中心': 'Profile',
    '应用中心': 'Application Center',
    '应用管理': 'Application Management',
    '系统管理': 'System',
    '系统监控': 'Monitor',
    '系统工具': 'Tools',
    '日志管理': 'Log Management',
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
    exitFullscreen: 'Exit Fullscreen',
    cacheMissingName: 'Route name is missing. The page cannot enter the keep-alive cache.',
    cacheDisabledByNoCache: 'Menu or route has meta.noCache=true. The page will not enter the keep-alive cache.'
  },
  // 登录页面国际化
  login: {
    username: 'Username',
    password: 'Password',
    code: 'Captcha',
    captchaLoadFailed: 'Failed to load captcha',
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
  errorCode: {
    unauthorized: 'Authentication failed. Unable to access system resources.',
    forbidden: 'You do not have permission for this operation.',
    notFound: 'The requested resource does not exist.',
    default: 'Unknown system error. Please contact the administrator.'
  },
  oauthRequest: {
    networkError: 'OAuth API connection failed',
    timeout: 'OAuth API request timed out',
    statusError: 'OAuth API request failed',
    requestFailedWithUrl: 'OAuth API request failed: {url}'
  },
  toolBuild: {
    title: 'Form Builder is not connected yet',
    subTitle: 'Use code generation configuration or connected business form capabilities.'
  },
  time: {
    justNow: 'Just now',
    minutesAgo: '{count} minute(s) ago',
    hoursAgo: '{count} hour(s) ago',
    oneDayAgo: '1 day ago',
    shortDateTime: '{month}/{day} {hour}:{minute}',
    weekday: {
      0: 'Sun',
      1: 'Mon',
      2: 'Tue',
      3: 'Wed',
      4: 'Thu',
      5: 'Fri',
      6: 'Sat'
    }
  },
  dingTalkScan: {
    noErrorReason: 'DingTalk did not return an error reason',
    sdkUnavailable: 'The DingTalk SDK was loaded, but window.DTFrameLogin is unavailable',
    scanFailed: 'DingTalk scan failed: {message}',
    missingResultAuthCode: 'DingTalk scan result is missing authCode',
    missingCallbackAuthCode: 'DingTalk scan callback is missing authCode',
    containerNotFound: 'DingTalk scan container element not found, please refresh the page'
  },
  dingTalkApi: {
    qrConfig: 'Fetch DingTalk scan configuration'
  },
  scriptLoader: {
    emptySrc: 'Script URL cannot be empty',
    loadFailed: 'Failed to load script: {src}'
  },
  apiResponseContract: {
    invalidShape: 'API response does not match the code/msg/data contract: {reasons}; {context}; response={response}',
    notObject: 'Response must be an object',
    invalidCodeType: 'code must be number, actual type is {actualType}',
    invalidMsgType: 'msg must be string, actual type is {actualType}',
    missingKeys: 'Missing field(s): {keys}',
    extraKeys: 'Extra field(s): {keys}'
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
      constrained: 'Field constrained'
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
    },
    validation: {
      fieldCount: 'Quartz Cron requires 6 or 7 fields',
      unsupportedVisualSyntax: 'The expression contains Quartz syntax that the visual panel does not support yet',
      advancedDayWeek: 'The expression is valid, but the day/week fields use advanced mode. Keep the original expression in the form input.',
      required: 'Cron expression is required',
      invalid: 'Invalid Cron expression',
      questionMarkAllowed: 'Only the day-of-month and day-of-week fields support the ? placeholder in Quartz Cron',
      dayWeekQuestionMark: 'Exactly one of the day-of-month and day-of-week fields must use ? in Quartz Cron',
      lastDayOffsetRange: 'N in L-N syntax must be between 1 and 31',
      lastDayOffsetPreviewUnsupported: 'The expression contains L-N syntax. Format validation passed, but the frontend cannot calculate upcoming run times.',
      parseFailed: 'Failed to parse Cron expression: {message}',
      parseFailedGeneric: 'Failed to parse Cron expression. Check the Quartz field format.'
    }
  }
};
