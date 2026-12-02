<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTarefasStore } from '@/stores/tarefas'
import TarefaForm from '@/components/TarefaForm.vue'

const router = useRouter()
const tarefasStore = useTarefasStore()

// A lista é usada para escolher as tarefas vinculadas
onMounted(() => {
  if (!tarefasStore.carregada) tarefasStore.carregar().catch(() => {})
})

// Se a API recusar a tarefa, o erro sobe para o formulário, que mostra a mensagem
async function criar(dados, anexos) {
  const nova = await tarefasStore.adicionarTarefa(dados)
  try {
    if (anexos.novos.length) await tarefasStore.enviarAnexos(nova.id, anexos.novos)
  } catch (e) {
    // A tarefa já existe: vai para a edição dela (reenviar aqui a duplicaria)
    router.push({
      name: 'editar-tarefa',
      params: { id: nova.id },
      state: { aviso: `A tarefa foi criada, mas os anexos não foram enviados: ${e.message}` },
    })
    return
  }
  router.push({ name: 'tarefa', params: { id: nova.id } })
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-8">
    <h1 class="mb-6 text-2xl font-bold tracking-tight">Nova tarefa</h1>
    <TarefaForm texto-botao="Criar tarefa" :ao-salvar="criar" @cancelar="router.push({ name: 'dashboard' })" />
  </div>
</template>
