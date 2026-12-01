import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '@/services/api'

// As tarefas vêm da API; o store guarda a última lista recebida.
// Na resposta, criadoPor e responsaveis já vêm como { id, nome, email }.
export const useTarefasStore = defineStore('tarefas', () => {
  // --- state ---
  const tarefas = ref([])
  const carregada = ref(false) // a lista já veio da API ao menos uma vez?

  // --- getters ---
  const porStatus = computed(() => ({
    'a-fazer': tarefas.value.filter((t) => t.status === 'a-fazer'),
    'em-andamento': tarefas.value.filter((t) => t.status === 'em-andamento'),
    'em-revisao': tarefas.value.filter((t) => t.status === 'em-revisao'),
    concluida: tarefas.value.filter((t) => t.status === 'concluida'),
  }))

  // --- actions ---
  // Busca a lista atualizada (inclui o que outras pessoas mudaram)
  async function carregar() {
    const { data } = await api.get('/tarefas')
    tarefas.value = data
    carregada.value = true
  }

  function buscarTarefaPorId(id) {
    return tarefas.value.find((tarefa) => tarefa.id === id)
  }

  // Troca a tarefa na lista local pela versão devolvida pela API
  function substituirNaLista(tarefa) {
    const index = tarefas.value.findIndex((t) => t.id === tarefa.id)
    if (index === -1) tarefas.value.unshift(tarefa)
    else tarefas.value[index] = tarefa
  }

  async function adicionarTarefa(novaTarefa) {
    const { data } = await api.post('/tarefas', novaTarefa)
    substituirNaLista(data)
    return data
  }

  async function atualizarTarefa(id, dadosAtualizados) {
    const { data } = await api.patch(`/tarefas/${id}`, dadosAtualizados)
    substituirNaLista(data)
    return data
  }

  async function removerTarefa(id) {
    await api.delete(`/tarefas/${id}`)
    // A API já tirou o id das vinculadas das outras (RN11); aqui, só a lista local
    tarefas.value = tarefas.value
      .filter((tarefa) => tarefa.id !== id)
      .map((tarefa) => ({
        ...tarefa,
        vinculadas: tarefa.vinculadas.filter((v) => v !== id),
      }))
  }

  function limpar() {
    tarefas.value = []
    carregada.value = false
  }

  return {
    tarefas,
    carregada,
    porStatus,
    carregar,
    buscarTarefaPorId,
    adicionarTarefa,
    atualizarTarefa,
    removerTarefa,
    limpar,
  }
})
