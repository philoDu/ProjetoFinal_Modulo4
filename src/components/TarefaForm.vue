<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useTarefasStore } from '@/stores/tarefas'
import { STATUS, PRIORIDADES, TIPOS } from '@/utils/opcoes'
import { hojeMaisDias } from '@/utils/datas'
import {
  ANEXO_ACEITOS,
  ANEXO_TAMANHO_MAX,
  ANEXO_TIPOS,
  ANEXOS_POR_TAREFA,
  formatarTamanho,
  iconeAnexo,
} from '@/utils/anexos'
import AvisoMensagem from './AvisoMensagem.vue'

const props = defineProps({
  tarefa: { type: Object, default: null }, // null = criação; objeto = edição
  textoBotao: { type: String, default: 'Salvar' },
  // Função assíncrona da view que envia os dados à API.
  // Recebe (dados, { novos, remover }): arquivos a enviar e ids de anexos a remover.
  aoSalvar: { type: Function, required: true },
})
const emit = defineEmits(['cancelar'])

const auth = useAuthStore()
const tarefasStore = useTarefasStore()

const TITULO_MIN = 3
const TITULO_MAX = 120

// Cópia local dos dados: a API só recebe quando o usuário confirmar.
// Os responsáveis chegam como { id, nome, email }; o formulário usa só os ids.
// Na criação, as datas já vêm preenchidas com o padrão da API (RN03).
const form = reactive({
  tipo: props.tarefa?.tipo ?? 'tarefa',
  titulo: props.tarefa?.titulo ?? '',
  descricao: props.tarefa?.descricao ?? '',
  status: props.tarefa?.status ?? 'a-fazer',
  prioridade: props.tarefa?.prioridade ?? 'media',
  responsaveis: (props.tarefa?.responsaveis ?? []).map((u) => u.id),
  dataInicio: props.tarefa ? (props.tarefa.dataInicio ?? '') : hojeMaisDias(0),
  dataEntrega: props.tarefa ? (props.tarefa.dataEntrega ?? '') : hojeMaisDias(30),
  pontos: props.tarefa?.pontos ?? '',
  vinculadas: [...(props.tarefa?.vinculadas ?? [])],
  solucao: props.tarefa?.solucao ?? '',
})

const erroGeral = ref('') // erro devolvido pela API
const erros = ref({}) // { campo: mensagem }, da validação feita aqui
const tentouEnviar = ref(false)
const enviando = ref(false)

const concluindo = computed(() => form.status === 'concluida')

// RN18: concluída sem responsável -> quem está salvando é atribuído
const vaiAtribuirUsuario = computed(() => concluindo.value && form.responsaveis.length === 0)

// Uma tarefa não pode ser vinculada a ela mesma
const tarefasDisponiveis = computed(() =>
  tarefasStore.tarefas.filter((t) => t.id !== props.tarefa?.id),
)

// --- Anexos: nada é enviado ou removido antes de salvar ---
const anexosAtuais = computed(() => props.tarefa?.anexos ?? [])
const anexosNovos = ref([]) // objetos File escolhidos na janela de arquivos
const anexosRemover = ref([]) // ids dos anexos atuais marcados para remoção
const erroAnexos = ref('')

const totalAnexos = computed(
  () => anexosAtuais.value.length - anexosRemover.value.length + anexosNovos.value.length,
)

// RN19: confere tipo, tamanho e quantidade antes de aceitar cada arquivo
function escolherArquivos(evento) {
  erroAnexos.value = ''
  const recusados = []
  for (const arquivo of evento.target.files) {
    if (!ANEXO_TIPOS.includes(arquivo.type)) {
      recusados.push(`${arquivo.name}: tipo não permitido`)
    } else if (arquivo.size > ANEXO_TAMANHO_MAX) {
      recusados.push(`${arquivo.name}: maior que 5 MB`)
    } else if (totalAnexos.value >= ANEXOS_POR_TAREFA) {
      recusados.push(`${arquivo.name}: a tarefa já tem ${ANEXOS_POR_TAREFA} anexos`)
    } else {
      anexosNovos.value.push(arquivo)
    }
  }
  if (recusados.length) erroAnexos.value = `Não adicionados — ${recusados.join('; ')}.`
  evento.target.value = '' // permite escolher o mesmo arquivo de novo
}

function tirarNovo(indice) {
  anexosNovos.value.splice(indice, 1)
  erroAnexos.value = ''
}

function alternarRemocao(id) {
  const posicao = anexosRemover.value.indexOf(id)
  if (posicao === -1) anexosRemover.value.push(id)
  else if (totalAnexos.value < ANEXOS_POR_TAREFA) anexosRemover.value.splice(posicao, 1)
  else erroAnexos.value = `A tarefa aceita no máximo ${ANEXOS_POR_TAREFA} anexos.`
}

// Lista de usuários para escolher responsáveis
onMounted(async () => {
  try {
    await auth.carregarUsuarios()
  } catch (e) {
    erroGeral.value = e.message
  }
})

const vazio = (valor) => valor === '' || valor === null || valor === undefined

// Mesmas regras da API, para avisar antes de enviar (a API confere de novo)
function validar() {
  const novos = {}
  const titulo = form.titulo.trim()
  if (!titulo) novos.titulo = 'O título é obrigatório.'
  else if (titulo.length < TITULO_MIN) novos.titulo = `Use no mínimo ${TITULO_MIN} caracteres.`
  else if (titulo.length > TITULO_MAX) novos.titulo = `Use no máximo ${TITULO_MAX} caracteres.`

  if (!vazio(form.pontos)) {
    const pontos = Number(form.pontos)
    const centesimos = pontos * 100
    if (Number.isNaN(pontos) || pontos < 0 || Math.abs(centesimos - Math.round(centesimos)) > 1e-9) {
      novos.pontos = 'Use um número não negativo, com até duas casas decimais (RN12).'
    }
  }

  // RN05
  if (form.dataInicio && form.dataEntrega && form.dataEntrega < form.dataInicio) {
    novos.dataEntrega = 'A entrega não pode ser anterior ao início.'
  }

  // RN14: para concluir, tudo isto precisa estar preenchido
  if (concluindo.value) {
    if (!form.solucao.trim()) novos.solucao = 'Preencha a solução para concluir.'
    if (vazio(form.pontos)) novos.pontos ??= 'Preencha os pontos para concluir (pode ser 0).'
    if (!form.dataInicio) novos.dataInicio = 'Preencha a data de início para concluir.'
    if (!form.dataEntrega) novos.dataEntrega ??= 'Preencha a data de entrega para concluir.'
  }

  erros.value = novos
  return Object.keys(novos).length === 0
}

// Depois da primeira tentativa, os erros se atualizam enquanto a pessoa corrige
function revalidar() {
  if (tentouEnviar.value) validar()
}

async function enviar() {
  erroGeral.value = ''
  tentouEnviar.value = true
  if (!validar()) {
    erroGeral.value = 'Corrija os campos destacados.'
    // Leva o cursor (e a tela) até o primeiro campo com problema
    await nextTick()
    document.querySelector('form [aria-invalid="true"]')?.focus()
    return
  }
  enviando.value = true
  try {
    await props.aoSalvar({
      ...form,
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      pontos: vazio(form.pontos) ? null : Number(form.pontos), // vazio = sem pontos
      solucao: form.solucao.trim(),
      responsaveis: [...form.responsaveis],
      vinculadas: [...form.vinculadas],
    }, { novos: [...anexosNovos.value], remover: [...anexosRemover.value] })
  } catch (e) {
    erroGeral.value = e.message // mensagem da API
  } finally {
    enviando.value = false
  }
}

// Liga o campo à mensagem de erro dele, para o leitor de tela anunciar
function atributosErro(campo, dica = '') {
  const ids = [erros.value[campo] ? `erro-${campo}` : '', dica].filter(Boolean).join(' ')
  return { 'aria-invalid': erros.value[campo] ? 'true' : 'false', 'aria-describedby': ids || undefined }
}
</script>

<template>
  <!-- novalidate: as mensagens são do app, não os balões do navegador -->
  <form
    novalidate
    class="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6"
    @submit.prevent="enviar"
    @input="revalidar"
    @change="revalidar"
  >
    <AvisoMensagem v-if="erroGeral">{{ erroGeral }}</AvisoMensagem>

    <div>
      <label for="titulo" class="rotulo">Título <span class="text-red-600" aria-hidden="true">*</span></label>
      <input id="titulo" v-model="form.titulo" type="text" class="campo" v-bind="atributosErro('titulo')" />
      <p v-if="erros.titulo" id="erro-titulo" class="erro-campo">{{ erros.titulo }}</p>
    </div>

    <div>
      <label for="descricao" class="rotulo">Descrição</label>
      <textarea id="descricao" v-model="form.descricao" rows="5" class="campo resize-y"></textarea>
    </div>

    <div class="grid gap-6 sm:grid-cols-2">
      <div>
        <label for="tipo" class="rotulo">Tipo</label>
        <select id="tipo" v-model="form.tipo" class="campo">
          <option v-for="t in TIPOS" :key="t.valor" :value="t.valor">{{ t.icone }} {{ t.rotulo }}</option>
        </select>
      </div>
      <div>
        <label for="pontos" class="rotulo">
          Pontos <span v-if="concluindo" class="text-red-600" aria-hidden="true">*</span>
        </label>
        <input id="pontos" v-model="form.pontos" type="number" min="0" step="0.01" class="campo" v-bind="atributosErro('pontos')" />
        <p v-if="erros.pontos" id="erro-pontos" class="erro-campo">{{ erros.pontos }}</p>
      </div>
      <div>
        <label for="status" class="rotulo">Status</label>
        <select id="status" v-model="form.status" class="campo">
          <option v-for="s in STATUS" :key="s.valor" :value="s.valor">{{ s.rotulo }}</option>
        </select>
      </div>
      <div>
        <label for="prioridade" class="rotulo">Prioridade</label>
        <select id="prioridade" v-model="form.prioridade" class="campo">
          <option v-for="p in PRIORIDADES" :key="p.valor" :value="p.valor">{{ p.rotulo }}</option>
        </select>
      </div>
      <div>
        <label for="data-inicio" class="rotulo">
          Data de início <span v-if="concluindo" class="text-red-600" aria-hidden="true">*</span>
        </label>
        <input id="data-inicio" v-model="form.dataInicio" type="date" class="campo" v-bind="atributosErro('dataInicio')" />
        <p v-if="erros.dataInicio" id="erro-dataInicio" class="erro-campo">{{ erros.dataInicio }}</p>
      </div>
      <div>
        <label for="data-entrega" class="rotulo">
          Data de entrega <span v-if="concluindo" class="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id="data-entrega"
          v-model="form.dataEntrega"
          type="date"
          :min="form.dataInicio || undefined"
          class="campo"
          v-bind="atributosErro('dataEntrega', !tarefa ? 'entrega-dica' : '')"
        />
        <p v-if="erros.dataEntrega" id="erro-dataEntrega" class="erro-campo">{{ erros.dataEntrega }}</p>
        <p v-if="!tarefa" id="entrega-dica" class="mt-1.5 text-xs text-slate-500">Padrão: 30 dias a partir de hoje.</p>
      </div>
    </div>

    <!-- Todos os tipos podem registrar a solução; ela é obrigatória para concluir (RN14) -->
    <div>
      <label for="solucao" class="rotulo">
        Solução <span v-if="concluindo" class="text-red-600" aria-hidden="true">*</span>
      </label>
      <textarea
        id="solucao"
        v-model="form.solucao"
        rows="3"
        class="campo resize-y"
        v-bind="atributosErro('solucao', 'solucao-dica')"
      ></textarea>
      <p v-if="erros.solucao" id="erro-solucao" class="erro-campo">{{ erros.solucao }}</p>
      <p id="solucao-dica" class="mt-1.5 text-xs text-slate-500">
        O que foi feito para resolver. Obrigatória para concluir, junto com os pontos e as datas.
      </p>
    </div>

    <fieldset>
      <legend class="rotulo">Responsáveis</legend>
      <div class="grid gap-2 sm:grid-cols-2">
        <label
          v-for="u in auth.usuarios"
          :key="u.id"
          class="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm transition-colors hover:bg-slate-50 has-[:checked]:border-blue-300 has-[:checked]:bg-blue-50"
        >
          <input v-model="form.responsaveis" type="checkbox" :value="u.id" class="size-4 accent-blue-600" />
          {{ u.nome }}
        </label>
      </div>
      <AvisoMensagem v-if="vaiAtribuirUsuario" tipo="atencao" class="mt-3">
        Ninguém está atribuído: ao concluir, você ({{ auth.usuarioLogado?.nome }}) será adicionado
        como responsável.
      </AvisoMensagem>
    </fieldset>

    <fieldset>
      <legend class="rotulo">Tarefas vinculadas</legend>
      <div v-if="tarefasDisponiveis.length" class="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
        <label
          v-for="t in tarefasDisponiveis"
          :key="t.id"
          class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-slate-50"
        >
          <input v-model="form.vinculadas" type="checkbox" :value="t.id" class="size-4 accent-blue-600" />
          <span class="text-xs text-slate-500">{{ t.codigo }}</span>
          {{ t.titulo }}
        </label>
      </div>
      <p v-else class="text-sm italic text-slate-400">Não há outras tarefas para vincular.</p>
    </fieldset>

    <fieldset>
      <legend class="rotulo">Anexos <span class="font-normal text-slate-500">({{ totalAnexos }} de {{ ANEXOS_POR_TAREFA }})</span></legend>

      <ul v-if="anexosAtuais.length || anexosNovos.length" class="mb-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
        <li v-for="anexo in anexosAtuais" :key="anexo.id" class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          <span class="min-w-0 truncate" :class="{ 'text-slate-400 line-through': anexosRemover.includes(anexo.id) }">
            <span aria-hidden="true">{{ iconeAnexo(anexo.tipo) }}</span>
            {{ anexo.nomeOriginal }}
            <span class="text-xs text-slate-500">· {{ formatarTamanho(anexo.tamanho) }}</span>
          </span>
          <button
            type="button"
            class="shrink-0 rounded-md px-2 py-1 text-xs font-semibold transition-colors"
            :class="anexosRemover.includes(anexo.id) ? 'text-blue-700 hover:bg-blue-50' : 'text-red-700 hover:bg-red-50'"
            @click="alternarRemocao(anexo.id)"
          >
            {{ anexosRemover.includes(anexo.id) ? 'Manter' : 'Remover' }}
            <span class="sr-only">{{ anexo.nomeOriginal }}</span>
          </button>
        </li>
        <li v-for="(arquivo, indice) in anexosNovos" :key="`novo-${indice}-${arquivo.name}`" class="flex items-center justify-between gap-3 px-3 py-2 text-sm">
          <span class="min-w-0 truncate">
            <span aria-hidden="true">{{ iconeAnexo(arquivo.type) }}</span>
            {{ arquivo.name }}
            <span class="text-xs text-slate-500">· {{ formatarTamanho(arquivo.size) }}</span>
            <span class="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">novo</span>
          </span>
          <button type="button" class="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50" @click="tirarNovo(indice)">
            Tirar <span class="sr-only">{{ arquivo.name }}</span>
          </button>
        </li>
      </ul>

      <AvisoMensagem v-if="anexosRemover.length" tipo="atencao" class="mb-3">
        {{ anexosRemover.length }} anexo(s) marcado(s) para remoção ao salvar.
      </AvisoMensagem>
      <AvisoMensagem v-if="erroAnexos" class="mb-3">{{ erroAnexos }}</AvisoMensagem>

      <label
        v-if="totalAnexos < ANEXOS_POR_TAREFA"
        class="flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-600 transition-colors hover:border-blue-400 hover:bg-blue-50 focus-within:border-blue-600"
      >
        <span class="font-semibold text-blue-700">Escolher arquivos</span>
        <span class="text-xs text-slate-500">Imagens (PNG, JPEG, GIF, WEBP), PDF ou texto · até 5 MB cada</span>
        <input type="file" multiple :accept="ANEXO_ACEITOS" class="sr-only" @change="escolherArquivos" />
      </label>
      <p class="mt-1.5 text-xs text-slate-500">Os arquivos são enviados e removidos ao salvar a tarefa.</p>
    </fieldset>

    <div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
      <button type="button" class="botao-secundario" @click="emit('cancelar')">Cancelar</button>
      <button type="submit" class="botao-primario sm:w-auto" :disabled="enviando">
        {{ enviando ? 'Salvando...' : textoBotao }}
      </button>
    </div>
  </form>
</template>
