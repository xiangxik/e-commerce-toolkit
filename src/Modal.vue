<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { X } from '@lucide/vue'

defineProps<{ title: string }>()
defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" :aria-label="title" @cancel.prevent="$emit('close')" @keydown.esc.prevent="$emit('close')">
    <header>
      <h2>{{ title }}</h2>
      <button class="icon-button" aria-label="关闭" @click="$emit('close')"><X /></button>
    </header>
    <div class="modal-body"><slot /></div>
    <footer v-if="$slots.footer"><slot name="footer" /></footer>
  </dialog>
</template>
