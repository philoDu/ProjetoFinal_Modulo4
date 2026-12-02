<script setup>
import { computed } from 'vue'
import { formatarData, estaAtrasada } from '@/utils/datas'
import { TIPOS, buscarOpcao } from '@/utils/opcoes'
import BadgePrioridade from './BadgePrioridade.vue'
import AvatarUsuario from './AvatarUsuario.vue'

const props = defineProps({
  tarefa: { type: Object, required: true },
})

// A API já manda os responsáveis como { id, nome, email }
const responsaveis = computed(() => props.tarefa.responsaveis)
const tipo = computed(() => buscarOpcao(TIPOS, props.tarefa.tipo))
const atrasada = computed(() => estaAtrasada(props.tarefa))
</script>

<template>
  <article
    class="relative rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
  >
    <p class="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <span v-if="tipo" :title="tipo.rotulo" aria-hidden="true">{{ tipo.icone }}</span>
      <span v-if="tipo" class="sr-only">{{ tipo.rotulo }}</span>
      {{ tarefa.codigo }}
    </p>
    <div class="mb-3 flex items-start justify-between gap-2">
      <h3 class="font-medium leading-snug text-slate-900">
        <!-- O "after:" estica a área clicável do link pelo card inteiro -->
        <RouterLink
          :to="{ name: 'tarefa', params: { id: tarefa.id } }"
          class="after:absolute after:inset-0 after:rounded-lg focus:outline-none"
        >
          {{ tarefa.titulo }}
        </RouterLink>
      </h3>
      <BadgePrioridade :prioridade="tarefa.prioridade" class="shrink-0" />
    </div>

    <div class="flex items-center justify-between gap-2 text-xs text-slate-500">
      <span
        v-if="tarefa.dataEntrega"
        class="inline-flex items-center gap-1"
        :class="{ 'font-semibold text-red-600': atrasada }"
      >
        <span aria-hidden="true">📅</span>
        <span class="sr-only">Entrega:</span>
        {{ formatarData(tarefa.dataEntrega) }}
        <span v-if="atrasada">(atrasada)</span>
      </span>

      <div class="flex items-center gap-3">
        <span v-if="tarefa.pontos != null" class="inline-flex items-center gap-1" title="Pontos">
          <span aria-hidden="true">⭐</span>
          {{ tarefa.pontos }}
          <span class="sr-only">pontos</span>
        </span>
        <span v-if="tarefa.anexos?.length" class="inline-flex items-center gap-1">
          <span aria-hidden="true">📎</span>
          {{ tarefa.anexos.length }}
          <span class="sr-only">anexos</span>
        </span>
        <span v-if="tarefa.vinculadas.length" class="inline-flex items-center gap-1">
          <span aria-hidden="true">🔗</span>
          {{ tarefa.vinculadas.length }}
          <span class="sr-only">tarefas vinculadas</span>
        </span>
        <div class="flex -space-x-2">
          <AvatarUsuario v-for="usuario in responsaveis" :key="usuario.id" :nome="usuario.nome" />
        </div>
      </div>
    </div>
  </article>
</template>
