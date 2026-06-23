<template>
  <div class="hyn-doc-page">
    <header class="hyn-doc-hero">
      <div>
        <span class="hyn-doc-kicker">Data Entry</span>
        <h1>HynRemoteSelect / HynEntityPicker</h1>
        <p>
          面向用户、角色、岗位、应用等实体选择。第一版先证明普通 el-select / el-table
          在大数据下的边界，再把远程搜索、虚拟列表、分页表格和已选回显沉淀为组件。
        </p>
        <div class="hyn-doc-pill-row">
          <span>远程搜索</span>
          <span>虚拟下拉</span>
          <span>跨页选择</span>
          <span>可验证基准</span>
        </div>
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
      <div class="hyn-doc-section__heading is-row">
        <div>
          <span class="hyn-doc-kicker">Benchmark</span>
          <h2 data-doc-heading>旧下拉与虚拟下拉对比</h2>
          <p>切换数据量后打开两个选择器，点击“刷新指标”查看当前弹层 DOM 数量和准备耗时。</p>
        </div>
        <el-radio-group v-model="benchmarkSize" @change="handleSizeChange">
          <el-radio-button :value="100">100</el-radio-button>
          <el-radio-button :value="1000">1000</el-radio-button>
          <el-radio-button :value="5000">5000</el-radio-button>
        </el-radio-group>
      </div>

      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <h2>普通 el-select</h2>
          <p>模拟全量 option。数据量越大，选项 DOM 和过滤成本越接近线性增长。</p>
          <el-select
            v-model="legacyValue"
            class="w-full"
            multiple
            filterable
            collapse-tags
            placeholder="旧方案：全量选项"
            @visible-change="visible => handleSelectVisibleChange('legacy', visible)"
          >
            <el-option
              v-for="item in benchmarkRows"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </article>
        <article class="hyn-doc-card">
          <h2>HynRemoteSelect</h2>
          <p>模拟远程第一页和虚拟 option。候选项不会随总量一次性全部渲染。</p>
          <hyn-remote-select
            v-model="remoteValue"
            :adapter="benchmarkAdapter"
            search-param="name"
            multiple
            placeholder="新方案：远程虚拟选择"
            @change="handleRemoteChange"
          />
        </article>
      </div>

      <div class="hyn-doc-grid">
        <article v-for="item in benchmarkMetrics" :key="item.label" class="hyn-doc-card">
          <span class="hyn-doc-kicker">{{ item.label }}</span>
          <h2>{{ item.value }}</h2>
          <p>{{ item.note }}</p>
        </article>
      </div>

      <el-button plain type="primary" @click="measureBenchmark">刷新指标</el-button>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Picker Sample</span>
        <h2 data-doc-heading>弹窗实体选择</h2>
        <p>弹窗选择复用 HynVirtualTable，适合授权用户、跨页多选、列表搜索后确认。</p>
      </div>
      <el-button type="primary" plain @click="pickerVisible = true">打开实体选择弹窗</el-button>
      <hyn-entity-picker
        v-model="pickerValue"
        v-model:visible="pickerVisible"
        title="选择演示实体"
        :adapter="benchmarkAdapter"
        :columns="pickerColumns"
        :search-fields="pickerSearchFields"
        @confirm="handlePickerConfirm"
      />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">AI Copy Block</span>
        <h2 data-doc-heading>实体选择标准模板</h2>
        <p>表单内实体选择用 HynRemoteSelect；跨页选择、授权用户这类场景用 HynEntityPicker。</p>
      </div>
      <div class="hyn-doc-grid is-two">
        <doc-code-block title="Remote select field" :code="remoteSelectFieldExample" />
        <doc-code-block title="Entity picker dialog" :code="entityPickerExample" />
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Adapter Contract</span>
        <h2 data-doc-heading>adapter 完整契约</h2>
        <p>`fetchByKeys` 不是可选优化，它决定已选值在搜索条件变化、分页切换和编辑回显时是否稳定。</p>
      </div>
      <doc-code-block title="HynEntityAdapter" :code="adapterExample" />
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Visual Contract</span>
        <h2 data-doc-heading>选择弹窗视觉契约</h2>
        <p>实体选择器只沉淀数据和交互复杂度，外观必须继承系统表单、面板和表格 token。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="选择弹窗视觉契约">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>对象</span>
          <span>规则</span>
          <span>说明</span>
        </div>
        <div v-for="item in visualRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Reference</span>
        <h2 data-doc-heading>适用边界</h2>
        <p>这个组件只服务实体数据选择，不替换状态、性别、公告类型等小枚举下拉。</p>
      </div>
      <div class="hyn-doc-api-table" role="table" aria-label="实体选择组件 API">
        <div class="hyn-doc-api-table__row is-head" role="row">
          <span>对象</span>
          <span>类型</span>
          <span>说明</span>
        </div>
        <div v-for="item in apiRows" :key="item.name" class="hyn-doc-api-table__row" role="row">
          <code>{{ item.name }}</code>
          <span>{{ item.type }}</span>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </section>

    <section class="hyn-doc-section">
      <div class="hyn-doc-section__heading">
        <span class="hyn-doc-kicker">Do / Don't</span>
        <h2 data-doc-heading>实体选择规则</h2>
        <p>实体选择的核心问题是远程搜索、分页和稳定回显，不是把下拉换个名字。</p>
      </div>
      <div class="hyn-doc-two-column">
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-mint">Do</span>
          <ul class="hyn-doc-check-list">
            <li>用户、角色、岗位、应用等可增长实体使用 adapter。</li>
            <li>编辑回显必须通过 `fetchByKeys` 反查 label。</li>
            <li>跨页多选使用 HynEntityPicker，不依赖全量下拉。</li>
            <li>表单内选择可通过 HynDialog 的 `remoteSelect` field 渲染。</li>
          </ul>
        </article>
        <article class="hyn-doc-card">
          <span class="hyn-doc-tag is-danger">Don't</span>
          <ul class="hyn-doc-check-list">
            <li>不要给用户、角色、岗位这种实体生成全量 `el-select multiple`。</li>
            <li>不要省略 `fetchByKeys`，否则编辑页已选项会丢 label。</li>
            <li>不要把小枚举字典强行改成实体选择器。</li>
            <li>不要在业务页重写选择弹窗表格样式。</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup name="HynEntityPickerDoc" lang="ts">
import HynEntityPicker from '@/components/HynEntityPicker/index.vue';
import HynRemoteSelect from '@/components/HynRemoteSelect/index.vue';
import type {
  HynEntityAdapter,
  HynEntityKey,
  HynEntityPageQuery,
  HynEntityPickerColumn,
  HynEntitySearchField
} from '@/components/HynEntityPicker/types';
import DocCodeBlock from '../DocCodeBlock.vue';

interface DemoEntityRow {
  id: number;
  name: string;
  code: string;
  status: '0' | '1';
}

interface DemoEntityQuery extends HynEntityPageQuery {
  name?: string;
  code?: string;
}

interface DocMetric {
  label: string;
  value: string;
  note: string;
}

interface ApiRow {
  name: string;
  type: string;
  description: string;
}

const benchmarkSize = ref(1000);
const legacyValue = ref<number[]>([]);
const remoteValue = ref<HynEntityKey[]>([]);
const pickerValue = ref<HynEntityKey[]>([]);
const pickerVisible = ref(false);
const selectedPickerRows = ref<DemoEntityRow[]>([]);
const legacyOpenStart = ref(0);
const benchmarkRows = ref<DemoEntityRow[]>([]);
const legacyOptionDomCount = ref(0);
const virtualOptionDomCount = ref(0);
const legacyOpenCost = ref(0);
const generatedAt = ref(0);

const metrics: DocMetric[] = [
  { label: '目标', value: '实体选择', note: '用户、角色、岗位、应用等可增长对象。' },
  { label: '验证方式', value: 'Benchmark', note: '用 DOM 数量和耗时证明收益。' },
  { label: '替换边界', value: '高成本', note: '小枚举继续使用 Element Plus。' }
];

const pickerColumns: HynEntityPickerColumn<DemoEntityRow>[] = [
  { key: 'name', title: '名称', field: 'name', minWidth: 180 },
  { key: 'code', title: '编码', field: 'code', minWidth: 160 },
  { key: 'status', title: '状态', field: 'status', width: 100, align: 'center' }
];

const pickerSearchFields: HynEntitySearchField<DemoEntityQuery>[] = [
  { key: 'name', label: '名称', placeholder: '请输入名称' },
  { key: 'code', label: '编码', placeholder: '请输入编码' }
];

const benchmarkAdapter: HynEntityAdapter<DemoEntityRow, DemoEntityQuery> = {
  async fetchPage(query) {
    const keyword = String(query.name ?? '').trim();
    const code = String(query.code ?? '').trim();
    const filteredRows = benchmarkRows.value.filter(row => {
      const nameMatched = keyword ? row.name.includes(keyword) : true;
      const codeMatched = code ? row.code.includes(code) : true;
      return nameMatched && codeMatched;
    });
    const pageNum = Number(query.pageNum ?? 1);
    const pageSize = Number(query.pageSize ?? 20);
    return {
      total: filteredRows.length,
      rows: filteredRows.slice((pageNum - 1) * pageSize, pageNum * pageSize)
    };
  },
  async fetchByKeys(keys) {
    const keySet = new Set(keys.map(key => String(key)));
    return benchmarkRows.value.filter(row => keySet.has(String(row.id)));
  },
  getKey: row => row.id,
  getLabel: row => row.name,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    name: '',
    code: ''
  })
};

const benchmarkMetrics = computed<DocMetric[]>(() => [
  { label: '数据量', value: `${benchmarkRows.value.length}`, note: '当前模拟实体总数。' },
  { label: '旧 option DOM', value: `${legacyOptionDomCount.value}`, note: '普通 el-select 打开后的 option 节点数。' },
  { label: '虚拟 option DOM', value: `${virtualOptionDomCount.value}`, note: '虚拟下拉打开后的 option 节点数。' },
  { label: '旧下拉打开耗时', value: `${legacyOpenCost.value.toFixed(1)}ms`, note: 'visible-change 到下一帧的近似成本。' }
]);

const apiRows: ApiRow[] = [
  { name: 'adapter', type: 'HynEntityAdapter', description: '统一封装分页查询、按 key 回显、key/label/disabled 读取。' },
  { name: 'HynRemoteSelect', type: 'Component', description: '表单内远程实体选择，优先替换大实体 el-select。' },
  { name: 'HynEntityPicker', type: 'Component', description: '弹窗表格实体选择，适合授权用户和跨页多选。' },
  { name: 'searchFields', type: 'HynEntitySearchField[]', description: '弹窗搜索区字段，不包含树筛选。' }
];

const visualRows: ApiRow[] = [
  { name: 'selector-dialog', type: '必须复用', description: '选择弹窗统一从公共 mixin 继承面板、表单 hover/focus 和表格 hover token。' },
  { name: 'dialogWidth', type: '中等宽度', description: '默认贴近授权弹窗尺寸，只有树选择或复杂双栏布局才由调用方显式放宽。' },
  { name: 'showSelectedTags', type: '默认关闭', description: '表格选择默认依赖复选框和统计文案表达已选项，避免选择后出现额外标签块。' }
];

const adapterExample = `export const roleEntityAdapter: HynEntityAdapter<RoleVO, RoleQuery> = {
  async fetchPage(query) {
    const res = await listRole(query);
    return {
      total: res.total ?? 0,
      rows: res.rows ?? []
    };
  },
  async fetchByKeys(keys) {
    if (keys.length === 0) {
      return [];
    }
    const res = await listRoleByIds(keys);
    return res.data ?? [];
  },
  getKey: row => row.roleId,
  getLabel: row => row.roleName,
  getDisabled: row => row.status === '1',
  createInitialQuery: () => ({
    pageNum: 1,
    pageSize: 10,
    roleName: ''
  })
};`;

const remoteSelectFieldExample = `{
  key: 'roleIds',
  label: '角色',
  prop: 'roleIds',
  type: 'remoteSelect',
  adapter: roleEntityAdapter,
  searchParam: 'roleName',
  multiple: true,
  collapseTags: true,
  maxCollapseTags: 2,
  placeholder: '请选择角色'
}`;

const entityPickerExample = `<hyn-entity-picker
  v-model="selectedUserIds"
  v-model:visible="pickerVisible"
  title="选择授权用户"
  :adapter="userEntityAdapter"
  :columns="userPickerColumns"
  :search-fields="userPickerSearchFields"
  @confirm="handleUserPickerConfirm"
/>`;

/** 生成指定数量的基准实体行。 */
function createBenchmarkRows(size: number): DemoEntityRow[] {
  return Array.from({ length: size }, (_, index) => ({
    id: index + 1,
    name: `演示实体 ${index + 1}`,
    code: `DEMO_${String(index + 1).padStart(5, '0')}`,
    status: index % 9 === 0 ? '1' : '0'
  }));
}

/** 切换基准数据量并重置选择状态。 */
function handleSizeChange(): void {
  benchmarkRows.value = createBenchmarkRows(benchmarkSize.value);
  legacyValue.value = [];
  remoteValue.value = [];
  pickerValue.value = [];
  generatedAt.value = performance.now();
  void nextTick(measureBenchmark);
}

/** 统计当前可见弹层中的选项 DOM 数量。 */
function measureBenchmark(): void {
  legacyOptionDomCount.value = document.querySelectorAll('.el-select-dropdown__item').length;
  virtualOptionDomCount.value = document.querySelectorAll('.el-select-v2__item').length;
}

/** 记录普通下拉打开后的近似耗时。 */
function handleSelectVisibleChange(kind: string, visible: boolean): void {
  if (kind !== 'legacy') {
    return;
  }
  if (visible) {
    legacyOpenStart.value = performance.now();
    requestAnimationFrame(() => {
      legacyOpenCost.value = performance.now() - legacyOpenStart.value;
      measureBenchmark();
    });
  }
}

/** 文档示例只保留选择事件闭环。 */
function handleRemoteChange(): void {
  void nextTick(measureBenchmark);
}

/** 弹窗确认后展示选择数量。 */
function handlePickerConfirm(rows: DemoEntityRow[]): void {
  selectedPickerRows.value = rows;
}

onMounted(() => {
  handleSizeChange();
});
</script>
