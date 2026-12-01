<script setup>
import { ref, watch } from 'vue'

// Diálogo de confirmação no estilo do app (substitui o window.confirm).
// O <dialog> com showModal() já bloqueia o resto da página, prende o foco
// dentro dele e fecha com Esc; o visual é todo nosso.
const props = defineProps({
  aberto: { type: Boolean, default: false },
  titulo: { type: String, required: true },
  textoConfirmar: { type: String, default: 'Confirmar' },
  perigo: { type: Boolean, default: false }, // botão vermelho (ex.: excluir)
  processando: { type: Boolean, default: false },
})
const emit = defineEmits(['confirmar', 'cancelar'])

const dialogo = ref(null)

watch(
  () => props.aberto,
  (aberto) => {
    if (aberto && !dialogo.value.open) dialogo.value.showModal()
    if (!aberto && dialogo.value.open) dialogo.value.close()
  },
)

// Esc ou clique fora (no fundo escurecido) = cancelar
function aoCancelar(evento) {
  evento.preventDefault()
  if (!props.processando) emit('cancelar')
}

function aoClicarFora(evento) {
  if (evento.target === dialogo.value) aoCancelar(evento)
}
</script>

<template>
  <dialog
    ref="dialogo"
    aria-labelledby="dialogo-titulo"
    class="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-0 shadow-xl backdrop:bg-slate-900/50"
    @cancel="aoCancelar"
    @click="aoClicarFora"
  >
    <div class="p-6">
      <h2 id="dialogo-titulo" class="text-lg font-semibold text-slate-900">{{ titulo }}</h2>
      <div class="mt-2 text-sm text-slate-600"><slot /></div>
      <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" class="botao-secundario" :disabled="processando" @click="emit('cancelar')">
          Cancelar
        </button>
        <button
          type="button"
          :class="perigo ? 'botao-perigo' : 'botao-primario sm:w-auto'"
          :disabled="processando"
          @click="emit('confirmar')"
        >
          {{ processando ? 'Aguarde...' : textoConfirmar }}
        </button>
      </div>
    </div>
  </dialog>
</template>
