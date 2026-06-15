import { ref } from 'vue';
import { bindDingTalkAccount } from '@/api/oauth';
import { simulateDingTalkBinding } from '@/api/oauth/dev-fixture';
import type { DingTalkBindOutcome, DingTalkBindRequest, DingTalkIdentity } from '@/api/oauth/types';
import type { DomainBindingForm } from '../types';

const buildBindRequest = (identity: DingTalkIdentity, form: DomainBindingForm): DingTalkBindRequest => {
  return {
    dingTalkUserId: identity.dingTalkUserId,
    dingTalkUsername: identity.dingTalkUsername,
    adUsername: form.username.trim(),
    adPassword: form.password,
    openId: identity.openId,
    accessCode: identity.accessCode,
    unionId: identity.unionId
  };
};

/**
 * 管理钉钉身份与域账号绑定，真实接口和开发联调 fixture 显式分流。
 */
export function useDingTalkBinding() {
  const loading = ref(false);
  const errorMessage = ref('');

  const bindWithRealService = async (identity: DingTalkIdentity, form: DomainBindingForm): Promise<DingTalkBindOutcome> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      return await bindDingTalkAccount(buildBindRequest(identity, form));
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const bindWithFixture = async (identity: DingTalkIdentity, form: DomainBindingForm): Promise<DingTalkBindOutcome> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      return await simulateDingTalkBinding(buildBindRequest(identity, form));
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    errorMessage,
    bindWithRealService,
    bindWithFixture
  };
}
