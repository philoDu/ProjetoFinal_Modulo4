import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '@/services/api'
import { ANEXOS_POR_ENVIO } from '@/utils/anexos'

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

  // --- anexos (RN19 e RN20) ---
  // Envia arquivos (objetos File do <input type="file">) em lotes de até 5,
  // o máximo que a API aceita por requisição. FormData monta o corpo
  // multipart/form-data, o formato de formulário com arquivos.
  async function enviarAnexos(id, arquivos) {
    for (let i = 0; i < arquivos.length; i += ANEXOS_POR_ENVIO) {
      const corpo = new FormData()
      for (const arquivo of arquivos.slice(i, i + ANEXOS_POR_ENVIO)) {
        corpo.append('arquivos', arquivo)
      }
      const { data } = await api.post(`/tarefas/${id}/anexos`, corpo)
      substituirNaLista(data)
    }
  }

  async function removerAnexo(id, anexoId) {
    const { data } = await api.delete(`/tarefas/${id}/anexos/${anexoId}`)
    substituirNaLista(data)
  }

  // O download precisa do token, então não dá para usar um link comum:
  // baixa o conteúdo (Blob), cria um endereço temporário e "clica" nele
  async function baixarAnexo(id, anexo) {
    const { data } = await api.get(`/tarefas/${id}/anexos/${anexo.id}`, { responseType: 'blob' })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = anexo.nomeOriginal
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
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
    enviarAnexos,
    removerAnexo,
    baixarAnexo,
    limpar,
  }
})
