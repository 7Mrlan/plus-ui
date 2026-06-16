<template>
  <div class="binding-page">
    <div class="binding-shell">
      <section class="binding-art" aria-label="绑定安全插画">
        <img :src="bindingArtwork" alt="" />
      </section>

      <section class="binding-content" aria-label="用户绑定">
        <div class="language-corner">
          <LoginLanguageSelect />
        </div>
        <h2>用户绑定</h2>

        <div class="binding-grid">
          <article class="identity-card">
            <div class="avatar-wrap">
              <img v-if="identity.avatar" :src="identity.avatar" alt="" />
              <span v-else>{{ identity.dingTalkUsername.slice(0, 1) }}</span>
              <i><img :src="dingtalkIcon" alt="" /></i>
            </div>
            <strong>{{ identity.dingTalkUsername }}</strong>
            <p>{{ identity.email || 'zhangxiaoxiao@company.com' }}</p>
            <p>{{ identity.department || '研发中心' }} / {{ identity.title || '高级开发工程师' }}</p>
            <small>上次登录：{{ identity.lastLoginTime || '等待后端返回' }}</small>
          </article>

          <div class="binding-divider" aria-hidden="true"></div>

          <el-form ref="formRef" :model="modelValue" :rules="rules" class="binding-form">
            <el-form-item prop="username">
              <el-input
                v-model="username"
                size="large"
                type="text"
                autocomplete="username"
                name="domainBindingUsername"
                placeholder="请输入工号/邮箱/手机号"
                @keyup.enter="submit"
              >
                <template #prefix><svg-icon icon-class="user" class="input-icon" /></template>
              </el-input>
            </el-form-item>

            <el-form-item prop="password">
              <el-input
                v-model="password"
                size="large"
                type="password"
                autocomplete="current-password"
                name="domainBindingPassword"
                placeholder="请输入密码"
                show-password
                @keyup.enter="submit"
              >
                <template #prefix><svg-icon icon-class="password" class="input-icon" /></template>
              </el-input>
            </el-form-item>

            <div class="form-meta">
              <el-checkbox v-model="rememberMe">记住我</el-checkbox>
              <span>忘记密码?</span>
            </div>

            <el-button type="primary" size="large" class="bind-button" :loading="loading" @click.prevent="submit">
              绑定
            </el-button>

            <el-alert
              class="bind-tip"
              type="info"
              show-icon
              :closable="false"
              title="绑定成功后，系统将使用该域账户为您自动登录"
            />
            <el-alert v-if="errorMessage" class="bind-tip" type="error" show-icon :closable="false" :title="errorMessage" />
          </el-form>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DingTalkIdentity } from '@/api/oauth/types';
import dingtalkIcon from '@/assets/login/dingtalk.svg';
import bindingArtwork from '@/assets/login/design-bind.png';
import type { DomainBindingForm } from '../types';
import LoginLanguageSelect from './LoginLanguageSelect.vue';

const props = defineProps<{
  identity: DingTalkIdentity;
  modelValue: DomainBindingForm;
  rules: ElFormRules;
  loading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: DomainBindingForm): void;
  (e: 'submit'): void;
}>();

const formRef = ref<ElFormInstance>();

const username = computed<string>({
  get: () => props.modelValue.username,
  set: value => emit('update:modelValue', { ...props.modelValue, username: value })
});

const password = computed<string>({
  get: () => props.modelValue.password,
  set: value => emit('update:modelValue', { ...props.modelValue, password: value })
});

const rememberMe = computed<boolean>({
  get: () => props.modelValue.rememberMe,
  set: value => emit('update:modelValue', { ...props.modelValue, rememberMe: value })
});

const submit = (): void => {
  void formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit('submit');
      return;
    }
    ElMessage.warning('请先填写域账号和密码');
  });
};
</script>

<style lang="scss" scoped>
.binding-page {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  overflow: hidden;
  background: #fff;
}

.binding-shell {
  --binding-y: min(calc(100vw / 1920), calc(100vh / 1177));
  --binding-y: min(calc(100vw / 1920), calc(100dvh / 1177));

  width: 100%;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 41.666667%) minmax(0, 58.333333%);
  container-type: inline-size;
  overflow: hidden;
  background: #fff;
}

.binding-art {
  position: relative;
  min-height: 0;
  height: calc(var(--binding-y) * 1080);
  align-self: start;
  overflow: hidden;
  background: #fff;
}

.binding-art img {
  position: absolute;
  top: 0;
  left: 0;
  width: 240%;
  max-width: none;
  height: calc(var(--binding-y) * 1177);
  transform: none;
}

.binding-content {
  position: relative;
  min-height: 0;
  padding: calc(var(--binding-y) * 212) 2.083333cqw calc(var(--binding-y) * 70) 0.833333cqw;
  overflow: hidden;
  border-radius: 22px 0 0 22px;
  background: #fff;
}

.language-corner {
  position: absolute;
  top: 1.25cqw;
  right: 1.875cqw;
}

.binding-content h2 {
  margin: 0 0 calc(var(--binding-y) * 76);
  color: #303133;
  font-size: calc(var(--binding-y) * 42);
  line-height: 1.2;
  font-weight: 500;
  text-align: center;
}

.binding-grid {
  display: grid;
  grid-template-columns: 20cqw 1px 31.25cqw;
  gap: 2.057292cqw;
  align-items: start;
  justify-content: start;
}

.identity-card {
  width: 100%;
  min-height: calc(var(--binding-y) * 532);
  padding: calc(var(--binding-y) * 40) 1.25cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  border: 1px solid #d8dce4;
  border-radius: 8px;
  text-align: center;
}

.binding-divider {
  position: relative;
  width: 1px;
  height: 100%;
  min-height: calc(var(--binding-y) * 532);
}

.binding-divider::before,
.binding-divider::after {
  content: '';
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}

.binding-divider::before {
  top: 0;
  bottom: 0;
  width: 1px;
  background: #dbe1ea;
  opacity: 0.72;
  mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
}

.binding-divider::after {
  top: 31%;
  bottom: 31%;
  width: 4px;
  background: #dbe1ea;
  border-radius: 999px;
  opacity: 0.38;
  filter: blur(0.35px);
  mask-image: linear-gradient(180deg, transparent 0%, #000 24%, #000 76%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 24%, #000 76%, transparent 100%);
}

.avatar-wrap {
  position: relative;
  width: calc(var(--binding-y) * 120);
  height: calc(var(--binding-y) * 120);
  margin-bottom: calc(var(--binding-y) * 72);
  border-radius: 50%;
  background: linear-gradient(135deg, #eef6ff, #d9e9ff);
  overflow: visible;
}

.avatar-wrap > img,
.avatar-wrap > span {
  width: calc(var(--binding-y) * 120);
  height: calc(var(--binding-y) * 120);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #176de6;
  font-size: calc(var(--binding-y) * 52);
  font-weight: 700;
  object-fit: cover;
}

.avatar-wrap i {
  position: absolute;
  right: -4px;
  bottom: 0;
  width: calc(var(--binding-y) * 42);
  height: calc(var(--binding-y) * 42);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #1688ff;
}

.avatar-wrap i img {
  width: calc(var(--binding-y) * 26);
  height: calc(var(--binding-y) * 26);
}

.identity-card strong {
  color: #303133;
  font-size: calc(var(--binding-y) * 36);
  line-height: 1.2;
  font-weight: 700;
}

.identity-card p {
  margin: calc(var(--binding-y) * 24) 0 0;
  color: #303133;
  font-size: calc(var(--binding-y) * 24);
  line-height: 1.4;
}

.identity-card small {
  margin-top: auto;
  color: #606266;
  font-size: calc(var(--binding-y) * 16);
  line-height: 1.4;
}

.binding-form :deep(.el-form-item) {
  margin-bottom: calc(var(--binding-y) * 40);
}

.binding-form :deep(.el-input__wrapper) {
  min-height: calc(var(--binding-y) * 88);
  border-radius: 8px;
  box-shadow: 0 0 0 1px #d8dce4 inset;
  background: #fff;
}

.binding-form :deep(.el-input__inner) {
  font-size: calc(var(--binding-y) * 24);
  background: transparent;
}

.input-icon {
  width: calc(var(--binding-y) * 24);
  height: calc(var(--binding-y) * 24);
  color: #7b7f86;
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: calc(var(--binding-y) * -12) 0 calc(var(--binding-y) * 36);
  color: #176de6;
  font-size: calc(var(--binding-y) * 24);
  line-height: 1.35;
}

.binding-form :deep(.el-checkbox__label) {
  color: #303133;
  font-size: calc(var(--binding-y) * 24);
}

.bind-button {
  width: 100%;
  height: calc(var(--binding-y) * 88);
  border-radius: 8px;
  font-size: calc(var(--binding-y) * 32);
  font-weight: 700;
  background: #176de6;
  border-color: #176de6;
}

.bind-tip {
  margin-top: calc(var(--binding-y) * 18);
  height: calc(var(--binding-y) * 44);
  align-items: center;
  border: 0;
  border-radius: 4px;
}

.bind-tip.el-alert--info {
  color: #176de6;
  background: #eaf3ff;
}

.bind-tip.el-alert--info :deep(.el-alert__title),
.bind-tip.el-alert--info :deep(.el-alert__icon) {
  color: #176de6;
  font-size: calc(var(--binding-y) * 16);
}

@media (max-width: 960px) {
  .binding-page {
    padding: 0;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: #fff;
  }

  .binding-shell {
    width: 100%;
    aspect-ratio: auto;
    height: 100vh;
    height: 100dvh;
    min-height: 0;
    display: block;
    overflow: hidden;
    background: #fff;
  }

  .binding-art {
    display: none;
  }

  .binding-content {
    height: 100vh;
    height: 100dvh;
    min-height: 0;
    padding: 28px 28px 32px;
    overflow-x: hidden;
    overflow-y: auto;
    border-radius: 0;
    background: #fff;
  }

  .language-corner {
    top: 18px;
    right: clamp(16px, 4vw, 32px);
  }

  .binding-content h2 {
    margin: 0 0 28px;
    font-size: 30px;
  }

  .binding-grid {
    grid-template-columns: 1fr;
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    gap: 20px;
    justify-content: stretch;
  }

  .binding-divider {
    display: none;
  }

  .identity-card {
    width: auto;
    min-height: 220px;
    padding: 24px 18px;
  }

  .binding-form {
    min-width: 0;
  }

  .avatar-wrap {
    width: 72px;
    height: 72px;
    margin-bottom: 18px;
  }

  .avatar-wrap > img,
  .avatar-wrap > span {
    width: 72px;
    height: 72px;
    font-size: 32px;
  }

  .avatar-wrap i {
    width: 28px;
    height: 28px;
  }

  .avatar-wrap i img {
    width: 18px;
    height: 18px;
  }

  .identity-card strong {
    font-size: 24px;
  }

  .identity-card p {
    margin-top: 10px;
    font-size: 16px;
  }

  .identity-card small {
    font-size: 12px;
  }

  .binding-form :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  .binding-form :deep(.el-input__wrapper) {
    min-height: 58px;
  }

  .binding-form :deep(.el-input__inner),
  .form-meta,
  .binding-form :deep(.el-checkbox__label) {
    font-size: 16px;
  }

  .input-icon {
    width: 18px;
    height: 18px;
  }

  .form-meta {
    margin: -4px 0 20px;
  }

  .bind-button {
    height: 58px;
    font-size: 22px;
  }

  .bind-tip {
    height: 36px;
    margin-top: 10px;
  }

  .bind-tip.el-alert--info :deep(.el-alert__title),
  .bind-tip.el-alert--info :deep(.el-alert__icon) {
    font-size: 12px;
  }
}

@media (max-width: 640px) {
  .binding-page,
  .binding-shell {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
    overflow: hidden;
    background: #fff;
  }

  .binding-content {
    height: 100vh;
    height: 100dvh;
    min-height: 0;
    padding: 68px 18px 24px;
    overflow-x: hidden;
    overflow-y: auto;
    border-radius: 0;
    background: #fff;
  }

  .binding-content h2 {
    margin-bottom: 24px;
    font-size: 30px;
  }

  .identity-card {
    min-height: 210px;
  }

  .binding-form :deep(.el-input__wrapper),
  .bind-button {
    min-height: 58px;
    height: 58px;
  }
}
</style>
