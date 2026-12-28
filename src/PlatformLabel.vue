<script setup lang="ts">
import { shops, type Platform } from './catalog'
defineProps<{ platform: Platform; store?: boolean }>()
</script>

<template>
  <span class="platform">
    <span class="logo" :class="platform" aria-hidden="true">{{ platform === 'pdd' ? '拼' : '淘' }}</span>
    {{ store ? shops[platform].store : shops[platform].name }}
  </span>
</template>
