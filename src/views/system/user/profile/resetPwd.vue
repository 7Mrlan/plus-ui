<template>
  <el-form ref="pwdRef" :model="user" :rules="rules" label-width="80px" class="profile-form">
    <el-form-item :label="t('app.profile.oldPassword')" prop="oldPassword">
      <el-input
        v-model="user.oldPassword"
        :placeholder="t('app.profile.oldPasswordPlaceholder')"
        type="password"
        show-password
      />
    </el-form-item>
    <el-form-item :label="t('app.profile.newPassword')" prop="newPassword">
      <el-input
        v-model="user.newPassword"
        :placeholder="t('app.profile.newPasswordPlaceholder')"
        type="password"
        show-password
      />
    </el-form-item>
    <el-form-item :label="t('app.profile.confirmPassword')" prop="confirmPassword">
      <el-input
        v-model="user.confirmPassword"
        :placeholder="t('app.profile.confirmPasswordPlaceholder')"
        type="password"
        show-password
      />
    </el-form-item>
    <el-form-item class="profile-form__actions">
      <el-button type="primary" @click="submit">{{ t('app.profile.save') }}</el-button>
      <el-button @click="close">{{ t('app.profile.close') }}</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import type { FormItemRule } from 'element-plus';
import type { ResetPwdForm } from '@/api/system/user/types';
import { updateUserPwd } from '@/api/system/user';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useAppI18n } from '@/utils/i18n';

const pwdRef = ref<ElFormInstance>();
const { t } = useAppI18n();
const user = ref<ResetPwdForm>({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

type ValidateCallback = (error?: Error) => void;

/**
 * 校验确认密码与新密码一致。
 *
 * @remarks
 * Element Plus 自定义校验器使用 callback 协议，不能改成直接抛错，否则表单项不会按组件约定展示错误状态。
 */
const equalToPassword = (_rule: FormItemRule, value: string, callback: ValidateCallback): void => {
  if (user.value.newPassword !== value) {
    callback(new Error(t('app.profile.passwordMismatch')));
  } else {
    callback();
  }
};
// 修改密码校验必须同时约束旧密码、新密码和确认密码，避免提交半完整凭据。
const rules = computed<ElFormRules>(() => ({
  oldPassword: [{ required: true, message: t('app.profile.oldPasswordRequired'), trigger: 'blur' }],
  newPassword: [
    { required: true, message: t('app.profile.newPasswordRequired'), trigger: 'blur' },
    {
      min: 6,
      max: 20,
      message: t('app.systemUser.rule.passwordLengthShort'),
      trigger: 'blur'
    },
    {
      pattern: /^[^<>"'|\\]+$/,
      message: t('app.systemUser.rule.illegalCharacters'),
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: t('app.profile.confirmPasswordRequired'), trigger: 'blur' },
    {
      required: true,
      validator: equalToPassword,
      trigger: 'blur'
    }
  ]
}));

/** 提交密码修改；成功后关闭当前页签，要求用户重新按新密码进入系统。 */
const submit = () => {
  pwdRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      await updateUserPwd(user.value.oldPassword, user.value.newPassword);
      modal.msgSuccess(t('app.profile.profileUpdated'));
    }
  });
};
/** 关闭按钮 */
const close = () => {
  tab.closePage();
};
</script>

<style lang="scss" scoped>
.profile-form {
  max-width: 520px;
}

.profile-form :deep(.el-input__wrapper) {
  border-radius: 12px;
}

.profile-form :deep(.el-button) {
  border-radius: 10px;
}

.profile-form__actions :deep(.el-form-item__content) {
  display: flex;
  gap: 8px;
}
</style>
