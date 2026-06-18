<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">HYN Component System</span>
        <h1>公司级高性能全局组件文档</h1>
        <p>
          文档体系已拆成独立路由：首页只做入口和选型说明，每个组件拥有独立页面、独立 chunk、独立滚动位置。
          后续新增组件文档放入约定目录，不再把所有内容堆在一个页面里。
        </p>
      </div>
      <div class="hyn-doc-grid">
        <article v-for="metric in metrics" :key="metric.label" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ metric.label }}</span>
          <h2>{{ metric.value }}</h2>
          <p>{{ metric.note }}</p>
        </article>
      </div>
    </header>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Component Docs</span>
        <h2>组件文档入口</h2>
        <p>点击进入独立组件文档页。新增文档页后，路由会由本地文档路由模块自动生成。</p>
      </div>
      <div class="hyn-doc-grid">
        <router-link
          v-for="entry in docEntries"
          :key="entry.slug"
          class="hyn-doc-link-card"
          :to="`/component/hyn/${entry.slug}`"
        >
          <span class="hyn-doc-kicker">{{ entry.category }}</span>
          <strong>{{ entry.title }}</strong>
          <p>{{ entry.caption }}</p>
          <div class="hyn-doc-pill-row">
            <span>{{ resolveStatusLabel(entry.status) }}</span>
            <span>{{ entry.slug }}</span>
          </div>
        </router-link>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Architecture</span>
        <h2>为什么拆分文档页</h2>
        <p>参考 Divio/Diátaxis、Storybook、VitePress 这类成熟文档体系，文档应该按使用任务拆分，而不是在一个页面里无限增长。</p>
      </div>
      <div class="hyn-doc-grid is-four">
        <article v-for="item in principles" :key="item.title" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.kind }}</span>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Routes</span>
        <h2>路由和菜单关系</h2>
        <p>HYN 文档路由是前端本地隐藏路由，不依赖后端菜单。可以从后台菜单删除组件文档菜单，直接访问 /component/hyn。</p>
      </div>
      <div class="hyn-doc-code">
        <div class="hyn-doc-code__bar">自动文档路由约定</div>
        <pre><code>{{ routeExample }}</code></pre>
      </div>
    </section>
  </div>
</template>

<script setup name="HynComponentDocsHome" lang="ts">
import type { HynComponentDocEntry } from './docs/catalog';
import { getSortedHynComponentDocEntries } from './docs/catalog';

interface HomeMetric {
  label: string;
  value: string;
  note: string;
}

interface DocPrinciple {
  kind: string;
  title: string;
  description: string;
}

const docEntries = getSortedHynComponentDocEntries();

const metrics: HomeMetric[] = [
  { label: 'Route Mode', value: 'Local', note: '文档路由与后台菜单解耦。' },
  { label: 'Chunk Mode', value: 'Lazy', note: '每个组件文档独立加载。' },
  { label: 'Docs Pattern', value: 'Diátaxis', note: '教程、How-to、Reference、Explanation 分层。' }
];

const principles: DocPrinciple[] = [
  { kind: 'Tutorial', title: '快速上手', description: '用最短路径让使用者跑通组件。' },
  { kind: 'How-to', title: '任务做法', description: '围绕真实业务场景组织示例。' },
  { kind: 'Reference', title: '字段参考', description: '完整列出 props、events、types 和后端契约。' },
  { kind: 'Explanation', title: '设计解释', description: '解释性能原理、限制和技术选型边界。' }
];

const routeExample = `新增组件文档：
1. 新增页面：src/views/component/hyn/docs/pages/example.vue
2. 补充元信息：src/views/component/hyn/docs/catalog.ts
3. 自动获得路由：/component/hyn/example

不要把组件文档配置到后端菜单；它是前端本地隐藏路由。`;

const statusLabelMap: Record<HynComponentDocEntry['status'], string> = {
  stable: '稳定',
  preview: '预览',
  planned: '规划'
};

/** 将文档状态枚举转换成中文展示标签。 */
const resolveStatusLabel = (status: HynComponentDocEntry['status']): string => {
  return statusLabelMap[status];
};
</script>
