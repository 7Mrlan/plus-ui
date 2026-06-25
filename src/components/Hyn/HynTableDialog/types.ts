export interface HynTableDialogProps {
  modelValue: boolean;
  title: string;
  width?: string;
  loading?: boolean;
  total?: number;
  selectedCount?: number;
  showFooter?: boolean;
  confirmText?: string;
  cancelText?: string;
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
}

export interface HynTableDialogEmits {
  (event: 'update:modelValue', value: boolean): void;
  (event: 'confirm'): void;
  (event: 'cancel'): void;
  (event: 'close'): void;
  (event: 'closed'): void;
}

export interface HynTableDialogSlotState {
  total: number;
  selectedCount: number;
  loading: boolean;
}
