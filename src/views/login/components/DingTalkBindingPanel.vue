<template>
  <div class="binding-page">
    <div class="binding-shell">
      <section class="binding-art" aria-label="绑定安全插画">
        <img :src="lockArtwork" alt="" />
      </section>

      <section class="binding-content" aria-label="用户绑定">
        <div class="language-corner">
          <lang-select />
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

          <el-form ref="formRef" :model="modelValue" :rules="rules" class="binding-form">
            <el-form-item prop="username">
              <el-input
                v-model="username"
                size="large"
                type="text"
                auto-complete="off"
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
                auto-complete="off"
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
            <el-alert
              v-if="fixtureMode"
              class="bind-tip"
              type="warning"
              show-icon
              :closable="false"
              title="当前使用前端开发联调数据，真实接口给到后只替换 OAuth adapter"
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
import lockArtwork from '@/assets/login/lock.png';
import type { DomainBindingForm } from '../types';

const props = defineProps<{
  identity: DingTalkIdentity;
  modelValue: DomainBindingForm;
  rules: ElFormRules;
  loading: boolean;
  errorMessage: string;
  fixtureMode: boolean;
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
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px 88px;
  background: #fff;
}

.binding-shell {
  width: min(1780px, 100%);
  min-height: min(860px, calc(100vh - 128px));
  display: grid;
  grid-template-columns: minmax(360px, 0.82fr) minmax(720px, 1.18fr);
  overflow: hidden;
  border-radius: 22px;
  background: #fff;
}

.binding-art {
  min-height: 760px;
  overflow: hidden;
  background: #eaf3ff;
}

.binding-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.78;
}

.binding-content {
  position: relative;
  padding: 90px 40px 70px;
}

.language-corner {
  position: absolute;
  top: 22px;
  right: 28px;
  width: 104px;
  height: 34px;
  color: #303133;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.binding-content h2 {
  margin: 0 0 76px;
  color: #303133;
  font-size: 42px;
  line-height: 1.2;
  text-align: center;
}

.binding-grid {
  display: grid;
  grid-template-columns: minmax(300px, 384px) minmax(420px, 1fr);
  gap: 80px;
  align-items: center;
}

.identity-card {
  min-height: 532px;
  padding: 40px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid #d8dce4;
  border-radius: 8px;
  text-align: center;
}

.avatar-wrap {
  position: relative;
  width: 120px;
  height: 120px;
  margin-bottom: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #eef6ff, #d9e9ff);
  overflow: visible;
}

.avatar-wrap > img,
.avatar-wrap > span {
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #176de6;
  font-size: 52px;
  font-weight: 700;
  object-fit: cover;
}

.avatar-wrap i {
  position: absolute;
  right: -4px;
  bottom: 0;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #1688ff;
}

.avatar-wrap i img {
  width: 26px;
  height: 26px;
}

.identity-card strong {
  color: #303133;
  font-size: 36px;
  line-height: 1.2;
}

.identity-card p {
  margin: 24px 0 0;
  color: #303133;
  font-size: 24px;
}

.identity-card small {
  margin-top: 68px;
  color: #606266;
  font-size: 16px;
}

.binding-form :deep(.el-form-item) {
  margin-bottom: 40px;
}

.binding-form :deep(.el-input__wrapper) {
  min-height: 88px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px #d8dce4 inset;
}

.binding-form :deep(.el-input__inner) {
  font-size: 24px;
}

.input-icon {
  width: 24px;
  height: 24px;
  color: #7b7f86;
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -16px 0 36px;
  color: #176de6;
  font-size: 24px;
}

.bind-button {
  width: 100%;
  height: 88px;
  border-radius: 8px;
  font-size: 32px;
  font-weight: 700;
  background: #176de6;
  border-color: #176de6;
}

.bind-tip {
  margin-top: 18px;
}

@media (max-width: 960px) {
  .binding-page {
    padding: 24px 14px 80px;
  }

  .binding-shell {
    grid-template-columns: 1fr;
  }

  .binding-art {
    min-height: 320px;
  }

  .binding-grid {
    grid-template-columns: 1fr;
    gap: 34px;
  }
}

@media (max-width: 640px) {
  .binding-art {
    display: none;
  }

  .binding-content {
    padding: 72px 18px 36px;
  }

  .binding-content h2 {
    margin-bottom: 38px;
    font-size: 32px;
  }

  .identity-card {
    min-height: 360px;
  }

  .binding-form :deep(.el-input__wrapper),
  .bind-button {
    min-height: 58px;
    height: 58px;
  }
}
</style>
