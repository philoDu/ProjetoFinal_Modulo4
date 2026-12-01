<script setup>
import { computed } from 'vue'

// Aviso no estilo do app (substitui os alertas do navegador).
// erro: algo deu errado; atencao: algo vai acontecer; sucesso: deu certo.
const props = defineProps({
  tipo: { type: String, default: 'erro' }, // 'erro' | 'atencao' | 'sucesso'
})

const estilos = {
  erro: { classes: 'border-red-200 bg-red-50 text-red-700', icone: '⚠️' },
  atencao: { classes: 'border-amber-200 bg-amber-50 text-amber-800', icone: 'ℹ️' },
  sucesso: { classes: 'border-emerald-200 bg-emerald-50 text-emerald-800', icone: '✅' },
}

const estilo = computed(() => estilos[props.tipo] ?? estilos.erro)
// Erros interrompem o leitor de tela (alert); os outros avisos esperam a vez (status)
const papel = computed(() => (props.tipo === 'erro' ? 'alert' : 'status'))
</script>

<template>
  <div :role="papel" class="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm" :class="estilo.classes">
    <span aria-hidden="true">{{ estilo.icone }}</span>
    <div><slot /></div>
  </div>
</template>
