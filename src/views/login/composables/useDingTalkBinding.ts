import { ref } from 'vue';
import { bindDingTalkAccount, getDingTalkBinding } from '@/api/oauth';
import type {
  DingTalkBindOutcome,
  DingTalkBindRequest,
  DingTalkBindingStatus,
  DingTalkIdentity
} from '@/api/oauth/types';
import type { DomainBindingForm } from '../types';

/** 绑定钉钉身份时提交给域账号认证接口的最小凭据结构。 */
interface DomainAccountCredentials {
  username: string;
  password: string;
}

/** 只修剪用户名，密码保持用户原始输入，避免改变域账号认证语义。 */
const buildDomainAccountCredentials = (form: DomainBindingForm): DomainAccountCredentials => {
  return {
    username: form.username.trim(),
    password: form.password
  };
};

/** 把钉钉身份和域账号凭据映射为后端绑定契约字段。 */
const buildBindRequest = (identity: DingTalkIdentity, credentials: DomainAccountCredentials): DingTalkBindRequest => {
  return {
    // dingTalk* 字段来自钉钉回调，ad* 字段来自用户手输域账号，二者不能互相覆盖。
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

  /** 查询钉钉身份是否已绑定域账号；失败消息保留在本 composable，调用方决定如何展示。 */
  const queryBinding = async (identity: DingTalkIdentity): Promise<DingTalkBindingStatus> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      // 查询只使用钉钉 userId，域账号密码只有用户确认绑定时才会提交。
      return await getDingTalkBinding(identity.dingTalkUserId);
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  /** 使用真实后端完成钉钉和域账号绑定，任何错误都继续抛出给上层流程中断登录。 */
  const bindWithRealService = async (identity: DingTalkIdentity, form: DomainBindingForm): Promise<DingTalkBindOutcome> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      // 先本地收敛字段，再调用接口，避免页面组件直接了解后端 adUsername/adPassword 命名。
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
