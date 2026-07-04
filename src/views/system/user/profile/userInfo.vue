<template>
  <el-form ref="userRef" :model="userForm" :rules="rules" label-width="80px" class="profile-form">
    <el-form-item :label="t('app.profile.field.nickName')" prop="nickName">
      <el-input v-model="userForm.nickName" maxlength="30" />
    </el-form-item>
    <el-form-item :label="t('app.profile.field.phonenumber')" prop="phonenumber">
      <el-input v-model="userForm.phonenumber" maxlength="11" />
    </el-form-item>
    <el-form-item :label="t('app.systemUser.field.email')" prop="email">
      <el-input v-model="userForm.email" maxlength="50" />
    </el-form-item>
    <el-form-item :label="t('app.profile.field.sex')">
      <el-radio-group v-model="userForm.sex">
        <el-radio v-for="dict in sys_user_sex" :key="dict.value" :value="dict.value">
          {{ dict.label }}
        </el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item class="profile-form__actions">
      <el-button type="primary" @click="submit">{{ t('app.profile.save') }}</el-button>
      <el-button @click="close">{{ t('app.profile.close') }}</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import type { UserProfileForm } from '@/api/system/user/types';
import { updateUserProfile } from '@/api/system/user';
import modal from '@/plugins/modal';
import tab from '@/plugins/tab';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';

const { sys_user_sex } = toRefs(useDict('sys_user_sex'));
const { t } = useAppI18n();
const props = defineProps<{
  /** 父组件传入的个人资料快照，组件会复制成编辑副本后再保存。 */
  user: Partial<UserProfileForm>;
}>();
const emit = defineEmits<{
  /** 个人资料保存成功后返回已提交资料，父组件据此同步资料卡。 */
  saved: [profile: UserProfileForm];
}>();
/** 个人资料编辑副本，来自父组件资料接口，保存成功前不直接修改父级展示态。 */
const userForm = ref<Partial<UserProfileForm>>({});
const userRef = ref<ElFormInstance>();
// 个人资料校验保护昵称、邮箱和手机号格式，避免保存后影响顶部用户信息展示。
const rules = computed<ElFormRules>(() => ({
  nickName: [{ required: true, message: t('app.systemUser.rule.nickNameRequired'), trigger: 'blur' }],
  email: [
    { required: true, message: t('app.systemUser.rule.emailRequired'), trigger: 'blur' },
    {
      type: 'email',
      message: t('app.systemUser.rule.emailInvalid'),
      trigger: ['blur', 'change']
    }
  ],
  phonenumber: [
    {
      required: true,
      message: t('app.systemUser.rule.phoneRequired'),
      trigger: 'blur'
    },
    {
      pattern: /^1[3456789][0-9]\d{8}$/,
      message: t('app.systemUser.rule.phoneInvalid'),
      trigger: 'blur'
    }
  ]
}));

watch(
  () => props.user,
  value => {
    userForm.value = { ...value };
  },
  { immediate: true, deep: true }
);

/** 保存个人资料；成功后把已保存资料通知父组件同步资料卡。 */
const submit = () => {
  userRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      const profile: UserProfileForm = {
        nickName: userForm.value.nickName,
        phonenumber: userForm.value.phonenumber,
        email: userForm.value.email,
        sex: userForm.value.sex
      };
      await updateUserProfile(profile);
      emit('saved', profile);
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

.profile-form :deep(.el-radio-group) {
  gap: 16px;
}

.profile-form :deep(.el-button) {
  border-radius: 10px;
}

.profile-form__actions :deep(.el-form-item__content) {
  display: flex;
  gap: 8px;
}
</style>
