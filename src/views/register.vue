<template>
  <div class="register">
    <div class="register-shell">
      <section class="register-brand">
        <span class="brand-pill">{{ $t('app.register.brandPill') }}</span>
        <h1 class="brand-title">{{ $t('app.register.brandTitle') }}</h1>
        <p class="brand-desc">
          {{ $t('app.register.brandDescLine1') }}
          <br />
          {{ $t('app.register.brandDescLine2') }}
        </p>
        <div class="brand-highlights">
          <span v-for="item in highlights" :key="item" class="highlight-chip">{{ item }}</span>
        </div>
        <div class="brand-metrics">
          <article v-for="item in quickStats" :key="item.label" class="metric-card">
            <strong>{{ item.value }}</strong>
            <span>{{ item.label }}</span>
          </article>
        </div>
      </section>

      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="register-form">
        <div class="title-box">
          <div>
            <p class="eyebrow">{{ $t('app.register.eyebrow') }}</p>
            <h3 class="title">{{ title }}</h3>
            <p class="subtitle">{{ $t('app.register.subtitle') }}</p>
          </div>
          <lang-select />
        </div>

        <el-form-item prop="username">
          <el-input
            v-model="registerForm.username"
            type="text"
            size="large"
            auto-complete="off"
            :placeholder="$t('register.username')"
          >
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            size="large"
            auto-complete="off"
            :placeholder="$t('register.password')"
            @keyup.enter="handleRegister"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            size="large"
            auto-complete="off"
            :placeholder="$t('register.confirmPassword')"
            @keyup.enter="handleRegister"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <div class="form-meta">
          <span class="register-tip">{{ $t('app.register.registerTip') }}</span>
          <router-link class="link-type" :to="'/login'">{{ $t('register.switchLoginPage') }}</router-link>
        </div>

        <el-form-item class="submit-row">
          <el-button
            :loading="loading"
            size="large"
            type="primary"
            class="submit-button"
            @click.prevent="handleRegister"
          >
            <span v-if="!loading">{{ $t('register.register') }}</span>
            <span v-else>{{ $t('register.registering') }}</span>
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="el-register-footer">
      <span>{{ $t('app.register.copyright', { year: currentYear }) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { to } from 'await-to-js';
import { useI18n } from 'vue-i18n';
import { register } from '@/api/login';
import { RegisterForm } from '@/api/types';

const title = import.meta.env.VITE_APP_TITLE;
const currentYear = new Date().getFullYear();
const router = useRouter();

const { t } = useI18n();
const quickStats = computed(() => [
  { label: t('app.register.metricPermissionLabel'), value: t('app.register.metricPermissionValue') },
  { label: t('app.register.metricStackLabel'), value: t('app.register.metricStackValue') },
  { label: t('app.register.metricUiLabel'), value: t('app.register.metricUiValue') }
]);
const highlights = computed(() => [
  t('app.register.highlightTech'),
  t('app.register.highlightMenu'),
  t('app.register.highlightLayout'),
  t('app.register.highlightTheme')
]);

/** 注册接口提交的账号资料，`userType` 固定沿用后端系统用户注册契约。 */
const registerForm = ref<RegisterForm>({
  username: '',
  password: '',
  confirmPassword: '',
  userType: 'sys_user'
});

/**
 * 校验二次输入密码。
 *
 * @remarks
 * Element Plus 表单校验器使用 callback 协议，这里不能改成抛错，否则表单项不会按组件约定展示错误状态。
 */
const equalToPassword = (rule: any, value: string, callback: any) => {
  if (registerForm.value.password !== value) {
    callback(new Error(t('register.rule.confirmPassword.equalToPassword')));
  } else {
    callback();
  }
};

const registerRules: ElFormRules = {
  username: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.username.required')
    },
    {
      min: 2,
      max: 20,
      message: t('register.rule.username.length', { min: 2, max: 20 }),
      trigger: 'blur'
    }
  ],
  password: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.password.required')
    },
    {
      min: 5,
      max: 20,
      message: t('register.rule.password.length', { min: 5, max: 20 }),
      trigger: 'blur'
    },
    {
      pattern: /^[^<>"'|\\]+$/,
      message: t('register.rule.password.pattern', {
        strings: '< > " \' \\ |'
      }),
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    {
      required: true,
      trigger: 'blur',
      message: t('register.rule.confirmPassword.required')
    },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ]
};
const loading = ref(false);
const registerRef = ref<ElFormInstance>();

/**
 * 提交注册表单并在成功后回到登录页。
 *
 * @remarks
 * 只有表单校验通过才调用注册接口；接口失败时恢复按钮加载态，成功提示确认后再跳转，避免用户错过注册账号信息。
 */
const handleRegister = () => {
  registerRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      loading.value = true;
      const [err] = await to(register(registerForm.value));
      if (!err) {
        const username = registerForm.value.username;
        await ElMessageBox.alert(t('register.registerSuccess', { username }), t('app.modal.systemTip'), {
          type: 'success'
        });
        await router.push('/login');
      } else {
        loading.value = false;
      }
    }
  });
};
</script>

<style lang="scss" scoped>
.register {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px 88px;
  background:
    radial-gradient(circle at 12% 12%, rgba(52, 113, 247, 0.22), transparent 24%),
    radial-gradient(circle at 88% 18%, rgba(14, 165, 233, 0.18), transparent 24%),
    linear-gradient(135deg, #071120 0%, #0f1b33 42%, #15345f 100%);
}

.register-shell {
  width: min(1180px, 100%);
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(360px, 440px);
  gap: 26px;
  align-items: stretch;
}

.register-brand,
.register-form {
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 30px 80px rgba(2, 8, 23, 0.32);
  backdrop-filter: blur(18px);
}

.register-brand {
  padding: 42px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #eef4ff;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02)),
    linear-gradient(135deg, rgba(52, 113, 247, 0.32), rgba(15, 23, 42, 0.24));
}

.brand-pill {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.brand-title {
  margin: 22px 0 14px;
  font-size: clamp(34px, 4vw, 52px);
  line-height: 1.08;
  letter-spacing: -0.03em;
}

.brand-desc {
  margin: 0;
  max-width: 580px;
  color: rgba(226, 232, 240, 0.88);
  font-size: 15px;
  line-height: 1.8;
}

.brand-highlights {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 28px 0 34px;
}

.highlight-chip {
  padding: 9px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fbff;
  font-size: 13px;
}

.brand-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  padding: 18px 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;

  strong {
    font-size: 24px;
    color: #fff;
  }

  span {
    color: rgba(226, 232, 240, 0.72);
    font-size: 13px;
  }
}

.register-form {
  width: 100%;
  padding: 34px 30px 26px;
  z-index: 1;
  background: var(--app-surface-bg);
}

.title-box {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 28px;

  .eyebrow {
    margin: 0 0 8px;
    color: var(--app-accent-strong);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .title {
    margin: 0;
    color: var(--app-text-title);
    font-weight: 700;
    font-size: 30px;
    letter-spacing: -0.03em;
  }

  .subtitle {
    margin: 8px 0 0;
    color: var(--app-text-muted);
    font-size: 14px;
    line-height: 1.7;
  }

  :deep(.lang-select--style) {
    line-height: 0;
    color: var(--app-text-muted);
    padding: 10px;
    border-radius: 14px;
    background: var(--app-elevated-soft-bg);
    border: 1px solid var(--app-surface-border);
  }
}

.register-form .el-input {
  height: 48px;
}

.register-form .input-icon {
  height: 46px;
  width: 14px;
  margin-left: 0;
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: -2px 0 18px;
}

.register-tip {
  color: var(--app-text-muted);
  font-size: 13px;
}

.submit-row {
  margin-bottom: 0;
}

.submit-button {
  width: 100%;
  height: 50px;
  border-radius: 16px;
  box-shadow: 0 18px 34px rgba(52, 113, 247, 0.22);
}

.register-form :deep(.el-input__wrapper) {
  min-height: 48px;
  background-color: var(--el-bg-color);
  border-radius: 16px;
  box-shadow: 0 0 0 1px var(--app-surface-border) inset;
}

.register-form :deep(.el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px rgba(52, 113, 247, 0.24) inset,
    0 0 0 4px rgba(52, 113, 247, 0.12);
}

.el-register-footer {
  height: 40px;
  line-height: 40px;
  position: fixed;
  bottom: 0;
  width: 100%;
  text-align: center;
  color: rgba(226, 232, 240, 0.68);
  font-size: 12px;
  letter-spacing: 0.08em;
}

@media (max-width: 960px) {
  .register {
    padding: 24px 14px 80px;
  }

  .register-shell {
    grid-template-columns: 1fr;
  }

  .register-brand {
    padding: 28px 24px;
  }

  .brand-metrics {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .register-brand {
    display: none;
  }

  .register-form {
    padding: 26px 18px 20px;
  }

  .title-box {
    flex-direction: column;
  }

  .form-meta {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
