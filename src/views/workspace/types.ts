import type { Component, CSSProperties } from 'vue';
import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';

export type WorkspaceMetricTone = 'blue' | 'green' | 'orange' | 'violet';

export type WorkspaceMetricKey = 'total' | 'online' | 'todayVisits' | 'pending';

export type WorkspaceAppCardVariant = 'recent' | 'favorite' | 'catalog';

export interface WorkspaceMetric {
  key: WorkspaceMetricKey;
  label: string;
  value: number;
  caption: string;
  tone: WorkspaceMetricTone;
  icon: Component;
}

export interface WorkspaceCategoryOption {
  value: string;
  label: string;
  count: number;
}

export interface WorkspaceDashboardState {
  loading: boolean;
  errorMessage: string;
  allApplications: UserOAuthAppVO[];
  recentApps: UserOAuthAppVO[];
  favoriteApps: UserOAuthAppVO[];
  applicationTotal: number;
}

export type WorkspaceMetricValues = Record<WorkspaceMetricKey, number>;

export type CardDelayStyle = Record<'--card-delay', string>;

export interface LogoStyle extends CSSProperties {
  '--app-logo-color': string;
  '--app-logo-soft': string;
  '--app-logo-ring': string;
  '--app-logo-shadow': string;
}
