export type LoginStage = 'account' | 'scan' | 'binding' | 'success';

export interface DomainBindingForm {
  username: string;
  password: string;
  rememberMe: boolean;
}
