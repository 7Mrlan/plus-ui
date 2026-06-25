import type { App, Component } from 'vue';
import {
  CircleClose,
  Close,
  Delete,
  DocumentAdd,
  DocumentCopy,
  Download,
  Edit,
  Menu,
  Minus,
  Plus,
  Refresh,
  RefreshLeft,
  RefreshRight,
  Search,
  Sort,
  Tickets,
  Top,
  Unlock,
  Upload,
  WarnTriangleFilled
} from '@element-plus/icons-vue';

/** 仅注册模板中仍以字符串方式引用的 Element Plus 图标，避免整包图标进入主分包。 */
const elementPlusIcons: Record<string, Component> = {
  CircleClose,
  Close,
  Delete,
  DocumentAdd,
  DocumentCopy,
  Download,
  Edit,
  Menu,
  Minus,
  Plus,
  Refresh,
  RefreshLeft,
  RefreshRight,
  Search,
  Sort,
  Tickets,
  Top,
  Unlock,
  Upload,
  WarnTriangleFilled
};

export default {
  install: (app: App) => {
    for (const [key, component] of Object.entries(elementPlusIcons)) {
      app.component(key, component);
    }
  }
};
