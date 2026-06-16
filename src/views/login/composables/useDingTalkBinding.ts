import { ref } from 'vue';
import { bindDingTalkAccount, loginByADAccount } from '@/api/oauth';
import { simulateDingTalkBinding } from '@/api/oauth/dev-fixture';
import type {
  ADLoginRequest,
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkIdentity
} from '@/api/oauth/types';
import type { DomainBindingForm } from '../types';

const buildADLoginRequest = (form: DomainBindingForm): ADLoginRequest => {
  return {
    username: form.username.trim(),
    password: form.password
  };
};

const buildBindRequest = (identity: DingTalkIdentity, adLoginRequest: ADLoginRequest): DingTalkBindRequest => {
  return {
    dingTalkUserId: identity.dingTalkUserId,
    dingTalkUsername: identity.dingTalkUsername,
    adUsername: adLoginRequest.username,
    adPassword: adLoginRequest.password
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
      const adLoginRequest = buildADLoginRequest(form);
      const bindingOutcome = await bindDingTalkAccount(buildBindRequest(identity, adLoginRequest));
      const systemToken = await loginByADAccount(adLoginRequest);
      return {
        ...bindingOutcome,
        systemToken
      };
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
      const adLoginRequest = buildADLoginRequest(form);
      return await simulateDingTalkBinding(buildBindRequest(identity, adLoginRequest));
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
