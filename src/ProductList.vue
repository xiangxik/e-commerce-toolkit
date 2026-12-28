<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowRight, ArrowLeftRight, ChevronDown, ChevronLeft, ChevronRight,
  ListFilter, PackageOpen, RefreshCw, Search, X,
} from '@lucide/vue'
import { catalog, destination, platforms, priceLabel, quantity, shops, type Platform, type Product } from './catalog'
import { statuses, statusOf, type Status, type Workspace } from './sync'
import PlatformLabel from './PlatformLabel.vue'
import Modal from './Modal.vue'
import SkuRows from './SkuRows.vue'

const props = defineProps<{ workspace: Workspace }>()
const source = defineModel<Platform | 'all'>({ required: true })
const emit = defineEmits<{ sync: [items: Product[]]; refresh: []; notify: [text: string] }>()

const tabs = [
  { id: 'all', name: '全部商品', count: catalog.length },
  ...platforms.map(id => ({
    id, name: shops[id].name, count: catalog.filter(item => item.source === id).length,
  })),
] as const

const query = ref('')
const status = ref<Status | 'all'>('all')
const page = ref(1)
const pageSize = 8
const checked = ref<string[]>([])
const detail = ref<Product>()
const selected = computed(() => catalog.filter(item => checked.value.includes(item.code)))
const syncLabel = computed(() => {
  const targets = new Set(selected.value.map(item => destination(item.source)))
  if (targets.size > 1) return '双向同步'
  if (targets.has('pdd')) return '同步到拼多多'
  if (targets.has('taobao')) return '同步到淘宝'
  return '批量同步'
})
const rows = computed(() => {
  const term = query.value.trim().toLowerCase()
  return catalog.filter(item =>
    (source.value === 'all' || item.source === source.value)
    && (status.value === 'all' || statusOf(item, props.workspace.targets) === status.value)
    && `${item.title} ${item.code}`.toLowerCase().includes(term),
  )
})
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / pageSize)))
const visible = computed(() => rows.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const onPage = computed(() => visible.value.filter(item => checked.value.includes(item.code)).length)
const allOnPage = computed(() => onPage.value === visible.value.length && onPage.value > 0)
const linked = computed(() => detail.value && props.workspace.targets[detail.value.code])

watch([source, query, status], () => { page.value = 1 })
watch(pages, count => { page.value = Math.min(page.value, count) })
watch(() => props.workspace.history, (history, previous) => {
  if (history.length === previous.length + 1) {
    const updated = history[0]?.changes.map(change => change.code)
    checked.value = checked.value.filter(code => !updated?.includes(code))
  } else {
    checked.value = []
  }
})

function togglePage() {
  const codes = visible.value.map(item => item.code)
  checked.value = allOnPage.value
    ? checked.value.filter(code => !codes.includes(code))
    : [...new Set([...checked.value, ...codes])]
}

function syncSelected() {
  if (selected.value.length) emit('sync', selected.value)
  else emit('notify', '请先勾选需要同步的商品')
}

function syncOne(item: Product) {
  detail.value = undefined
  emit('sync', [item])
}

function clearFilters() {
  query.value = ''
  source.value = 'all'
  status.value = 'all'
}
</script>

<template>
  <div class="page-heading">
    <h1>商品同步</h1>
    <div class="actions">
      <button class="button" title="重新读取本地演示数据" @click="$emit('refresh')"><RefreshCw /> 刷新</button>
      <button class="button primary" @click="syncSelected">
        <ArrowLeftRight /> {{ syncLabel }}<span v-if="selected.length">{{ selected.length }}</span>
      </button>
    </div>
  </div>

  <div class="toolbar">
    <div class="tabs" aria-label="商品来源">
      <button v-for="tab in tabs" :key="tab.id" :class="{ current: source === tab.id }"
        :aria-pressed="source === tab.id" @click="source = tab.id">
        {{ tab.name }} <span>{{ tab.count }}</span>
      </button>
    </div>
    <div class="actions filters">
      <label class="search">
        <Search />
        <input v-model="query" aria-label="搜索商品" placeholder="搜索商品名称、货号" />
        <button v-if="query" class="icon-button" aria-label="清除搜索" @click="query = ''"><X /></button>
      </label>
      <label class="filter">
        <ListFilter />
        <select v-model="status" aria-label="同步状态">
          <option value="all">全部状态</option>
          <option v-for="(name, key) in statuses" :key="key" :value="key">{{ name }}</option>
        </select>
        <ChevronDown />
      </label>
    </div>
  </div>

  <div class="table-box">
    <div :key="`${page}-${query}-${status}-${source}`" class="table-scroll">
      <table>
        <thead>
          <tr>
            <th class="check">
              <input type="checkbox" aria-label="全选本页" :disabled="!visible.length"
                :checked="allOnPage" :indeterminate="onPage > 0 && !allOnPage" @change="togglePage" />
            </th>
            <th>商品信息</th><th>来源平台</th><th>售价</th><th>库存</th><th>同步状态</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in visible" :key="item.code" :class="{ selected: checked.includes(item.code) }">
            <td class="check"><input v-model="checked" type="checkbox" :aria-label="`选择${item.title}`" :value="item.code" /></td>
            <td>
              <button class="product" @click="detail = item">
                <span class="art" :style="{ backgroundPositionY: `${item.art * 100 / 7}%` }"></span>
                <span>{{ item.title }}<small>货号：{{ item.code }}</small></span>
              </button>
            </td>
            <td><PlatformLabel :platform="item.source" /></td>
            <td class="price" :title="item.source === 'pdd' ? '拼单价' : '售价'">{{ priceLabel(item.skus) }}</td>
            <td>{{ quantity(item.skus) }}</td>
            <td>
              <span class="status" :class="statusOf(item, workspace.targets)">
                {{ statuses[statusOf(item, workspace.targets)] }}
              </span>
            </td>
            <td>
              <button v-if="statusOf(item, workspace.targets) === 'done'" class="text-action muted" @click="detail = item">
                查看详情 <ChevronRight />
              </button>
              <button v-else class="text-action" @click="syncOne(item)">
                同步到{{ shops[destination(item.source)].name }} <ArrowRight />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!rows.length" class="empty">
        <PackageOpen /><h3>没有符合条件的商品</h3>
        <button class="button" @click="clearFilters">清除筛选</button>
      </div>
    </div>
    <div class="pagination">
      <span>共 {{ rows.length }} 件商品</span>
      <template v-if="selected.length">
        <span class="selected-count">已选 {{ selected.length }} 件</span>
        <button class="link" @click="checked = []">清空选择</button>
      </template>
      <div class="page-buttons">
        <button aria-label="上一页" :disabled="page === 1" @click="page--"><ChevronLeft /></button>
        <button v-for="n in pages" :key="n" :aria-current="page === n ? 'page' : undefined" @click="page = n">{{ n }}</button>
        <button aria-label="下一页" :disabled="page === pages" @click="page++"><ChevronRight /></button>
      </div>
    </div>
  </div>

  <Modal v-if="detail" title="商品详情" @close="detail = undefined">
    <div class="product">
      <span class="art large" :style="{ backgroundPositionY: `${detail.art * 100 / 7}%` }"></span>
      <span>{{ detail.title }}<small>货号：{{ detail.code }}</small></span>
    </div>
    <section class="detail-section">
      <h3>原始来源 <PlatformLabel :platform="detail.source" store /></h3>
      <SkuRows :skus="detail.skus" />
    </section>
    <section class="detail-section">
      <h3>目标店铺 <PlatformLabel :platform="destination(detail.source)" store /></h3>
      <template v-if="linked">
        <p>{{ linked.title }}</p>
        <small>{{ linked.id }}</small>
        <SkuRows :skus="linked.skus" />
      </template>
      <p v-else class="hint">尚未同步到该店铺</p>
    </section>
    <template #footer>
      <button class="button primary" @click="syncOne(detail)">{{ linked ? '更新到' : '同步到' }}{{ shops[destination(detail.source)].name }} <ArrowRight /></button>
    </template>
  </Modal>
</template>
