import type { Component, ComputedRef, Ref } from 'vue';
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  History,
  IdCard,
  Link2,
  Mail,
  Phone,
  Smartphone,
  UsersRound
} from '@lucide/vue';
import { to } from 'await-to-js';
import type { LoginInfoVO } from '@/api/monitor/logininfor/types';
import type { UserSocialAccountVO, UserSocialSourceType, UserVO } from '@/api/system/user/types';
import { forceLogout as forceLogoutLoginInfo, listMyLoginInfo } from '@/api/monitor/logininfor';
import { getUserProfile, listUserSocialAccounts, unbindUserSocialAccount } from '@/api/system/user';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import wecomIcon from '@/assets/login/wecom.svg';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';

/** 个人中心右侧工作区页签。 */
export type ProfileTab = 'basic' | 'social' | 'loginAudit';

/** 个人中心页面状态，用户资料只用于展示，不能在本页被编辑。 */
interface ProfileState {
  user: Partial<UserVO>;
  roleGroup: string;
  postGroup: string;
}

/** 资料详情卡片字段配置。 */
interface ProfileInfoField {
  key: string;
  label: string;
  value: string;
  icon: Component;
}

/** 左侧资料导航页签展示模型。 */
interface ProfileTabItem {
  name: ProfileTab;
  label: string;
  icon: Component;
}

/** 第三方账号卡片展示模型。 */
interface SocialAccountCard {
  sourceType: UserSocialSourceType;
  sourceName: string;
  displayName: string;
  iconUrl: string;
  toneClass: string;
  bound: boolean;
  bindTime?: string | null;
}

/** 组合式函数暴露给个人中心页面的状态和动作。 */
interface UseProfileCenterReturn {
  activeTab: Ref<ProfileTab>;
  displayName: ComputedRef<string>;
  handleLoginAuditForceLogout: (record: LoginInfoVO) => Promise<void>;
  handleLoginAuditPagination: () => Promise<void>;
  handleUnbindSocialAccount: (account: SocialAccountCard) => Promise<void>;
  loginAuditError: Ref<string>;
  loginAuditForceLogoutInfoId: Ref<LoginInfoVO['infoId'] | undefined>;
  loginAuditLoaded: Ref<boolean>;
  loginAuditLoading: Ref<boolean>;
  loginAuditQuery: Ref<PageQuery>;
  loginAuditRows: Ref<LoginInfoVO[]>;
  loginAuditTotal: Ref<number>;
  profileError: Ref<string>;
  profileFields: ComputedRef<ProfileInfoField[]>;
  profileLoading: Ref<boolean>;
  socialAccountCards: ComputedRef<SocialAccountCard[]>;
  socialError: Ref<string>;
  socialLoaded: Ref<boolean>;
  socialLoading: Ref<boolean>;
  statusOptions: Ref<DictDataOption[]>;
  switchTab: (tab: ProfileTab) => void;
  tabs: ComputedRef<ProfileTabItem[]>;
  t: ReturnType<typeof useAppI18n>['t'];
  unbindingSourceType: Ref<UserSocialSourceType | undefined>;
}

/** 字典引用声明，避免把 useDict 返回值扩散为宽泛类型。 */
interface DictRefs {
  sys_common_status: Ref<DictDataOption[]>;
  sys_user_sex: Ref<DictDataOption[]>;
}

/** 判断运行时值是否是普通对象，供接口响应断言使用。 */
const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/** 判断值是否符合后端确认的第三方账号来源枚举。 */
const isUserSocialSourceType = (value: unknown): value is UserSocialSourceType => {
  return value === 1 || value === 2;
};

/** 把空值统一展示为短横线，避免只读详情出现空白断层。 */
const formatProfileValue = (value: string | number | null | undefined): string => {
  if (value === undefined || value === null || value === '') {
    return '-';
  }
  return String(value);
};

/** 从异常对象中提取可展示错误文本。 */
const resolveErrorMessage = (error: unknown, defaultMessage: string): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return defaultMessage;
};

/** 断言第三方账号列表符合当前页面确认的最小契约。 */
function assertSocialAccountsPayload(value: unknown): asserts value is UserSocialAccountVO[] {
  if (!Array.isArray(value)) {
    throw new Error('/system/user/social-accounts 响应 data 应为第三方账号数组');
  }
  value.forEach((account, index) => {
    if (!isRecord(account) || !isUserSocialSourceType(account.sourceType) || typeof account.bound !== 'boolean') {
      throw new Error(`/system/user/social-accounts 响应第 ${index + 1} 行缺少 sourceType 或 bound`);
    }
  });
}

/** 解析第三方来源展示名，优先使用后端已本地化的名称。 */
const resolveSourceName = (account: UserSocialAccountVO, t: ReturnType<typeof useAppI18n>['t']): string => {
  if (account.sourceName) {
    return account.sourceName;
  }
  return account.sourceType === 1 ? t('app.profile.social.source.dingtalk') : t('app.profile.social.source.wecom');
};

/** 解析第三方账号主体名称。 */
const resolveSocialName = (account: UserSocialAccountVO): string => {
  return account.uuid ?? '';
};

/** 按来源类型提供稳定色调。 */
const sourceToneClass = (sourceType: UserSocialSourceType): string => {
  return sourceType === 1 ? 'is-dingtalk' : 'is-wechat';
};

/** 按来源类型绑定项目内置第三方平台图标。 */
const sourceIconUrl = (sourceType: UserSocialSourceType): string => {
  return sourceType === 1 ? dingtalkIcon : wecomIcon;
};

/** 把接口行转换成模板可直接渲染的账号卡片模型。 */
const createSocialAccountCard = (
  account: UserSocialAccountVO,
  t: ReturnType<typeof useAppI18n>['t']
): SocialAccountCard => {
  const sourceName = resolveSourceName(account, t);
  return {
    sourceType: account.sourceType,
    sourceName,
    displayName: resolveSocialName(account),
    iconUrl: sourceIconUrl(account.sourceType),
    toneClass: sourceToneClass(account.sourceType),
    bound: account.bound,
    bindTime: account.bindTime
  };
};

/**
 * 管理个人中心资料、第三方账号列表、登录审计记录和解绑流程。
 *
 * @remarks
 * 基础资料只读，唯一可修改入口是头像上传组件；第三方账号和登录审计记录均在首次切换页签时按需加载。
 */
export const useProfileCenter = (): UseProfileCenterReturn => {
  const { sys_common_status: statusOptions, sys_user_sex: sexOptions } = toRefs(
    useDict('sys_common_status', 'sys_user_sex')
  ) as unknown as DictRefs;
  const { t } = useAppI18n();
  const activeTab = ref<ProfileTab>('basic');
  const profileLoading = ref(false);
  const profileError = ref('');
  const socialLoading = ref(false);
  const socialLoaded = ref(false);
  const socialError = ref('');
  const loginAuditLoading = ref(false);
  const loginAuditLoaded = ref(false);
  const loginAuditError = ref('');
  const loginAuditForceLogoutInfoId = ref<LoginInfoVO['infoId']>();
  const loginAuditRows = ref<LoginInfoVO[]>([]);
  const loginAuditTotal = ref(0);
  const loginAuditQuery = ref<PageQuery>({
    pageNum: 1,
    pageSize: 10
  });
  const unbindingSourceType = ref<UserSocialSourceType>();
  const socialAccounts = ref<UserSocialAccountVO[]>([]);
  const state = ref<ProfileState>({
    user: {},
    roleGroup: '',
    postGroup: ''
  });

  const tabs = computed<ProfileTabItem[]>(() => [
    { name: 'basic', label: t('app.profile.basicInfo'), icon: IdCard },
    { name: 'social', label: t('app.profile.social.tab'), icon: Link2 },
    { name: 'loginAudit', label: t('app.profile.loginAudit.tab'), icon: History }
  ]);

  const displayName = computed(() => formatProfileValue(state.value.user.nickName || state.value.user.userName));
  const deptDisplayName = computed(() => state.value.user.deptName ?? state.value.user.dept?.deptName ?? '');
  const socialAccountCards = computed(() => socialAccounts.value.map(account => createSocialAccountCard(account, t)));

  /** 按系统性别字典展示用户性别，后端值不在字典中时保留原值便于排查数据。 */
  const resolveSexLabel = (value: string | null | undefined): string => {
    if (!value) {
      return '-';
    }
    const matchedOption = sexOptions.value.find(option => option.value === value);
    return matchedOption?.label ?? value;
  };

  const profileFields = computed<ProfileInfoField[]>(() => [
    {
      key: 'phone',
      label: t('app.profile.field.phonenumber'),
      value: formatProfileValue(state.value.user.phonenumber),
      icon: Phone
    },
    {
      key: 'email',
      label: t('app.profile.field.email'),
      value: formatProfileValue(state.value.user.email),
      icon: Mail
    },
    {
      key: 'sex',
      label: t('app.profile.field.sex'),
      value: resolveSexLabel(state.value.user.sex),
      icon: BadgeCheck
    },
    {
      key: 'dept',
      label: t('app.profile.field.dept'),
      value: formatProfileValue(deptDisplayName.value),
      icon: Building2
    },
    {
      key: 'post',
      label: t('app.profile.field.post'),
      value: formatProfileValue(state.value.postGroup),
      icon: Smartphone
    },
    {
      key: 'role',
      label: t('app.profile.field.role'),
      value: formatProfileValue(state.value.roleGroup),
      icon: UsersRound
    },
    {
      key: 'createTime',
      label: t('app.profile.field.createTime'),
      value: formatProfileValue(state.value.user.createTime),
      icon: CalendarDays
    },
    {
      key: 'loginDate',
      label: t('app.profile.field.loginDate'),
      value: formatProfileValue(state.value.user.loginDate),
      icon: Link2
    }
  ]);

  /** 加载当前登录用户资料。 */
  const loadProfile = async (): Promise<void> => {
    profileLoading.value = true;
    profileError.value = '';
    try {
      const res = await getUserProfile();
      const data = res.data;
      if (!data.user) {
        throw new Error('/system/user/profile 响应 data 缺少 user');
      }
      state.value.user = data.user;
      state.value.roleGroup = data.roleGroup ?? '';
      state.value.postGroup = data.postGroup ?? '';
    } catch (error) {
      profileError.value = resolveErrorMessage(error, t('app.profile.profileLoadFailed'));
    } finally {
      profileLoading.value = false;
    }
  };

  /** 加载当前用户第三方账号列表。 */
  const loadSocialAccounts = async (): Promise<void> => {
    socialLoading.value = true;
    socialError.value = '';
    try {
      const res = await listUserSocialAccounts();
      const payload: unknown = res.data;
      assertSocialAccountsPayload(payload);
      socialAccounts.value = payload;
      socialLoaded.value = true;
    } catch (error) {
      socialError.value = resolveErrorMessage(error, t('app.profile.social.loadFailed'));
    } finally {
      socialLoading.value = false;
    }
  };

  /** 加载当前登录用户的登录审计记录。 */
  const loadLoginAudit = async (): Promise<void> => {
    loginAuditLoading.value = true;
    loginAuditError.value = '';
    try {
      const res = await listMyLoginInfo(loginAuditQuery.value);
      loginAuditRows.value = res.data.rows;
      loginAuditTotal.value = res.data.total;
      loginAuditLoaded.value = true;
    } catch (error) {
      loginAuditError.value = resolveErrorMessage(error, t('app.profile.loginAudit.loadFailed'));
    } finally {
      loginAuditLoading.value = false;
    }
  };

  /** 处理登录审计记录的分页切换。 */
  const handleLoginAuditPagination = async (): Promise<void> => {
    await loadLoginAudit();
  };

  /** 强退仍处于在线状态的登录会话，成功后刷新登录审计记录以同步在线状态。 */
  const handleLoginAuditForceLogout = async (record: LoginInfoVO): Promise<void> => {
    if (!record.online) {
      return;
    }
    const [confirmError] = await to(modal.confirm(t('app.profile.loginAudit.forceLogoutConfirm')) as Promise<unknown>);
    if (confirmError) {
      return;
    }
    loginAuditForceLogoutInfoId.value = record.infoId;
    try {
      await forceLogoutLoginInfo(record.infoId);
      modal.msgSuccess(t('app.profile.loginAudit.forceLogoutSuccess'));
      await loadLoginAudit();
    } finally {
      loginAuditForceLogoutInfoId.value = undefined;
    }
  };

  /** 切换资料页签，并按需加载第三方账号或登录审计记录。 */
  const switchTab = (tab: ProfileTab): void => {
    activeTab.value = tab;
    if (tab === 'social' && !socialLoaded.value) {
      void loadSocialAccounts();
    }
    if (tab === 'loginAudit' && !loginAuditLoaded.value) {
      void loadLoginAudit();
    }
  };

  /** 解绑当前用户的第三方账号。 */
  const handleUnbindSocialAccount = async (account: SocialAccountCard): Promise<void> => {
    if (!account.bound) {
      return;
    }
    const [confirmError] = await to(
      modal.confirm(t('app.profile.social.unbindConfirm', { name: account.sourceName })) as Promise<unknown>
    );
    if (confirmError) {
      return;
    }
    unbindingSourceType.value = account.sourceType;
    try {
      await unbindUserSocialAccount({ sourceType: account.sourceType });
      modal.msgSuccess(t('app.profile.social.unbindSuccess'));
      await loadSocialAccounts();
    } finally {
      unbindingSourceType.value = undefined;
    }
  };

  onMounted(() => {
    void loadProfile();
  });

  return {
    activeTab,
    displayName,
    handleLoginAuditForceLogout,
    handleLoginAuditPagination,
    handleUnbindSocialAccount,
    loginAuditError,
    loginAuditForceLogoutInfoId,
    loginAuditLoaded,
    loginAuditLoading,
    loginAuditQuery,
    loginAuditRows,
    loginAuditTotal,
    profileError,
    profileFields,
    profileLoading,
    socialAccountCards,
    socialError,
    socialLoaded,
    socialLoading,
    statusOptions,
    switchTab,
    tabs,
    t,
    unbindingSourceType
  };
};
