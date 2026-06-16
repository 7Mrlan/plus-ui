import { ref } from 'vue';
import { bindDingTalkAccount, getDingTalkBinding } from '@/api/oauth';
import type {
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingStatus,
  DingTalkIdentity
} from '@/api/oauth/types';
import type { DomainBindingForm } from '../types';

interface DomainAccountCredentials {
  username: string;
  password: string;
}

const buildDomainAccountCredentials = (form: DomainBindingForm): DomainAccountCredentials => {
  return {
    username: form.username.trim(),
    password: form.password
  };
};

const buildBindRequest = (identity: DingTalkIdentity, credentials: DomainAccountCredentials): DingTalkBindRequest => {
  return {
    dingTalkUserId: identity.dingTalkUserId,
    dingTalkUsername: identity.dingTalkUsername,
    adUsername: credentials.username,
    adPassword: credentials.password
  };
};

/**
 * 管理钉钉身份与域账号绑定状态，已绑定查询和新绑定提交都只走正式钉钉接口。
 */
export function useDingTalkBinding() {
  const loading = ref(false);
  const errorMessage = ref('');

  const queryBinding = async (identity: DingTalkIdentity): Promise<DingTalkBindingStatus> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      return await getDingTalkBinding(identity.dingTalkUserId);
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const bindWithRealService = async (identity: DingTalkIdentity, form: DomainBindingForm): Promise<DingTalkBindOutcome> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      const credentials = buildDomainAccountCredentials(form);
      return await bindDingTalkAccount(buildBindRequest(identity, credentials));
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    errorMessage,
    queryBinding,
    bindWithRealService
  };
}
