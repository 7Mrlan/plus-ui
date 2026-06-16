export interface DingTalkFrameTypeAnchor {
  readonly name: 'DingTalkFrame';
}

declare global {
  interface DingTalkFrameContainerOptions {
    id: string;
    width: number;
    height: number;
  }

  interface DingTalkFrameLoginOptions {
    redirect_uri: string;
    client_id: string;
    scope: string;
    response_type: string;
    state: string;
    prompt: string;
  }

  interface DingTalkFrameLoginResult {
    authCode?: string;
    state?: string;
    redirectUrl?: string;
    result?: {
      authCode?: string;
      url?: string;
    };
  }

  interface Window {
    DTFrameLogin?: (
      containerOptions: DingTalkFrameContainerOptions,
      loginOptions: DingTalkFrameLoginOptions,
      successCallback: (loginResult: DingTalkFrameLoginResult) => void,
      errorCallback: (errorMessage: string) => void
    ) => void;
  }
}
