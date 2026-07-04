import { to } from 'await-to-js';
import { computed, ref, watch } from 'vue';
import type { RouteLocationNormalizedLoaded } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { getCodeImg } from '@/api/login';
import type { LoginData, VerifyCodeResult } from '@/api/types';
import { useUserStore } from '@/store/modules/user';
import { readLoginRedirectQuery, redirectAfterLogin } from '@/utils/loginRedirect';

/**
 * 管理 RuoYi.Net 域账号登录、验证码、记住账号和 redirect 行为。
 */
export function useAccountLogin() {
  const userStore = useUserStore();
  const router = useRouter();
  const { t } = useI18n();
  const codeUrl = ref('');
  const captchaEnabled = ref(true);
  const loading = ref(false);
  const register = ref(false);
  const redirect = ref('/');
  const loginForm = ref<LoginData>({
    username: '',
    password: '',
    rememberMe: false,
    code: '',
    uuid: ''
  });

  const loginRules = computed<ElFormRules>(() => ({
    username: [
      {
        required: true,
        trigger: 'blur',
        message: t('login.rule.username.required')
      }
    ],
    password: [
      {
        required: true,
        trigger: 'blur',
        message: t('login.rule.password.required')
      }
    ],
    code: captchaEnabled.value
      ? [
          {
            required: true,
            trigger: 'blur',
            message: t('login.rule.code.required')
          }
        ]
      : []
  }));

  watch(
    () => router.currentRoute.value,
    (newRoute: RouteLocationNormalizedLoaded) => {
      redirect.value = readLoginRedirectQuery(newRoute.query.redirect);
    },
    { immediate: true }
  );

  /** 拉取验证码配置；后端关闭验证码时必须同步清空 code/uuid，避免提交旧验证码污染登录请求。 */
  const getCode = async (): Promise<void> => {
    const [err, response] = await to(getCodeImg());
    if (err || !response) {
      ElMessage.error(err instanceof Error ? err.message : t('login.captchaLoadFailed'));
      return;
    }
    const data = response.data;
    captchaEnabled.value = data.captchaEnabled ?? true;
    if (captchaEnabled.value) {
      codeUrl.value = data.img ? `data:image/gif;base64,${data.img}` : '';
      loginForm.value.uuid = data.uuid ?? '';
      return;
    }
    codeUrl.value = '';
    loginForm.value.code = '';
    loginForm.value.uuid = '';
  };

  /** 恢复“记住账号”偏好；历史密码缓存会被主动删除，登录页不再承担本地记住密码能力。 */
  const restoreLoginData = (): void => {
    const username = localStorage.getItem('username');
    const rememberMe = localStorage.getItem('rememberMe');
    localStorage.removeItem('password');
    const { code, uuid } = loginForm.value;
    loginForm.value = {
      username: username === null ? String(loginForm.value.username ?? '') : username,
      password: username === null ? String(loginForm.value.password ?? '') : '',
      rememberMe: rememberMe === 'true',
      code,
      uuid
    };
  };

  /** 生成提交给登录接口的 payload，验证码字段只在后端声明启用时附带。 */
  const buildLoginPayload = (): LoginData => {
    const payload: LoginData = {
      username: loginForm.value.username?.trim(),
      password: loginForm.value.password,
      rememberMe: loginForm.value.rememberMe
    };
    if (captchaEnabled.value) {
      payload.code = loginForm.value.code;
      payload.uuid = loginForm.value.uuid;
    }
    return payload;
  };

  /** 登录成功后按 redirect 语义跳转；外部地址和内部路由统一交给 redirect 工具校验。 */
  const redirectToTarget = async (): Promise<void> => {
    await redirectAfterLogin(router, redirect.value);
  };

  /** 保存用户选择的记住账号偏好，继续禁止本地持久化密码。 */
  const persistRememberedAccount = (): void => {
    if (loginForm.value.rememberMe) {
      localStorage.setItem('username', String(loginForm.value.username));
      localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
    } else {
      localStorage.removeItem('username');
      localStorage.removeItem('rememberMe');
    }
    localStorage.removeItem('password');
  };

  /** 仅完成账号密码认证并写入 token，不执行登录后的业务跳转。 */
  const authenticateWithAccount = async (): Promise<boolean> => {
    loading.value = true;
    const [err] = await to(userStore.login(buildLoginPayload()));
    loading.value = false;
    if (!err) {
      persistRememberedAccount();
      return true;
    }
    if (captchaEnabled.value) {
      await getCode();
    }
    return false;
  };

  /** 表单登录入口；认证成功才跳转，失败时保留当前输入并按需刷新验证码。 */
  const handleLogin = async (): Promise<void> => {
    const authenticated = await authenticateWithAccount();
    if (authenticated) {
      await redirectToTarget();
    }
  };

  const updateLoginForm = (value: LoginData): void => {
    loginForm.value = value;
  };

  const initialize = async (): Promise<void> => {
    await getCode();
    restoreLoginData();
  };

  return {
    loginForm,
    loginRules,
    codeUrl,
    captchaEnabled,
    loading,
    register,
    redirectToTarget,
    authenticateWithAccount,
    handleLogin,
    getCode,
    updateLoginForm,
    initialize
  };
}
