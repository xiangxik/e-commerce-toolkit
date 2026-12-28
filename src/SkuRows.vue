<script setup lang="ts">
import { money, type Sku } from './catalog'
defineProps<{ skus: Sku[] }>()
</script>

<template>
  <div v-for="sku in skus" :key="sku.label" class="sku-row">
    <span>{{ sku.label }}</span>
    <span>{{ sku.single ? '拼单 ' : '' }}{{ money(sku.price) }}</span>
    <span v-if="sku.single">单买 {{ money(sku.single) }}</span>
    <span>库存 {{ sku.stock }}</span>
  </div>
</template>
