<template>
  <div class="p-2 app-container profile-page">
    <el-row :gutter="20" class="profile-grid">
      <el-col :span="6" :xs="24">
        <el-card shadow="hover" class="side-panel profile-summary-card">
          <template #header>
            <div class="panel-heading">
              <div>
                <h3>{{ t('app.profile.summaryTitle') }}</h3>
              </div>
            </div>
          </template>
          <div class="profile-summary">
            <div class="text-center profile-avatar">
              <userAvatar />
            </div>
            <ul class="list-group list-group-striped">
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="user" />
                  <span>{{ t('app.profile.field.userName') }}</span>
                </div>
                <span class="profile-item-value">{{ state.user.userName || '-' }}</span>
              </li>
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="phone" />
                  <span>{{ t('app.profile.field.phonenumber') }}</span>
                </div>
                <span class="profile-item-value">{{ state.user.phonenumber || '-' }}</span>
              </li>
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="email" />
                  <span>{{ t('app.profile.field.email') }}</span>
                </div>
                <span class="profile-item-value">{{ state.user.email || '-' }}</span>
              </li>
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="tree" />
                  <span>{{ t('app.profile.field.dept') }}</span>
                </div>
                <span v-if="deptDisplayName" class="profile-item-value">
                  {{ deptDisplayName }} / {{ state.postGroup }}
                </span>
                <span v-else class="profile-item-value">-</span>
              </li>
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="peoples" />
                  <span>{{ t('app.profile.field.role') }}</span>
                </div>
                <span class="profile-item-value">{{ state.roleGroup || '-' }}</span>
              </li>
              <li class="list-group-item">
                <div class="profile-item-label">
                  <svg-icon icon-class="date" />
                  <span>{{ t('app.profile.field.createTime') }}</span>
                </div>
                <span class="profile-item-value">{{ state.user.createTime || '-' }}</span>
              </li>
            </ul>
          </div>
        </el-card>
      </el-col>
      <el-col :span="18" :xs="24">
        <el-card shadow="hover" class="table-panel profile-main-card">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <h3>{{ t('app.profile.settingsTitle') }}</h3>
                <p>{{ t('app.profile.settingsDescription') }}</p>
              </div>
            </div>
          </template>
          <el-tabs v-model="activeTab" class="profile-tabs">
            <el-tab-pane :label="t('app.profile.basicInfo')" name="userinfo">
              <userInfo :user="userForm" @saved="handleProfileSaved" />
            </el-tab-pane>
            <el-tab-pane :label="t('app.profile.resetPassword')" name="resetPwd">
              <resetPwd />
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="Profile" lang="ts">
import type { UserProfileForm, UserVO } from '@/api/system/user/types';
import { getUserProfile } from '@/api/system/user';
import { useAppI18n } from '@/utils/i18n';
import ResetPwd from './resetPwd.vue';
import UserAvatar from './userAvatar.vue';
import UserInfo from './userInfo.vue';

const activeTab = ref('userinfo');
const { t } = useAppI18n();
/**
 * 个人中心页面状态。
 *
 * @remarks
 * 用户基础资料、角色组和岗位组来自同一个资料接口，分别驱动左侧资料卡和右侧表单。
 */
interface State {
  user: Partial<UserVO>;
  roleGroup: string;
  postGroup: string;
}
const state = ref<State>({
  user: {},
  roleGroup: '',
  postGroup: ''
});

/** 传给资料编辑表单的可编辑副本，保存成功后再同步回页面资料卡。 */
const userForm = ref<Partial<UserProfileForm>>({});

const deptDisplayName = computed(() => state.value.user.deptName ?? state.value.user.dept?.deptName ?? '');

/**
 * 加载当前登录用户资料。
 *
 * @remarks
 * 接口必须返回 `data.user`；缺失时主动抛错，避免个人中心展示空资料并掩盖后端契约问题。
 */
const getUser = async () => {
  const res = await getUserProfile();
  const data = res.data;
  const user = data.user;
  if (!user) {
    throw new Error('/system/user/profile 响应 data 缺少 user');
  }
  // 资料卡和编辑表单使用不同对象，避免表单编辑过程中提前污染展示态。
  state.value.user = user;
  userForm.value = { ...user };
  state.value.roleGroup = data.roleGroup ?? '';
  state.value.postGroup = data.postGroup ?? '';
};

/**
 * 子表单保存成功后同步页面展示资料。
 *
 * @remarks
 * 后端已保存的字段合并回本地状态，避免再次请求前资料卡仍显示旧昵称、邮箱或手机号。
 */
const handleProfileSaved = (profile: UserProfileForm) => {
  state.value.user = {
    ...state.value.user,
    ...profile
  };
  userForm.value = {
    ...userForm.value,
    ...profile
  };
};

onMounted(() => {
  getUser();
});
</script>

<style lang="scss" scoped>
.profile-grid {
  row-gap: 12px;
}

.profile-summary-card,
.profile-main-card {
  height: 100%;
}

.profile-summary {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.profile-avatar {
  margin-bottom: 4px;
}

.profile-item-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.profile-item-value {
  max-width: 58%;
  text-align: right;
  color: var(--el-text-color-secondary);
  word-break: break-word;
}

.profile-summary :deep(.list-group-item) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
}

.profile-tabs :deep(.el-tabs__header) {
  margin-bottom: 18px;
}

.profile-tabs :deep(.el-tabs__nav-wrap::after),
.profile-tabs :deep(.el-tabs__active-bar) {
  display: none;
}

.profile-tabs :deep(.el-tabs__nav) {
  gap: 8px;
}

.profile-tabs :deep(.el-tabs__item) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  min-width: 88px;
  padding: 0 16px;
  border-radius: 10px;
  color: var(--el-text-color-regular);
}

.profile-tabs :deep(.el-tabs__item:nth-child(2)),
.profile-tabs :deep(.el-tabs__item.is-top:first-child),
.profile-tabs :deep(.el-tabs__item.is-top:last-child) {
  padding-left: 16px;
  padding-right: 16px;
}

.profile-tabs :deep(.el-tabs__item.is-active) {
  background: rgba(52, 113, 247, 0.1);
  color: var(--el-color-primary);
}

@media (max-width: 768px) {
  .profile-item-value {
    max-width: 50%;
  }
}

.list-group-striped > .list-group-item {
  border-left: 0;
  border-right: 0;
  border-radius: 0;
  padding-left: 0;
  padding-right: 0;
}

.list-group {
  padding-left: 0px;
  list-style: none;
}

.list-group-item {
  border-bottom: 1px solid #e7eaec;
  border-top: 1px solid #e7eaec;
  margin-bottom: -1px;
  padding: 11px 0px;
  font-size: 13px;
}
</style>
