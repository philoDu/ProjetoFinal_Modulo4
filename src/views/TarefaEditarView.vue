<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTarefasStore } from '@/stores/tarefas'
import TarefaForm from '@/components/TarefaForm.vue'
import AvisoMensagem from '@/components/AvisoMensagem.vue'

const route = useRoute()
const router = useRouter()
const tarefasStore = useTarefasStore()

const tarefa = computed(() => tarefasStore.buscarTarefaPorId(route.params.id))
const erroCarga = ref('')
// Aviso vindo da tela de criação (ex.: anexos que não foram enviados)
const aviso = ref(history.state?.aviso ?? '')

// Ao abrir o endereço direto (ou dar F5), a lista ainda não veio da API
onMounted(async () => {
  if (tarefasStore.carregada) return
  try {
    await tarefasStore.carregar()
  } catch (e) {
    erroCarga.value = e.message
  }
})

function voltarParaDetalhes() {
  router.push({ name: 'tarefa', params: { id: tarefa.value.id } })
}

// Salva os dados e depois aplica os anexos: primeiro as remoções (liberam
// espaço no limite de 10, RN19), depois os envios
async function salvar(dados, anexos) {
  const id = tarefa.value.id
  await tarefasStore.atualizarTarefa(id, dados)
  // Numa nova tentativa, ignora os que já foram removidos na anterior
  const presentes = new Set(tarefa.value.anexos.map((a) => a.id))
  for (const anexoId of anexos.remover.filter((a) => presentes.has(a))) {
    await tarefasStore.removerAnexo(id, anexoId)
  }
  if (anexos.novos.length) await tarefasStore.enviarAnexos(id, anexos.novos)
  voltarParaDetalhes()
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-8">
    <AvisoMensagem v-if="erroCarga">{{ erroCarga }}</AvisoMensagem>
    <p v-else-if="!tarefasStore.carregada" class="py-16 text-center text-slate-500">Carregando...</p>

    <div v-else-if="!tarefa" class="py-16 text-center">
      <h1 class="text-2xl font-bold">Tarefa não encontrada</h1>
      <RouterLink :to="{ name: 'dashboard' }" class="mt-6 inline-block font-semibold text-blue-600 hover:underline">
        Voltar ao quadro
      </RouterLink>
    </div>

    <template v-else>
      <h1 class="mb-6 text-2xl font-bold tracking-tight">Editar tarefa {{ tarefa.codigo }}</h1>
      <AvisoMensagem v-if="aviso" tipo="atencao" class="mb-6">{{ aviso }}</AvisoMensagem>
      <TarefaForm
        :key="tarefa.id"
        :tarefa="tarefa"
        texto-botao="Salvar alterações"
        :ao-salvar="salvar"
        @cancelar="voltarParaDetalhes"
      />
    </template>
  </div>
</template>
