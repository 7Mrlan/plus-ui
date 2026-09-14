import type { RouteLocationNormalizedLoaded } from 'vue-router';
import { to } from 'await-to-js';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { LoginData, PreLoginRequest, PreLoginResult, SmsCodeRequest, VerifyCodeResult } from '@/api/types';
import { getCodeImg, preLogin, sendSmsCode } from '@/api/login';
import { useUserStore } from '@/store/modules/user';
import { readLoginRedirectQuery, redirectAfterLogin } from '@/utils/loginRedirect';
import type { SmsVerificationForm } from '../types';
import { useTianaiCaptcha } from './useTianaiCaptcha';

/** 账号密码预登录阶段只读取当前表单中的必填凭据。 */
type AccountCredentials = Pick<PreLoginRequest, 'username' | 'password'>;

/**
 * 账号预登录明确结束状态；短信验证是账号密码校验成功后的后续流程，不属于失败。
 */
type AccountAuthenticationOutcome = 'authenticated' | 'sms-required' | 'failed';

/** 短信发送成功后的重发等待秒数，客户端只负责交互防抖，服务端仍必须限制真实频率。 */
const smsCodeResendIntervalSeconds = 60;

/** 短信弹窗内滑块验证码容器 DOM id；面板由 TAC SDK 按固定 id 注入，登录页与弹窗不能同时挂载。 */
export const SMS_CAPTCHA_CONTAINER_ID = 'sms-slider-captcha-container';

/**
 * 创建空的短信二次验证表单，避免一次性验证码跨登录尝试复用。
 */
const createEmptySmsVerificationForm = (): SmsVerificationForm => ({
  phoneNumber: '',
  captchaToken: '',
  smsCode: ''
});

/**
 * 管理域账号登录、短信二次验证、记住账号和 redirect 行为。
 */
export function useAccountLogin() {
  const userStore = useUserStore();
  const router = useRouter();
  const { t } = useI18n();
  const loading = ref(false);
  const checkingUser = ref(false);
  const sendingSmsCode = ref(false);
  const smsVerificationVisible = ref(false);
  const captchaVisible = ref(false);
  /** 当前环境是否要求滑块验证（后端 sys_config 开关，发送前实时查询）。 */
  const sliderCaptchaRequired = ref(true);
  /** 短信弹窗内的滑块验证码控制器；token 通过后写入 smsVerificationForm.captchaToken。 */
  const smsSlider = useTianaiCaptcha();
  const smsCodeResendSeconds = ref(0);
  const phoneNumberReadonly = ref(false);
  /** 当前预登录返回的安全提示，仅在本次短信验证弹窗生命周期内展示。 */
  const smsVerificationTip = ref('');
  const redirect = ref('/');
  const loginForm = ref<LoginData>({
    username: '',
    password: '',
    rememberMe: false
  });
  const smsVerificationForm = ref<SmsVerificationForm>(createEmptySmsVerificationForm());
  let smsCodeCountdownTimer: number | undefined;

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
    ]
  }));

  watch(
    () => router.currentRoute.value,
    (newRoute: RouteLocationNormalizedLoaded) => {
      redirect.value = readLoginRedirectQuery(newRoute.query.redirect);
    },
    { immediate: true }
  );

  /**
   * 停止短信重发倒计时，关闭弹窗或组件卸载后不得继续更新已销毁的登录状态。
   */
  const stopSmsCodeCountdown = (): void => {
    if (smsCodeCountdownTimer !== undefined) {
      window.clearInterval(smsCodeCountdownTimer);
      smsCodeCountdownTimer = undefined;
    }
    smsCodeResendSeconds.value = 0;
  };

  /**
   * 从 60 秒启动短信重发倒计时，倒计时结束后才重新开放图形验证码和短信发送流程。
   */
  const startSmsCodeCountdown = (): void => {
    // 新一轮发送先清除可能残留的 timer，再从固定 60 秒开始递减，确保页面只有一个倒计时。
    stopSmsCodeCountdown();
    smsCodeResendSeconds.value = smsCodeResendIntervalSeconds;
    smsCodeCountdownTimer = window.setInterval(() => {
      const nextSeconds = smsCodeResendSeconds.value - 1;
      smsCodeResendSeconds.value = nextSeconds > 0 ? nextSeconds : 0;
      if (smsCodeResendSeconds.value === 0) {
        stopSmsCodeCountdown();
      }
    }, 1000);
  };

  /**
   * 查询后端验证码开关并按需在弹窗内挂载滑块；开关关闭时直接发送短信（后端同样放行）。
   * 复用图形验证码接口 /captchaImage 的 captchaEnabled 标志位，开关关闭时后端不生成图片，开销可忽略。
   */
  const showCaptcha = async (): Promise<void> => {
    if (smsCodeResendSeconds.value > 0 || sendingSmsCode.value || loading.value) {
      return;
    }
    const [err, response] = await to(getCodeImg());
    if (err || !response) {
      ElMessage.error(t('app.auth.captchaVerification.unavailable'));
      return;
    }
    const data: VerifyCodeResult = response.data;
    if (data.captchaEnabled === false) {
      // 后端开关关闭：无需滑块，直接进入短信发送
      sliderCaptchaRequired.value = false;
      captchaVisible.value = false;
      await sendVerificationSmsCode();
      return;
    }

    sliderCaptchaRequired.value = true;
    captchaVisible.value = true;
    await nextTick();
    smsSlider.mount(SMS_CAPTCHA_CONTAINER_ID, () => {
      smsVerificationForm.value = {
        ...smsVerificationForm.value,
        captchaToken: smsSlider.token.value
      };
    });
  };

  /**
   * 短信发送成功后收起弹窗内滑块；token 已被后端一次性核销，重发时重新挂载获取新 token。
   */
  const hideCaptcha = (): void => {
    captchaVisible.value = false;
  };

  /**
   * 发送失败后重新挂载滑块并丢弃旧 token，等待用户重新完成滑块验证。
   */
  const rearmCaptcha = async (): Promise<void> => {
    smsVerificationForm.value = {
      ...smsVerificationForm.value,
      captchaToken: ''
    };
    captchaVisible.value = true;
    await nextTick();
    smsSlider.mount(SMS_CAPTCHA_CONTAINER_ID, () => {
      smsVerificationForm.value = {
        ...smsVerificationForm.value,
        captchaToken: smsSlider.token.value
      };
    });
  };

  /**
   * 向当前账号的手机号发送短信验证码。
   *
   * @remarks
   * 携带滑块验证码 token，参数在 API 适配器中被严格序列化为 Swagger 定义的 PascalCase query 名称。
   */
  const sendVerificationSmsCode = async (): Promise<boolean> => {
    const credentials = readAccountCredentials();
    const form = smsVerificationForm.value;
    if (sliderCaptchaRequired.value && !form.captchaToken) {
      ElMessage.warning(t('app.auth.puzzleVerify.requiredWarning'));
      return false;
    }

    const request: SmsCodeRequest = {
      phoneNumber: form.phoneNumber.trim(),
      username: credentials.username,
      token: form.captchaToken
    };
    sendingSmsCode.value = true;
    const [err] = await to(sendSmsCode(request));
    sendingSmsCode.value = false;
    if (err) {
      // token 可能已被后端核销或过期，重新展开滑块让用户再次验证
      if (sliderCaptchaRequired.value) {
        await rearmCaptcha();
      }
      return false;
    }

    startSmsCodeCountdown();
    ElMessage.success(t('app.auth.smsVerification.codeSent'));
    return true;
  };

  /**
   * 恢复“记住账号”偏好；历史密码缓存会被主动删除，登录页不再承担本地记住密码能力。
   */
  const restoreLoginData = (): void => {
    const username = localStorage.getItem('username');
    const rememberMe = localStorage.getItem('rememberMe');
    localStorage.removeItem('password');
    loginForm.value = {
      username: username === null ? String(loginForm.value.username ?? '') : username,
      password: username === null ? String(loginForm.value.password ?? '') : '',
      rememberMe: rememberMe === 'true'
    };
  };

  /**
   * 读取经主登录表单校验后的域账号凭据，确保预登录和最终短信登录使用同一份账号密码。
   *
   * @throws 主表单未完成校验时抛出错误，防止向 `/preLogin` 发送空凭据。
   */
  const readAccountCredentials = (): AccountCredentials => {
    // 主表单已经完成必填校验；此处再次收口空值判断，避免弹窗流程绕过表单直接调用接口。
    const username = loginForm.value.username?.trim();
    const password = loginForm.value.password;
    if (!username || !password) {
      throw new Error('Cannot pre-login without a username and password');
    }
    return { username, password };
  };

  /**
   * 构造严格的预登录请求；首次请求尚无验证码和短信上下文，契约要求这些字段提交空字符串。
   */
  const buildPreLoginRequest = (): PreLoginRequest => {
    const credentials = readAccountCredentials();
    // 后端要求六个字段完整出现，预登录阶段尚未产生的验证码与短信字段只能提交空字符串。
    return {
      username: credentials.username,
      password: credentials.password,
      code: '',
      uuid: '',
      phoneNumber: '',
      smsCode: ''
    };
  };

  /**
   * 清空弹窗一次性状态；关闭或重新打开时不允许继续使用旧手机号、短信码和滑块 token。
   */
  const resetSmsVerification = (): void => {
    stopSmsCodeCountdown();
    smsVerificationForm.value = createEmptySmsVerificationForm();
    phoneNumberReadonly.value = false;
    smsVerificationTip.value = '';
    captchaVisible.value = false;
    smsSlider.destroy();
  };

  /**
   * 关闭短信验证弹窗并清理一次性认证状态。
   */
  const closeSmsVerification = (): void => {
    smsVerificationVisible.value = false;
    checkingUser.value = false;
    sendingSmsCode.value = false;
    resetSmsVerification();
  };

  /**
   * 执行账号密码预登录；后端返回 token 时直接建立会话，需要短信码时再打开原验证弹窗。
   *
   */
  const authenticateAccount = async (): Promise<AccountAuthenticationOutcome> => {
    const request = buildPreLoginRequest();
    resetSmsVerification();
    smsVerificationVisible.value = false;
    checkingUser.value = true;
    loading.value = true;

    const [err, response] = await to(preLogin(request));
    checkingUser.value = false;
    loading.value = false;
    if (err || !response) {
      return 'failed';
    }

    const result: PreLoginResult = response.data;
    if (result.needSmsCode) {
      const phoneNumber = result.phoneNumber?.trim();
      if (!phoneNumber) {
        ElMessage.error(t('app.auth.flow.preLoginMissingPhoneNumber'));
        return 'failed';
      }
      phoneNumberReadonly.value = true;
      smsVerificationForm.value = {
        ...smsVerificationForm.value,
        phoneNumber
      };
      smsVerificationTip.value = result.tip?.trim() ?? '';
      smsVerificationVisible.value = true;
      return 'sms-required';
    }

    const loginToken = result.token.trim();
    if (!loginToken) {
      ElMessage.error(t('app.auth.flow.preLoginMissingToken'));
      return 'failed';
    }
    userStore.applyLoginToken(loginToken);
    persistRememberedAccount();
    return 'authenticated';
  };

  /**
   * 生成最终登录请求；手机号和短信验证码来自本次验证弹窗，不能混用历史值。
   * `/login` 不校验图形/滑块验证码（滑块 token 已在 `/sms/code` 一次性核销），不再回传验证码字段。
   */
  const buildLoginPayload = (): LoginData => {
    const credentials = readAccountCredentials();
    const form = smsVerificationForm.value;
    return {
      username: credentials.username,
      password: credentials.password,
      rememberMe: loginForm.value.rememberMe,
      phoneNumber: form.phoneNumber.trim(),
      smsCode: form.smsCode.trim()
    };
  };

  /**
   * 登录成功后按 redirect 语义跳转；外部地址和内部路由统一交给 redirect 工具校验。
   */
  const redirectToTarget = async (): Promise<void> => {
    await redirectAfterLogin(router, redirect.value);
  };

  /**
   * 保存用户选择的记住账号偏好，继续禁止本地持久化密码。
   */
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

  /**
   * 完成短信二次验证后的最终登录请求；失败时保留已发送短信对应的 code/uuid，允许用户更正短信验证码后再次提交。
   */
  const authenticateWithSmsVerification = async (): Promise<boolean> => {
    loading.value = true;
    const [err] = await to(userStore.login(buildLoginPayload()));
    loading.value = false;
    if (!err) {
      persistRememberedAccount();
      return true;
    }
    return false;
  };

  /**
   * 回写账号登录表单；组件通过完整对象更新，避免 rememberMe 等字段在输入时丢失。
   */
  const updateLoginForm = (value: LoginData): void => {
    loginForm.value = value;
  };

  /**
   * 回写短信验证表单；uuid 只由验证码接口更新，组件不展示也不修改该字段。
   */
  const updateSmsVerificationForm = (value: SmsVerificationForm): void => {
    smsVerificationForm.value = value;
  };

  /**
   * 初始化本地账号偏好；图形验证码仅在用户请求发送短信时加载，避免首屏生成未使用的一次性会话。
   */
  const initialize = (): void => {
    restoreLoginData();
  };

  onBeforeUnmount(() => {
    stopSmsCodeCountdown();
  });

  return {
    loginForm,
    loginRules,
    loading,
    checkingUser,
    sendingSmsCode,
    smsVerificationVisible,
    captchaVisible,
    smsSliderVerified: smsSlider.verified,
    smsCodeResendSeconds,
    smsVerificationForm,
    phoneNumberReadonly,
    smsVerificationTip,
    redirectToTarget,
    authenticateAccount,
    closeSmsVerification,
    showCaptcha,
    hideCaptcha,
    sendVerificationSmsCode,
    authenticateWithSmsVerification,
    updateLoginForm,
    updateSmsVerificationForm,
    initialize
  };
}
