<template>
  <el-drawer
    v-model="visible"
    :title="t('app.systemUser.detail.title')"
    :size="680"
    append-to-body
    :close-on-click-modal="true"
    @closed="info = null"
  >
    <el-descriptions v-if="info" v-loading="loading" :column="2" border>
      <el-descriptions-item :label="t('app.systemUser.field.userName')">{{ info.nickName }}</el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.dept')">
        {{ info.deptName || (info.dept && info.dept.deptName) || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.phonenumber')">
        {{ info.phonenumber || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.email')">{{ info.email || '-' }}</el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.loginAccount')">{{ info.userName }}</el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.userStatus')">
        <el-tag :type="info.status === '0' ? 'success' : 'danger'">
          {{ selectDictLabel(sys_normal_disable, info.status) }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.post')">{{ postNames || '-' }}</el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.sex')">
        {{ selectDictLabel(sys_user_sex, info.sex) || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.role')" :span="2">
        {{ roleNames || '-' }}
      </el-descriptions-item>
    </el-descriptions>

    <el-divider />

    <el-descriptions v-if="info" :column="2" border>
      <el-descriptions-item :label="t('app.systemUser.field.createTime')">
        {{ info.createTime || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.updateTime')">
        {{ info.updateTime || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.loginIp')">{{ info.loginIp || '-' }}</el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.loginDate')">
        {{ info.loginDate || '-' }}
      </el-descriptions-item>
      <el-descriptions-item :label="t('app.systemUser.field.remark')" :span="2">
        {{ info.remark || '-' }}
      </el-descriptions-item>
    </el-descriptions>
  </el-drawer>
</template>

<script setup lang="ts">
import type { PostVO } from '@/api/system/post/types';
import type { RoleVO } from '@/api/system/role/types';
import type { UserVO } from '@/api/system/user/types';
import api from '@/api/system/user';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { selectDictLabel } from '@/utils/platform';

const { sys_normal_disable, sys_user_sex } = toRefs(useDict('sys_normal_disable', 'sys_user_sex'));
const { t } = useAppI18n();

const visible = ref(false);
const loading = ref(false);
const info = ref<UserVO | null>(null);
const postOptions = ref<PostVO[]>([]);
const roleOptions = ref<RoleVO[]>([]);
const postIds = ref<string[]>([]);
const roleIds = ref<string[]>([]);

const postNames = computed(() => {
  if (!postOptions.value.length || !postIds.value.length) return '';
  return postOptions.value
    .filter(p => postIds.value.includes(String(p.postId)))
    .map(p => p.postName)
    .join(t('app.profile.listSeparator'));
});

const roleNames = computed(() => {
  if (!roleOptions.value.length || !roleIds.value.length) return '';
  return roleOptions.value
    .filter(r => roleIds.value.includes(String(r.roleId)))
    .map(r => r.roleName)
    .join(t('app.profile.listSeparator'));
});

async function openDrawer(userId: string | number) {
  visible.value = true;
  loading.value = true;
  try {
    const response = await api.getUser(userId);
    const data = response.data;
    const user = data.user;
    if (!user) {
      throw new Error('/system/user/{userId} 响应 data 缺少 user');
    }
    info.value = user ?? null;
    postOptions.value = data.posts || [];
    roleOptions.value = data.roles || [];
    postIds.value = (data.postIds || user.postIds || []).map(String);
    roleIds.value = (data.roleIds || user.roleIds || []).map(String);
  } catch (error) {
    console.error('获取用户信息失败:', error);
  } finally {
    loading.value = false;
  }
}

defineExpose({ openDrawer });
</script>

<style lang="scss" scoped>
:deep(.el-descriptions__label) {
  min-width: 110px;
}
</style>
