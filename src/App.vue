<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import {
  ArrowLeftRight, ArrowRight, Check, ChevronRight, CircleHelp, History, Info,
  PanelLeft, ReceiptText, RotateCcw, Settings, Store, TriangleAlert,
} from '@lucide/vue'
import mark from '../src-tauri/mark.svg'
import ProductList from './ProductList.vue'
import OrderList from './OrderList.vue'
import Modal from './Modal.vue'
import RuleFields from './RuleFields.vue'
import SyncDialog from './SyncDialog.vue'
import PlatformLabel from './PlatformLabel.vue'
import SkuRows from './SkuRows.vue'
import { catalog, destination, platforms, shops, type Platform, type Product } from './catalog'
import {
  applyBatch, ruleSchema, sampleWorkspace, workspaceSchema,
  type Change, type Workspace,
} from './sync'

const nav = {
  products: { name: '商品同步', icon: ArrowLeftRight },
  orders: { name: '订单查询', icon: ReceiptText },
  history: { name: '同步记录', icon: History },
  stores: { name: '店铺管理', icon: Store },
}
const page = ref<keyof typeof nav>('products')
const source = ref<Platform | 'all'>('all')
const collapsed = ref(false)
const popup = ref<'settings' | 'help' | 'reset'>()
const batch = ref<Product[]>([])
const workspace = shallowRef<Workspace>(sampleWorkspace())
const settings = ref({ ...workspace.value.rules })
const loadError = ref(false)
const error = ref('')
const toast = ref('')
let timer: number
const storageKey = 'shopbridge.demo.v1'
let saved: string | null

function notify(message: string) {
  toast.value = message
  clearTimeout(timer)
  timer = window.setTimeout(() => { toast.value = '' }, 3000)
}

function load() {
  try {
    saved = localStorage.getItem(storageKey)
    workspace.value = saved === null ? sampleWorkspace() : workspaceSchema.parse(JSON.parse(saved))
    loadError.value = false
    return true
  } catch (cause) {
    if (!(cause instanceof Error)) throw cause
    console.error('无法读取演示数据', cause)
    loadError.value = true
    return false
  }
}
load()

function save(next: Workspace) {
  const data = JSON.stringify(next)
  try {
    if (localStorage.getItem(storageKey) !== saved) {
      error.value = '本地数据已变化，请关闭窗口并刷新页面后重试。'
      return false
    }
    localStorage.setItem(storageKey, data)
  } catch (cause) {
    if (!(cause instanceof DOMException)) throw cause
    error.value = '保存失败，请检查本地存储权限及空间。'
    return false
  }
  saved = data
  workspace.value = next
  loadError.value = false
  closeModal()
  return true
}

function closeModal() {
  error.value = ''
  batch.value = []
  popup.value = undefined
}

function confirm(changes: Change[]) {
  if (save(applyBatch(workspace.value, changes, Date.now()))) {
    notify(`模拟同步完成，共 ${changes.length} 件商品`)
  }
}

function openShop(platform: Platform) {
  source.value = platform
  page.value = 'products'
}

const stores = computed(() => {
  const targets = workspace.value.targets
  return platforms.map(platform => {
    const originals = catalog.filter(item => item.source === platform)
    const copies = catalog.filter(item => item.source !== platform && targets[item.code])
    return { platform, originals: originals.length, copies: copies.length }
  })
})
</script>

<template>
  <div class="workspace" :class="{ collapsed }">
    <aside>
      <div class="brand"><img :src="mark" alt="" /><span>铺桥 · 电商工具箱</span></div>
      <nav>
        <p class="group-label">工作台</p>
        <button v-for="(entry, key) in nav" :key="key" :title="entry.name"
          :class="{ active: page === key }" @click="page = key">
          <component :is="entry.icon" />
          <span>{{ entry.name }}</span>
          <small v-if="key === 'history' && workspace.history.length">{{ workspace.history.length }}</small>
        </button>
        <p class="group-label">我的店铺</p>
        <button v-for="{ platform } in stores" :key="platform" :title="shops[platform].store"
          class="shop-link" @click="openShop(platform)">
          <PlatformLabel :platform="platform" store /><ChevronRight />
        </button>
      </nav>
      <div class="sidebar-footer">
        <button title="同步设置" @click="settings = { ...workspace.rules }; popup = 'settings'">
          <Settings /><span>同步设置</span>
        </button>
        <div class="profile">
          <strong>本</strong>
          <span>本地工作区 <small>演示店铺 · 2 家</small></span>
        </div>
      </div>
    </aside>

    <main>
      <header class="topbar">
        <button class="icon-button" aria-label="切换侧边栏" @click="collapsed = !collapsed"><PanelLeft /></button>
        <span class="divider"></span>
        <span class="breadcrumb">工作台</span><ChevronRight /><span>{{ nav[page].name }}</span>
        <button class="demo" @click="popup = 'help'">演示模式</button>
        <button class="icon-button" aria-label="使用帮助" title="使用帮助" @click="popup = 'help'"><CircleHelp /></button>
      </header>

      <div v-if="loadError" class="empty">
        <TriangleAlert />
        <h2>本地数据无法读取</h2>
        <p>请检查存储权限或数据格式。重置会清除旧的演示数据。</p>
        <div class="actions">
          <button class="button" @click="load">重试</button>
          <button class="button" @click="popup = 'reset'">重置演示数据</button>
        </div>
      </div>
      <div v-else-if="page === 'products'" class="content">
        <ProductList v-model="source" :workspace="workspace" @notify="notify" @sync="batch = $event"
          @refresh="load() && notify('已重新读取本地演示商品')" />
      </div>
      <div v-else-if="page === 'orders'" class="content">
        <OrderList />
      </div>
      <div v-else-if="page === 'history'" class="content scroll">
        <div class="page-heading"><h1>同步记录</h1><span>共 {{ workspace.history.length }} 批</span></div>
        <div v-if="!workspace.history.length" class="empty">
          <History /><h2>还没有同步记录</h2>
          <p>确认同步后，可在这里查看每批商品的目标价格与库存。</p>
          <button class="button primary" @click="page = 'products'">选择商品 <ArrowRight /></button>
        </div>
        <details v-for="record in workspace.history" :key="record.at" class="record">
          <summary>
            <span class="status done">模拟完成</span>
            <strong>{{ record.changes.length }} 件商品</strong>
            <span>{{ new Date(record.at).toLocaleString('zh-CN', { hour12: false }) }}</span><ChevronRight />
          </summary>
          <section v-for="change in record.changes" :key="change.code" class="preview-row">
            <div class="direction">
              <PlatformLabel :platform="change.source" /><ArrowRight />
              <PlatformLabel :platform="destination(change.source)" />
              <small>{{ change.update ? '更新' : '新增' }} · {{ change.code }}</small>
            </div>
            <h3>{{ change.listing.title }}</h3>
            <SkuRows :skus="change.listing.skus" />
          </section>
        </details>
      </div>
      <div v-else class="content scroll">
        <div class="page-heading"><h1>店铺管理</h1></div>
        <div class="notice"><Info /> 当前使用本地模拟店铺，未连接真实商家账户。</div>
        <div class="stores">
          <section v-for="shop in stores" :key="shop.platform" class="store-card">
            <h2><PlatformLabel :platform="shop.platform" store /></h2>
            <p>{{ shops[shop.platform].name }} · 演示店铺</p>
            <div class="numbers">
              <div>店内商品<strong>{{ shop.originals + shop.copies }}</strong></div>
              <div>原始商品<strong>{{ shop.originals }}</strong></div>
              <div>同步转入<strong>{{ shop.copies }}</strong></div>
            </div>
            <button class="button" @click="openShop(shop.platform)">查看原始商品 <ArrowRight /></button>
          </section>
        </div>
      </div>
    </main>
  </div>

  <SyncDialog v-if="batch.length" :items="batch" :workspace="workspace" :error="error" @confirm="confirm" @close="closeModal" />
  <Modal v-if="popup === 'help'" title="使用帮助" @close="closeModal">
    <div class="help">
      <h3>1. 选择商品</h3>
      <p>来源平台始终显示最初导入商品的店铺。可跨页、跨来源勾选，表头复选框只全选当前页。点击商品名称可对比两边的规格。</p>
      <h3>2. 预览并确认</h3>
      <p>每件商品会同步到另一家店。拼多多列表展示拼单价。调整目标标题、价格和库存后确认，已关联商品会更新，不会重复创建。</p>
      <h3>3. 查看记录</h3>
      <p>“待更新”表示示例商品来源价有变化。预置关联不计入操作记录。所有操作仅在当前客户端本地保存，未连接淘宝或拼多多。</p>
      <h3>4. 查询订单</h3>
      <p>在订单查询中，按状态和平台筛选，或输入订单号、商品名、货号。订单仅供本地演示，不包含买家信息，不能发货或修改。</p>
    </div>
  </Modal>
  <Modal v-if="popup === 'settings'" title="同步设置" @close="closeModal">
    <h3>默认同步规则</h3>
    <RuleFields v-model="settings" />
    <button class="text-action reset" @click="popup = 'reset'"><RotateCcw /> 重置演示数据</button>
    <template #footer>
      <span v-if="error" class="error" role="alert">{{ error }}</span>
      <button class="button" @click="closeModal">取消</button>
      <button class="button primary" :disabled="loadError || !ruleSchema.safeParse(settings).success"
        @click="save({ ...workspace, rules: settings }) && notify('已保存默认同步规则')">保存设置</button>
    </template>
  </Modal>
  <Modal v-if="popup === 'reset'" title="重置演示数据" @close="closeModal">
    <p>将清空本地同步记录，恢复初始商品关联与默认规则。此操作无法撤销。</p>
    <template #footer>
      <span v-if="error" class="error" role="alert">{{ error }}</span>
      <button class="button" @click="closeModal">取消</button>
      <button class="button primary" @click="save(sampleWorkspace()) && notify('已恢复初始演示数据')">确认重置</button>
    </template>
  </Modal>
  <div v-if="toast" class="toast" role="status"><Info v-if="toast.startsWith('请')" /><Check v-else /> {{ toast }}</div>
</template>
