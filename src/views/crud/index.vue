<template>
  <hyn-crud-page v-if="schema" :key="pageCode" :schema="schema" @action="handleUnhandledAction" />
  <div v-else class="p-2 app-container crud-missing">
    <el-card shadow="hover">
      <el-result icon="warning" :title="t('app.crud.schemaMissing')" :sub-title="schemaError || pageCode" />
    </el-card>
  </div>
</template>

<script setup name="CrudPage" lang="ts">
import { useRoute } from 'vue-router';
import type { HynCrudActionPayload } from '@/components/Hyn/types';
import { useAppI18n } from '@/utils/i18n';
import { getCrudSchema, getCrudSchemaError } from '@/crud/registry';

const route = useRoute();
const { t } = useAppI18n();

/**
 * 解析当前页面编码。
 *
 * @remarks
 * 路由 meta 由菜单 query 生成，是唯一可信来源；URL query 只在无菜单的路由里
 * 作为深链兜底，避免用户改地址切到另一个页面的 schema。
 */
function resolvePageCode(): string {
  const metaCode = route.meta?.pageCode;
  if (typeof metaCode === 'string' && metaCode.length > 0) {
    return metaCode;
  }
  const queryCode = route.query.pageCode;
  if (typeof queryCode === 'string' && queryCode.length > 0) {
    return queryCode;
  }
  return route.path.replace(/^\/+|\/+$/g, '').replace(/\//g, '_');
}

/** 当前页面的 schema 编码；来源优先级见 resolvePageCode。 */
const pageCode = computed(() => resolvePageCode());
/** 当前编码对应的 schema；未注册时返回 undefined，模板走缺失提示。 */
const schema = computed(() => getCrudSchema(pageCode.value));
/** 当前编码的注册失败原因；有值时优先展示具体错误。 */
const schemaError = computed(() => getCrudSchemaError(pageCode.value));

/** 未注册处理函数的自定义动作只记录日志，避免点击后毫无反馈。 */
function handleUnhandledAction(payload: HynCrudActionPayload): void {
  console.warn(`[crud] 页面 ${pageCode.value} 未处理动作 ${payload.key}`);
}
</script>
