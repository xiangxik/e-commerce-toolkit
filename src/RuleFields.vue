<script setup lang="ts">
import { ruleSchema, type Rules } from './sync'
const rules = defineModel<Rules>({ required: true })
</script>

<template>
  <div class="rule-grid">
    <label>拼多多取价
      <select v-model="rules.base">
        <option value="group">拼单价</option>
        <option value="single">单买价</option>
      </select>
    </label>
    <label>调价比例（%）
      <input v-model.number="rules.percent" type="number" min="-90" max="500" step="1" />
    </label>
    <label>再加价（元）
      <input v-model.number="rules.extra" type="number" min="0" max="9999" step="0.01" />
    </label>
  </div>
  <p v-if="!ruleSchema.safeParse(rules).success" class="error" role="alert">
    比例须为 -90 至 500 的整数，加价须为 0 至 9999 元，最多两位小数。
  </p>
  <p class="hint">目标价 = 来源价 × (1 + 调价比例) + 加价。同步至拼多多时，目标价为拼单价，单买价上浮 10%。</p>
  <label class="stock-check"><input v-model="rules.copyStock" type="checkbox" /> 同步各规格库存</label>
  <p class="hint">{{ rules.copyStock ? '目标库存会被来源库存覆盖。' : '新增商品库存设为 0，已关联商品保留目标店铺库存。' }}</p>
</template>
