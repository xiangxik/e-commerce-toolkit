<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Info } from '@lucide/vue'
import Modal from './Modal.vue'
import PlatformLabel from './PlatformLabel.vue'
import RuleFields from './RuleFields.vue'
import SkuRows from './SkuRows.vue'
import { destination, type Product } from './catalog'
import { preview, ruleSchema, type Change, type Workspace } from './sync'

const props = defineProps<{ items: Product[]; workspace: Workspace; error: string }>()
defineEmits<{ close: []; confirm: [changes: Change[]] }>()

const rules = ref({ ...props.workspace.rules })
const titles = ref<Record<string, string>>(Object.fromEntries(props.items.map(item => [
  item.code, props.workspace.targets[item.code]?.title ?? item.title,
])))
const changes = computed(() => {
  const result = ruleSchema.safeParse(rules.value)
  if (!result.success) return []
  return props.items.map(item => {
    const change = preview(item, props.workspace.targets[item.code], result.data)
    change.listing.title = titles.value[item.code]?.trim() ?? ''
    return change
  })
})
const updates = computed(() => changes.value.filter(change => change.update).length)
const invalidTitle = computed(() => changes.value.some(change => !change.listing.title))
</script>

<template>
  <Modal class="sync-dialog" title="确认商品同步" @close="$emit('close')">
    <div class="notice"><Info /> 本地演示，只修改模拟店铺，不会发布到真实平台。</div>
    <RuleFields v-model="rules" />
    <div v-if="changes.length" class="preview-heading">
      <h3>同步预览</h3>
      <span>新增 {{ changes.length - updates }} 件 · 更新 {{ updates }} 件</span>
    </div>
    <section v-for="change in changes" :key="change.code" class="preview-row">
      <div class="direction">
        <PlatformLabel :platform="change.source" store />
        <ArrowRight />
        <PlatformLabel :platform="destination(change.source)" store />
        <small>{{ change.update ? '更新' : '新增' }} · {{ change.code }}</small>
      </div>
      <input v-model="titles[change.code]" :aria-label="`${change.code} 目标标题`" maxlength="60" />
      <SkuRows :skus="change.listing.skus" />
    </section>
    <template #footer>
      <span v-if="error || invalidTitle" class="error" role="alert">{{ error || '请填写目标标题' }}</span>
      <button class="button" @click="$emit('close')">取消</button>
      <button class="button primary" :disabled="!changes.length || invalidTitle" @click="$emit('confirm', changes)">
        确认同步 {{ items.length }} 件
      </button>
    </template>
  </Modal>
</template>
