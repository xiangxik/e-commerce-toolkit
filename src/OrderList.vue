<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, ChevronRight, ListFilter, ReceiptText, Search, X } from '@lucide/vue'
import { catalog, money, platforms, shops, type Platform } from './catalog'
import Modal from './Modal.vue'
import PlatformLabel from './PlatformLabel.vue'

const states = { 待发货: 'changed', 已发货: 'shipped', 已完成: 'done' }
const tabs = ['全部订单', '待发货', '已发货', '已完成'] as const

function sample(id: string, time: string, status: keyof typeof states, code: string, variant: string, count: number) {
  const product = catalog.find(item => item.code === code)
  const sku = product?.skus.find(item => item.label === variant)
  if (!product || !sku) throw new Error(`演示订单 ${id} 的商品规格不存在：${code} ${variant}`)
  return { id, time, status, product, variant, count, price: sku.price, total: count * sku.price }
}

const orders = [
  sample('PDD-261221-1008', '2026-12-21 16:32', '待发货', 'MG-3016', '鼠尾草绿', 2),
  sample('TB-261221-1007', '2026-12-21 15:46', '待发货', 'BG-2031', '原麻色', 1),
  sample('PDD-261221-1006', '2026-12-21 14:20', '已发货', 'HP-1024', '雾白', 1),
  sample('TB-261221-1005', '2026-12-21 11:03', '已发货', 'SH-1250', '米蓝 / 40', 1),
  sample('PDD-261221-1004', '2026-12-21 10:25', '待发货', 'TS-1102', '松柏绿 / L', 3),
  sample('TB-261220-1003', '2026-12-20 17:41', '已发货', 'LT-4028', '暖杏色', 1),
  sample('PDD-261218-1002', '2026-12-18 09:32', '已完成', 'SK-6100', '500ml', 2),
  sample('TB-261217-1001', '2026-12-17 18:16', '已完成', 'WT-5105', '栗棕 / 38mm', 1),
]

const tab = ref<typeof tabs[number]>('全部订单')
const source = ref<Platform | 'all'>('all')
const search = ref('')
const detail = ref<typeof orders[number]>()
const matches = computed(() => {
  const term = search.value.trim().toLowerCase()
  return orders.filter(({ id, product }) =>
    (source.value === 'all' || product.source === source.value)
    && [id, product.title, product.code].some(value => value.toLowerCase().includes(term)),
  )
})
const visible = computed(() => matches.value.filter(order => tab.value === '全部订单' || tab.value === order.status))
</script>

<template>
  <div class="page-heading">
    <h1>订单查询</h1>
    <span>本地模拟订单 · 仅供查看</span>
  </div>
  <div class="toolbar">
    <div class="tabs" aria-label="订单状态">
      <button v-for="state in tabs" :key="state" :class="{ current: tab === state }"
        :aria-pressed="tab === state" @click="tab = state">
        {{ state }} <span>{{ state === '全部订单' ? matches.length : matches.filter(o => o.status === state).length }}</span>
      </button>
    </div>
    <div class="actions filters">
      <label class="search">
        <Search />
        <input v-model="search" aria-label="搜索订单" placeholder="订单号、商品名、货号" />
        <button v-if="search" class="icon-button" aria-label="清除搜索" @click="search = ''"><X /></button>
      </label>
      <label class="filter">
        <ListFilter />
        <select v-model="source" aria-label="订单平台">
          <option value="all">全部平台</option>
          <option v-for="platform in platforms" :key="platform" :value="platform">{{ shops[platform].name }}</option>
        </select>
        <ChevronDown />
      </label>
    </div>
  </div>
  <div class="table-box">
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>订单号 / 下单时间</th><th>平台</th><th>商品信息</th>
            <th>实付金额</th><th>订单状态</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in visible" :key="order.id">
            <td>{{ order.id }}<small class="time">{{ order.time }}</small></td>
            <td><PlatformLabel :platform="order.product.source" /></td>
            <td>
              <button class="product" @click="detail = order">
                <span class="art" :style="{ backgroundPositionY: `${order.product.art * 100 / 7}%` }"></span>
                <span>{{ order.product.title }}<small>{{ order.variant }} × {{ order.count }}</small></span>
              </button>
            </td>
            <td class="price">{{ money(order.total) }}</td>
            <td><span class="status" :class="states[order.status]">{{ order.status }}</span></td>
            <td><button class="text-action" @click="detail = order">查看详情 <ChevronRight /></button></td>
          </tr>
        </tbody>
      </table>
      <div v-if="!visible.length" class="empty">
        <ReceiptText /><h3>没有符合条件的订单</h3>
        <button class="button" @click="tab = '全部订单'; source = 'all'; search = ''">清除筛选</button>
      </div>
    </div>
    <div class="pagination">共 {{ visible.length }} 笔订单</div>
  </div>

  <Modal v-if="detail" title="订单详情" @close="detail = undefined">
    <div class="order-heading">
      <PlatformLabel :platform="detail.product.source" store />
      <span class="status" :class="states[detail.status]">{{ detail.status }}</span>
    </div>
    <div class="sku-row"><span>订单号</span>{{ detail.id }}</div>
    <div class="sku-row"><span>下单时间</span>{{ detail.time }}</div>
    <section class="detail-section">
      <div class="product">
        <span class="art large" :style="{ backgroundPositionY: `${detail.product.art * 100 / 7}%` }"></span>
        <span>{{ detail.product.title }}<small>货号：{{ detail.product.code }}</small></span>
      </div>
      <div class="sku-row"><span>规格</span>{{ detail.variant }}</div>
      <div class="sku-row"><span>单价 × 数量</span>{{ money(detail.price) }} × {{ detail.count }}</div>
    </section>
    <div class="detail-section order-heading">
      <small>本地模拟订单</small><strong>实付金额　{{ money(detail.total) }}</strong>
    </div>
  </Modal>
</template>

<style scoped>
.time { display: block; margin-top: 3px; }
.shipped { background: #edf4ff; color: #3264a0; }
.shipped::before { background: #548bd3; }
.order-heading { display: flex; align-items: center; justify-content: space-between; }
.order-heading strong { font-size: 16px; }
</style>
