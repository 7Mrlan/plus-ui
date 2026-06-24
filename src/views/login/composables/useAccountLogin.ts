import { to } from 'await-to-js';
import { computed, ref, watch } from 'vue';
import type { RouteLocationNormalizedLoaded } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { getCodeImg } from '@/api/login';
import type { LoginData, VerifyCodeResult } from '@/api/types';
import { useUserStore } from '@/store/modules/user';
import type { ApiResult } from '@/utils/api-types';
import { readLoginRedirectQuery, redirectAfterLogin } from '@/utils/loginRedirect';

interface CaptchaResponse extends ApiResult<VerifyCodeResult>, VerifyCodeResult {}

const resolveCaptchaData = (response: CaptchaResponse): VerifyCodeResult => {
  return response.data ?? response;
};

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
    username: 'admin',
    password: 'admin123',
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

  const getCode = async (): Promise<void> => {
    const [err, response] = await to(getCodeImg());
    if (err || !response) {
      ElMessage.error(err instanceof Error ? err.message : '验证码加载失败');
      return;
    }
    const data = resolveCaptchaData(response as CaptchaResponse);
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

  const redirectToTarget = async (): Promise<void> => {
    await redirectAfterLogin(router, redirect.value);
  };

  const handleLogin = async (): Promise<void> => {
    loading.value = true;
    if (loginForm.value.rememberMe) {
      localStorage.setItem('username', String(loginForm.value.username));
      localStorage.setItem('rememberMe', String(loginForm.value.rememberMe));
    } else {
      localStorage.removeItem('username');
      localStorage.removeItem('rememberMe');
    }
    localStorage.removeItem('password');
    const [err] = await to(userStore.login(buildLoginPayload()));
    loading.value = false;
    if (!err) {
      await redirectToTarget();
      return;
    }
    if (captchaEnabled.value) {
      await getCode();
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
    handleLogin,
    getCode,
    updateLoginForm,
    initialize
  };
}
