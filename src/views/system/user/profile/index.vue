<template>
  <div class="p-2 app-container profile-page">
    <section class="profile-workspace">
      <aside class="profile-nav" :aria-label="t('app.profile.tabsLabel')">
        <div class="profile-person">
          <user-avatar />
          <strong>{{ displayName }}</strong>
        </div>

        <div
          class="profile-tab-list"
          role="tablist"
          :aria-label="t('app.profile.tabsLabel')"
          aria-orientation="vertical"
        >
          <button
            v-for="tab in tabs"
            :id="`profile-tab-${tab.name}`"
            :key="tab.name"
            type="button"
            role="tab"
            class="profile-tab"
            :class="{ 'is-active': activeTab === tab.name }"
            :aria-selected="activeTab === tab.name"
            :aria-controls="`profile-panel-${tab.name}`"
            @click="switchTab(tab.name)"
          >
            <span class="profile-tab__rail" aria-hidden="true"></span>
            <span class="profile-tab__icon" aria-hidden="true">
              <component :is="tab.icon" :size="16" :stroke-width="1.9" />
            </span>
            <span class="profile-tab__label">{{ tab.label }}</span>
          </button>
        </div>

        <p class="profile-nav-note">
          <ShieldCheck :size="16" />
          <span>{{ t('app.profile.avatarOnlyNotice') }}</span>
        </p>
      </aside>

      <main class="profile-content">
        <section
          v-show="activeTab === 'basic'"
          id="profile-panel-basic"
          role="tabpanel"
          aria-labelledby="profile-tab-basic"
          class="profile-tab-panel"
        >
          <el-alert
            v-if="profileError"
            class="profile-alert"
            :title="t('app.profile.profileLoadFailed')"
            :description="profileError"
            type="error"
            show-icon
            :closable="false"
          />
          <el-skeleton v-if="profileLoading" animated :rows="7" />
          <div v-else class="profile-info-grid">
            <article v-for="field in profileFields" :key="field.key" class="profile-info-card">
              <div class="profile-info-card__icon">
                <component :is="field.icon" :size="17" />
              </div>
              <div>
                <span>{{ field.label }}</span>
                <strong>{{ field.value }}</strong>
              </div>
            </article>
          </div>
        </section>

        <section
          v-show="activeTab === 'social'"
          id="profile-panel-social"
          role="tabpanel"
          aria-labelledby="profile-tab-social"
          class="profile-tab-panel"
        >
          <el-skeleton v-if="socialLoading && !socialLoaded" animated :rows="5" />
          <el-alert
            v-else-if="socialError"
            :title="t('app.profile.social.loadFailed')"
            :description="socialError"
            type="error"
            show-icon
            :closable="false"
          />
          <el-empty v-else-if="socialAccountCards.length === 0" :description="t('app.profile.social.empty')" />
          <div v-else class="social-account-grid">
            <article
              v-for="account in socialAccountCards"
              :key="account.sourceType"
              class="social-account-card"
              :class="account.toneClass"
            >
              <div class="social-account-card__main">
                <div class="social-avatar">
                  <img :src="account.iconUrl" :alt="account.sourceName" loading="lazy" decoding="async" />
                </div>
                <div class="social-account-card__copy">
                  <div class="social-account-card__title">
                    <strong>{{ account.sourceName }}</strong>
                    <el-tag :type="account.bound ? 'success' : 'info'" effect="light" round>
                      {{ account.bound ? t('app.profile.social.bound') : t('app.profile.social.unbound') }}
                    </el-tag>
                  </div>
                  <p v-if="account.displayName">{{ account.displayName }}</p>
                </div>
              </div>

              <dl v-if="account.bindTime" class="social-account-meta">
                <div>
                  <dt>{{ t('app.profile.social.field.bindTime') }}</dt>
                  <dd>{{ account.bindTime }}</dd>
                </div>
              </dl>

              <div class="social-account-card__actions">
                <el-button
                  type="danger"
                  text
                  bg
                  :loading="unbindingSourceType === account.sourceType"
                  :disabled="!account.bound || socialLoading"
                  @click="handleUnbindSocialAccount(account)"
                >
                  <Unlink :size="15" />
                  <span>{{ t('app.profile.social.unbind') }}</span>
                </el-button>
              </div>
            </article>
          </div>
        </section>
        <section
          v-show="activeTab === 'loginAudit'"
          id="profile-panel-loginAudit"
          role="tabpanel"
          aria-labelledby="profile-tab-loginAudit"
          class="profile-tab-panel"
        >
          <el-skeleton v-if="loginAuditLoading && !loginAuditLoaded" animated :rows="6" />
          <div v-else-if="loginAuditError" class="profile-load-error">
            <el-alert
              :title="t('app.profile.loginAudit.loadFailed')"
              :description="loginAuditError"
              type="error"
              show-icon
              :closable="false"
            />
            <el-button type="primary" plain :loading="loginAuditLoading" @click="handleLoginAuditPagination">
              <RefreshCw :size="15" />
              <span>{{ t('app.profile.loginAudit.refresh') }}</span>
            </el-button>
          </div>
          <div v-else class="login-audit-shell">
            <header class="login-audit-header">
              <div class="login-audit-header__icon" aria-hidden="true">
                <ShieldCheck :size="19" />
              </div>
              <div class="login-audit-header__copy">
                <h2>{{ t('app.profile.loginAudit.title') }}</h2>
                <p>{{ t('app.profile.loginAudit.summary') }}</p>
              </div>
              <div class="login-audit-header__actions">
                <span class="login-audit-total">
                  {{ t('app.profile.loginAudit.total', { total: loginAuditTotal }) }}
                </span>
                <el-button
                  circle
                  text
                  bg
                  :aria-label="t('app.profile.loginAudit.refresh')"
                  :loading="loginAuditLoading"
                  @click="handleLoginAuditPagination"
                >
                  <RefreshCw :size="16" />
                </el-button>
              </div>
            </header>

            <div class="login-audit-scroll" role="region" :aria-label="t('app.profile.loginAudit.title')" tabindex="0">
              <el-empty
                v-if="loginAuditRows.length === 0"
                :description="t('app.profile.loginAudit.empty')"
                :image-size="116"
              />
              <ol v-else class="login-audit-list">
                <li v-for="record in loginAuditRows" :key="record.infoId" class="login-audit-item">
                  <span class="login-audit-item__marker" aria-hidden="true">
                    <Clock3 :size="16" />
                  </span>
                  <div class="login-audit-item__body">
                    <div class="login-audit-item__heading">
                      <div>
                        <div class="login-audit-item__status">
                          <dict-tag :options="statusOptions" :value="record.status" />
                          <el-tag :type="record.online ? 'success' : 'info'" effect="light" round>
                            {{
                              record.online ? t('app.profile.loginAudit.online') : t('app.profile.loginAudit.offline')
                            }}
                          </el-tag>
                        </div>
                        <p>{{ record.msg }}</p>
                      </div>
                      <div class="login-audit-item__actions">
                        <time>{{ record.loginTime }}</time>
                        <el-button
                          type="danger"
                          text
                          bg
                          :disabled="!record.online"
                          :loading="loginAuditForceLogoutInfoId === record.infoId"
                          @click="handleLoginAuditForceLogout(record)"
                        >
                          <LogOut :size="15" />
                          <span>{{ t('app.profile.loginAudit.forceLogout') }}</span>
                        </el-button>
                      </div>
                    </div>
                    <dl class="login-audit-item__meta">
                      <div>
                        <dt>
                          <MapPin :size="14" />
                          {{ t('app.profile.loginAudit.field.ipaddr') }}
                        </dt>
                        <dd>{{ record.ipaddr }}</dd>
                      </div>
                      <div>
                        <dt>
                          <MapPin :size="14" />
                          {{ t('app.profile.loginAudit.field.loginLocation') }}
                        </dt>
                        <dd>{{ record.loginLocation }}</dd>
                      </div>
                      <div>
                        <dt>
                          <Laptop :size="14" />
                          {{ t('app.profile.loginAudit.field.device') }}
                        </dt>
                        <dd>{{ record.os }} / {{ record.browser }}</dd>
                      </div>
                    </dl>
                  </div>
                </li>
              </ol>

              <pagination
                v-show="loginAuditTotal > 0"
                v-model:page="loginAuditQuery.pageNum"
                v-model:limit="loginAuditQuery.pageSize"
                :total="loginAuditTotal"
                @pagination="handleLoginAuditPagination"
              />
            </div>
          </div>
        </section>
      </main>
    </section>
  </div>
</template>

<script setup name="Profile" lang="ts">
import { Clock3, Laptop, LogOut, MapPin, RefreshCw, ShieldCheck, Unlink } from '@lucide/vue';
import { useProfileCenter } from './useProfileCenter';
import UserAvatar from './userAvatar.vue';

const {
  activeTab,
  displayName,
  handleLoginAuditForceLogout,
  handleLoginAuditPagination,
  handleUnbindSocialAccount,
  loginAuditError,
  loginAuditForceLogoutInfoId,
  loginAuditLoaded,
  loginAuditLoading,
  loginAuditQuery,
  loginAuditRows,
  loginAuditTotal,
  profileError,
  profileFields,
  profileLoading,
  socialAccountCards,
  socialError,
  socialLoaded,
  socialLoading,
  statusOptions,
  switchTab,
  tabs,
  t,
  unbindingSourceType
} = useProfileCenter();
</script>

<style lang="scss" scoped>
.profile-page {
  --profile-accent: #2563eb;
  --profile-accent-soft: rgba(37, 99, 235, 0.08);
  --profile-ink: #111827;
  --profile-muted: #64748b;
  --profile-border: rgba(148, 163, 184, 0.24);
  --profile-shadow: 0 18px 44px rgba(15, 23, 42, 0.08);
  height: calc(100vh - 150px);
  min-height: 0;
  overflow: hidden;
  color: var(--profile-ink);
}

.profile-workspace {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: 16px;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.profile-nav,
.profile-content {
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--profile-border);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: var(--profile-shadow);
}

.profile-nav {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  padding: 18px;
}

.profile-person {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 10px 0 18px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
}

.profile-person strong {
  max-width: 100%;
  overflow: hidden;
  color: var(--profile-ink);
  font-size: 18px;
  font-weight: 760;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-tab-list {
  display: grid;
  gap: 8px;
  margin-top: 18px;
  padding: 2px 0;
}

.profile-tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 0 12px 0 10px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: transparent;
  color: #475569;
  font-size: 13px;
  font-weight: 680;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease;
}

.profile-tab__rail {
  position: absolute;
  left: -1px;
  top: 12px;
  bottom: 12px;
  width: 3px;
  border-radius: 999px;
  background: linear-gradient(180deg, #60a5fa 0%, var(--profile-accent) 100%);
  opacity: 0;
  transform: scaleY(0.42);
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.profile-tab__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.88);
  flex: 0 0 auto;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.profile-tab__label {
  min-width: 0;
  overflow: hidden;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-tab:hover {
  border-color: rgba(37, 99, 235, 0.16);
  background: rgba(239, 246, 255, 0.74);
  color: var(--profile-accent);
  box-shadow: 0 10px 24px rgba(37, 99, 235, 0.06);
}

.profile-tab:hover .profile-tab__icon {
  border-color: rgba(37, 99, 235, 0.22);
  background: #ffffff;
  color: var(--profile-accent);
  box-shadow:
    0 8px 18px rgba(37, 99, 235, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  transform: translateY(-1px);
}

.profile-tab.is-active {
  border-color: rgba(37, 99, 235, 0.2);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(239, 246, 255, 0.92) 100%);
  color: var(--profile-accent);
  box-shadow:
    0 14px 30px rgba(37, 99, 235, 0.11),
    inset 0 1px 0 rgba(255, 255, 255, 0.94);
}

.profile-tab.is-active .profile-tab__rail {
  opacity: 1;
  transform: scaleY(1);
}

.profile-tab.is-active .profile-tab__icon {
  border-color: transparent;
  background: linear-gradient(135deg, var(--profile-accent) 0%, #60a5fa 100%);
  color: #ffffff;
  box-shadow: 0 10px 22px rgba(37, 99, 235, 0.22);
}

.profile-tab:active .profile-tab__icon {
  transform: scale(0.97);
}

.profile-tab:focus-visible {
  outline: 0;
  border-color: rgba(37, 99, 235, 0.38);
  box-shadow:
    0 0 0 3px rgba(37, 99, 235, 0.14),
    0 10px 24px rgba(37, 99, 235, 0.08);
}

.profile-nav-note {
  display: flex;
  gap: 8px;
  margin: 16px 2px 0;
  padding: 13px 2px 0;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
  color: var(--profile-muted);
  font-size: 12px;
  line-height: 1.55;
}

.profile-nav-note svg {
  flex: 0 0 auto;
  margin-top: 1px;
  color: var(--profile-accent);
}

.profile-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 24px;
  align-self: stretch;
}

.profile-tab-panel {
  min-height: 0;
  flex: 1;
}

.profile-alert {
  margin-bottom: 14px;
}

.profile-info-grid,
.social-account-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(238px, 1fr));
  gap: 14px;
}

.profile-info-card,
.social-account-card {
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 18px;
  background: #ffffff;
}

.profile-info-card {
  display: flex;
  gap: 13px;
  min-height: 92px;
  padding: 18px;
}

.profile-info-card__icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 13px;
  background: var(--profile-accent-soft);
  color: var(--profile-accent);
  flex: 0 0 auto;
}

.profile-info-card span,
.social-account-meta dt {
  color: var(--profile-muted);
  font-size: 12px;
}

.profile-info-card strong {
  display: block;
  margin-top: 7px;
  color: var(--profile-ink);
  font-size: 15px;
  font-weight: 720;
  line-height: 1.45;
  word-break: break-word;
}

.social-account-card {
  display: grid;
  gap: 16px;
  padding: 18px;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.social-account-card:hover {
  transform: translateY(-2px);
  border-color: rgba(37, 99, 235, 0.4);
  box-shadow: 0 18px 34px rgba(37, 99, 235, 0.12);
}

.social-account-card__main,
.social-account-card__title,
.social-account-card__actions {
  display: flex;
  align-items: center;
}

.social-account-card__main {
  gap: 12px;
}

.social-account-card__title,
.social-account-card__actions {
  justify-content: space-between;
  gap: 10px;
}

.social-account-card__copy {
  min-width: 0;
  flex: 1;
}

.social-account-card__copy strong,
.social-account-card__copy p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.social-account-card__copy p {
  margin: 7px 0 0;
  color: var(--profile-muted);
  font-size: 13px;
}

.social-avatar {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  background: #ffffff;
  box-shadow:
    0 12px 24px rgba(15, 23, 42, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.92);
  overflow: hidden;
  flex: 0 0 auto;
}

.social-avatar img {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.is-dingtalk .social-avatar {
  border-color: rgba(22, 119, 255, 0.18);
  background: #f5f9ff;
}

.is-wechat .social-avatar {
  border-color: rgba(5, 150, 105, 0.16);
  background: #f6fffb;
}

.social-account-meta {
  display: grid;
  gap: 8px;
  margin: 0;
}

.social-account-meta > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.social-account-meta dd {
  margin: 0;
  color: var(--profile-ink);
  font-size: 13px;
  font-weight: 650;
  text-align: right;
  word-break: break-word;
}

.social-account-card__actions {
  padding-top: 2px;
}

.social-account-card__actions :deep(.el-button) {
  margin-left: auto;
  border-radius: 999px;
}

.profile-load-error {
  display: grid;
  gap: 14px;
  justify-items: start;
}

.profile-load-error :deep(.el-button) {
  border-radius: 999px;
}

.login-audit-shell {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 18px;
  height: 100%;
  min-height: 0;
}

.login-audit-scroll {
  min-height: 0;
  padding-right: 6px;
  overflow-y: scroll;
  overscroll-behavior: contain;
  scrollbar-color: transparent transparent;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.login-audit-scroll:focus-visible,
.login-audit-scroll:hover {
  scrollbar-color: rgba(100, 116, 139, 0.46) transparent;
}

.login-audit-scroll::-webkit-scrollbar {
  width: 8px;
}

.login-audit-scroll::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: transparent;
  background-clip: padding-box;
}

.login-audit-scroll:focus-visible::-webkit-scrollbar-thumb,
.login-audit-scroll:hover::-webkit-scrollbar-thumb {
  background-color: rgba(100, 116, 139, 0.46);
}

.login-audit-header {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  border: 1px solid rgba(37, 99, 235, 0.16);
  border-radius: 20px;
  background:
    radial-gradient(circle at right top, rgba(96, 165, 250, 0.18), transparent 38%),
    linear-gradient(135deg, #ffffff 0%, #f7fbff 100%);
  box-shadow: 0 14px 34px rgba(37, 99, 235, 0.07);
}

.login-audit-header__icon,
.login-audit-item__marker {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
}

.login-audit-header__icon {
  width: 44px;
  height: 44px;
  border-radius: 15px;
  background: linear-gradient(135deg, var(--profile-accent) 0%, #60a5fa 100%);
  color: #ffffff;
  box-shadow: 0 12px 24px rgba(37, 99, 235, 0.2);
}

.login-audit-header__copy {
  min-width: 0;
}

.login-audit-header__copy h2,
.login-audit-header__copy p {
  margin: 0;
}

.login-audit-header__copy h2 {
  margin-top: 3px;
  color: var(--profile-ink);
  font-size: 17px;
  font-weight: 760;
  line-height: 1.35;
}

.login-audit-header__copy p {
  margin-top: 5px;
  color: var(--profile-muted);
  font-size: 12px;
  line-height: 1.55;
}

.login-audit-header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.login-audit-header__actions :deep(.el-button) {
  color: var(--profile-accent);
}

.login-audit-total {
  color: var(--profile-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.login-audit-list {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.login-audit-item {
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 12px;
}

.login-audit-item:not(:last-child)::after {
  position: absolute;
  top: 40px;
  bottom: -12px;
  left: 19px;
  width: 1px;
  background: linear-gradient(180deg, rgba(37, 99, 235, 0.28), rgba(148, 163, 184, 0.12));
  content: '';
}

.login-audit-item__marker {
  z-index: 1;
  width: 40px;
  height: 40px;
  border: 5px solid #ffffff;
  border-radius: 50%;
  background: var(--profile-accent-soft);
  color: var(--profile-accent);
  box-shadow: 0 0 0 1px rgba(37, 99, 235, 0.15);
}

.login-audit-item__body {
  min-width: 0;
  padding: 15px 16px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 16px;
  background: #ffffff;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.login-audit-item__body:hover {
  transform: translateY(-1px);
  border-color: rgba(37, 99, 235, 0.34);
  box-shadow: 0 14px 28px rgba(37, 99, 235, 0.09);
}

.login-audit-item__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.login-audit-item__heading > div {
  min-width: 0;
}

.login-audit-item__status,
.login-audit-item__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.login-audit-item__actions {
  flex: 0 0 auto;
}

.login-audit-item__actions :deep(.el-button) {
  border-radius: 999px;
}

.login-audit-item__heading p {
  margin: 7px 0 0;
  overflow: hidden;
  color: var(--profile-ink);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login-audit-item__heading time {
  flex: 0 0 auto;
  color: var(--profile-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.45;
  white-space: nowrap;
}

.login-audit-item__meta {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr) minmax(0, 1.3fr);
  gap: 10px 16px;
  margin: 14px 0 0;
  padding-top: 13px;
  border-top: 1px dashed rgba(148, 163, 184, 0.22);
}

.login-audit-item__meta > div {
  min-width: 0;
}

.login-audit-item__meta dt,
.login-audit-item__meta dd {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login-audit-item__meta dt {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--profile-muted);
  font-size: 11px;
  line-height: 1.4;
}

.login-audit-item__meta dt svg {
  color: var(--profile-accent);
}

.login-audit-item__meta dd {
  margin: 5px 0 0;
  color: var(--profile-ink);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.45;
}

@media (prefers-reduced-motion: reduce) {
  .profile-tab,
  .profile-tab__icon,
  .profile-tab__rail,
  .social-account-card,
  .login-audit-item__body {
    transition: none;
  }

  .profile-tab:hover .profile-tab__icon,
  .profile-tab:active .profile-tab__icon,
  .social-account-card:hover,
  .login-audit-item__body:hover {
    transform: none;
  }
}

@media (max-width: 820px) {
  .profile-page {
    height: auto;
    min-height: calc(100vh - 150px);
    overflow: visible;
  }

  .profile-workspace {
    grid-template-columns: 1fr;
    height: auto;
    min-height: calc(100vh - 150px);
    overflow: visible;
  }

  .profile-nav,
  .profile-content {
    overflow: visible;
  }

  .profile-nav {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 16px;
  }

  .profile-person {
    padding: 0;
    border-bottom: 0;
  }

  .profile-tab-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 0;
  }

  .profile-tab {
    min-height: 44px;
    padding: 0 10px;
  }

  .profile-tab__rail {
    display: none;
  }

  .login-audit-header {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .login-audit-header__actions {
    grid-column: 2;
    justify-content: flex-end;
  }

  .login-audit-item__meta {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-nav-note {
    grid-column: 1 / -1;
    margin-top: 0;
  }

  .profile-content {
    display: block;
  }

  .profile-tab-panel,
  .login-audit-shell {
    min-height: 100%;
  }

  .login-audit-shell {
    height: auto;
  }

  .login-audit-scroll {
    overflow-y: auto;
  }
}

@media (max-width: 640px) {
  .profile-nav {
    grid-template-columns: 1fr;
  }

  .profile-nav,
  .profile-content {
    padding: 18px;
  }

  .profile-tab-list {
    grid-template-columns: 1fr;
  }

  .login-audit-header {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .login-audit-header__actions {
    grid-column: auto;
    justify-content: space-between;
  }

  .login-audit-item__heading {
    display: grid;
    gap: 8px;
  }

  .login-audit-item__actions {
    justify-content: space-between;
  }

  .login-audit-item__heading time {
    white-space: normal;
  }

  .login-audit-item__meta {
    grid-template-columns: 1fr;
  }
}
</style>
