<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTarefasStore } from '@/stores/tarefas'
import { STATUS, TIPOS, buscarOpcao } from '@/utils/opcoes'
import { formatarData, estaAtrasada } from '@/utils/datas'
import BadgePrioridade from '@/components/BadgePrioridade.vue'
import AvatarUsuario from '@/components/AvatarUsuario.vue'
import AvisoMensagem from '@/components/AvisoMensagem.vue'
import DialogoConfirmacao from '@/components/DialogoConfirmacao.vue'
import { formatarTamanho, iconeAnexo } from '@/utils/anexos'

const route = useRoute()
const router = useRouter()
const tarefasStore = useTarefasStore()

const erro = ref('')
const baixando = ref(null) // id do anexo sendo baixado

async function baixar(anexo) {
  erro.value = ''
  baixando.value = anexo.id
  try {
    await tarefasStore.baixarAnexo(tarefa.value.id, anexo)
  } catch (e) {
    erro.value = e.message
  } finally {
    baixando.value = null
  }
}
const confirmandoExclusao = ref(false)
const excluindo = ref(false)

// Ao abrir o endereço direto (ou dar F5), a lista ainda não veio da API
onMounted(async () => {
  if (tarefasStore.carregada) return
  try {
    await tarefasStore.carregar()
  } catch (e) {
    erro.value = e.message
  }
})

// computed: ao navegar de uma tarefa vinculada para outra, a view é reaproveitada
const tarefa = computed(() => tarefasStore.buscarTarefaPorId(route.params.id))

// A API já manda criadoPor e responsaveis como { id, nome, email }
const responsaveis = computed(() => tarefa.value.responsaveis)

const vinculadas = computed(() =>
  tarefa.value.vinculadas.map((id) => tarefasStore.buscarTarefaPorId(id)).filter(Boolean),
)

const tipo = computed(() => buscarOpcao(TIPOS, tarefa.value.tipo))
const atrasada = computed(() => estaAtrasada(tarefa.value))

function formatarDataHora(valor) {
  return new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

function rotuloStatus(valor) {
  return buscarOpcao(STATUS, valor)?.rotulo ?? valor
}

function corStatus(valor) {
  return buscarOpcao(STATUS, valor)?.cor ?? 'bg-slate-400'
}

// A tela de detalhes é só de leitura: qualquer alteração passa pela tela de Editar.
// Excluir abre o diálogo do app (sem o confirm do navegador).
async function excluir() {
  erro.value = ''
  excluindo.value = true
  try {
    await tarefasStore.removerTarefa(tarefa.value.id)
    confirmandoExclusao.value = false
    router.push({ name: 'dashboard' })
  } catch (e) {
    confirmandoExclusao.value = false
    erro.value = e.message
  } finally {
    excluindo.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
    <AvisoMensagem v-if="erro" class="mb-4">{{ erro }}</AvisoMensagem>

    <p v-if="!tarefasStore.carregada && !erro" class="py-16 text-center text-slate-500">Carregando...</p>

    <!-- Tarefa inexistente -->
    <div v-else-if="tarefasStore.carregada && !tarefa" class="py-16 text-center">
      <h1 class="text-2xl font-bold">Tarefa não encontrada</h1>
      <p class="mt-2 text-slate-600">Ela pode ter sido excluída ou o endereço está incorreto.</p>
      <RouterLink :to="{ name: 'dashboard' }" class="mt-6 inline-block font-semibold text-blue-600 hover:underline">
        Voltar ao quadro
      </RouterLink>
    </div>

    <template v-else-if="tarefa">
      <!-- Trilha de navegação -->
      <nav aria-label="Trilha de navegação" class="mb-4 text-sm text-slate-500">
        <RouterLink :to="{ name: 'dashboard' }" class="hover:text-blue-600 hover:underline">Quadro</RouterLink>
        <span aria-hidden="true" class="mx-2">/</span>
        <span aria-current="page">{{ tarefa.codigo }}</span>
      </nav>

      <!-- Título e ações -->
      <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 class="text-2xl font-bold tracking-tight md:text-3xl">{{ tarefa.titulo }}</h1>
        <div class="flex shrink-0 gap-2">
          <RouterLink
            :to="{ name: 'editar-tarefa', params: { id: tarefa.id } }"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            Editar
          </RouterLink>
          <button
            type="button"
            class="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 shadow-sm transition-colors hover:bg-red-50"
            @click="confirmandoExclusao = true"
          >
            Excluir
          </button>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        <!-- Conteúdo principal -->
        <div class="space-y-6 lg:col-span-2">
          <section aria-labelledby="titulo-descricao" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 id="titulo-descricao" class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Descrição
            </h2>
            <p v-if="tarefa.descricao" class="whitespace-pre-line leading-relaxed text-slate-700">
              {{ tarefa.descricao }}
            </p>
            <p v-else class="italic text-slate-400">Sem descrição.</p>
          </section>

          <section
            v-if="tarefa.tipo === 'chamado' || tarefa.solucao"
            aria-labelledby="titulo-solucao"
            class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 id="titulo-solucao" class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Solução
            </h2>
            <p v-if="tarefa.solucao" class="whitespace-pre-line leading-relaxed text-slate-700">
              {{ tarefa.solucao }}
            </p>
            <p v-else class="italic text-slate-400">Ainda sem solução registrada.</p>
          </section>

          <section aria-labelledby="titulo-vinculadas" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 id="titulo-vinculadas" class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Tarefas vinculadas
            </h2>
            <ul v-if="vinculadas.length" class="divide-y divide-slate-100">
              <li v-for="v in vinculadas" :key="v.id">
                <RouterLink
                  :to="{ name: 'tarefa', params: { id: v.id } }"
                  class="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-slate-50"
                >
                  <span class="font-medium text-slate-800">
                    <span class="mr-1 text-xs font-normal text-slate-500">{{ v.codigo }}</span>
                    {{ v.titulo }}
                  </span>
                  <span class="inline-flex shrink-0 items-center gap-1.5 text-xs text-slate-600">
                    <span class="size-2 rounded-full" :class="corStatus(v.status)" aria-hidden="true"></span>
                    {{ rotuloStatus(v.status) }}
                  </span>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="italic text-slate-400">Nenhuma tarefa vinculada.</p>
          </section>

          <section aria-labelledby="titulo-anexos" class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 id="titulo-anexos" class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Anexos
            </h2>
            <ul v-if="tarefa.anexos.length" class="divide-y divide-slate-100">
              <li v-for="anexo in tarefa.anexos" :key="anexo.id" class="flex items-center justify-between gap-3 py-2.5">
                <span class="min-w-0 text-sm">
                  <span class="block truncate font-medium text-slate-800">
                    <span aria-hidden="true">{{ iconeAnexo(anexo.tipo) }}</span>
                    {{ anexo.nomeOriginal }}
                  </span>
                  <span class="text-xs text-slate-500">
                    {{ formatarTamanho(anexo.tamanho) }} · enviado em {{ formatarDataHora(anexo.enviadoEm) }}
                  </span>
                </span>
                <button
                  type="button"
                  class="botao-secundario shrink-0 px-3 py-1.5 text-sm"
                  :disabled="baixando === anexo.id"
                  @click="baixar(anexo)"
                >
                  {{ baixando === anexo.id ? 'Baixando...' : 'Baixar' }}
                  <span class="sr-only">{{ anexo.nomeOriginal }}</span>
                </button>
              </li>
            </ul>
            <p v-else class="italic text-slate-400">
              Nenhum anexo. Para anexar arquivos, use <strong class="font-semibold not-italic">Editar</strong>.
            </p>
          </section>
        </div>

        <!-- Painel de detalhes -->
        <aside aria-labelledby="titulo-detalhes" class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="titulo-detalhes" class="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Detalhes
          </h2>
          <dl class="space-y-5 text-sm">
            <div>
              <dt class="rotulo">Status</dt>
              <dd class="inline-flex items-center gap-2 text-slate-800">
                <span class="size-2.5 rounded-full" :class="corStatus(tarefa.status)" aria-hidden="true"></span>
                {{ rotuloStatus(tarefa.status) }}
              </dd>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <dt class="rotulo">Tipo</dt>
                <dd class="text-slate-800">{{ tipo ? `${tipo.icone} ${tipo.rotulo}` : tarefa.tipo }}</dd>
              </div>
              <div>
                <dt class="rotulo">Prioridade</dt>
                <dd><BadgePrioridade :prioridade="tarefa.prioridade" /></dd>
              </div>
            </div>

            <div>
              <dt class="rotulo">Pontos</dt>
              <dd class="text-slate-800">{{ tarefa.pontos ?? '—' }}</dd>
            </div>

            <div>
              <dt class="rotulo">Responsáveis</dt>
              <dd>
                <ul v-if="responsaveis.length" class="space-y-2">
                  <li v-for="u in responsaveis" :key="u.id" class="flex items-center gap-2">
                    <AvatarUsuario :nome="u.nome" />
                    <span class="text-slate-800">{{ u.nome }}</span>
                  </li>
                </ul>
                <span v-else class="italic text-slate-400">Ninguém atribuído</span>
              </dd>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <dt class="rotulo">Início</dt>
                <dd class="text-slate-800">{{ formatarData(tarefa.dataInicio) || '—' }}</dd>
              </div>
              <div>
                <dt class="rotulo">Entrega</dt>
                <dd :class="atrasada ? 'font-semibold text-red-600' : 'text-slate-800'">
                  {{ formatarData(tarefa.dataEntrega) || '—' }}
                  <span v-if="atrasada" class="block text-xs">Atrasada</span>
                </dd>
              </div>
            </div>

            <div class="space-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <p>
                Criada por {{ tarefa.criadoPor?.nome ?? 'usuário removido' }} em
                {{ formatarDataHora(tarefa.criadoEm) }}
              </p>
              <p v-if="tarefa.concluidaEm">Concluída em {{ formatarDataHora(tarefa.concluidaEm) }}</p>
            </div>
          </dl>
        </aside>
      </div>

      <DialogoConfirmacao
        :aberto="confirmandoExclusao"
        titulo="Excluir tarefa?"
        texto-confirmar="Excluir"
        perigo
        :processando="excluindo"
        @confirmar="excluir"
        @cancelar="confirmandoExclusao = false"
      >
        A tarefa <strong>{{ tarefa.codigo }} — {{ tarefa.titulo }}</strong> será excluída e removida dos
        vínculos das outras tarefas. Esta ação não pode ser desfeita.
      </DialogoConfirmacao>
    </template>
  </div>
</template>
