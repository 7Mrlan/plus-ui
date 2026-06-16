export type LoginStage = 'account' | 'scan' | 'binding' | 'success';

export type BindingMode = 'real' | 'fixture';

export interface DomainBindingForm {
  username: string;
  password: string;
  rememberMe: boolean;
}
