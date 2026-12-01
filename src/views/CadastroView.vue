<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AuthLayout from "@/components/AuthLayout.vue";
import AvisoMensagem from "@/components/AvisoMensagem.vue";

const auth = useAuthStore();
const router = useRouter();

const SENHA_MIN = 6; // mesmo mínimo da API
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // mesmo formato da API

const nome = ref("");
const email = ref("");
const senha = ref("");
const confirmacao = ref("");
const erro = ref("");
const erros = ref({});
const enviando = ref(false);

function validar() {
  const novos = {};
  if (!nome.value.trim()) novos.nome = "Informe o seu nome.";
  if (!email.value.trim()) novos.email = "Informe o e-mail.";
  else if (!FORMATO_EMAIL.test(email.value.trim()))
    novos.email = "E-mail inválido.";
  if (senha.value.length < SENHA_MIN)
    novos.senha = `A senha deve ter no mínimo ${SENHA_MIN} caracteres.`;
  if (confirmacao.value !== senha.value)
    novos.confirmacao = "As senhas não conferem.";
  erros.value = novos;
  return Object.keys(novos).length === 0;
}

async function cadastrar() {
  erro.value = "";
  if (!validar()) return;
  enviando.value = true;
  try {
    await auth.cadastrar({
      nome: nome.value,
      email: email.value,
      senha: senha.value,
    });
    router.push({ name: "dashboard" });
  } catch (e) {
    erro.value = e.message;
  } finally {
    enviando.value = false;
  }
}

// Liga o campo à mensagem de erro dele, para o leitor de tela anunciar
function atributosErro(campo, dica) {
  const ids = [erros.value[campo] ? `erro-${campo}` : "", dica]
    .filter(Boolean)
    .join(" ");
  return {
    "aria-invalid": erros.value[campo] ? "true" : "false",
    "aria-describedby": ids || undefined,
  };
}
</script>

<template>
  <AuthLayout
    titulo="Criar conta"
    subtitulo="Comece a organizar suas tarefas em minutos."
  >
    <!-- novalidate: as mensagens são do app, não os balões do navegador -->
    <form novalidate class="space-y-5" @submit.prevent="cadastrar">
      <AvisoMensagem v-if="erro">{{ erro }}</AvisoMensagem>

      <div>
        <label for="nome" class="rotulo">Nome completo</label>
        <input
          id="nome"
          v-model="nome"
          type="text"
          autocomplete="name"
          class="campo"
          v-bind="atributosErro('nome')"
        />
        <p v-if="erros.nome" id="erro-nome" class="erro-campo">
          {{ erros.nome }}
        </p>
      </div>

      <div>
        <label for="email" class="rotulo">E-mail</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="email"
          class="campo"
          placeholder="voce@exemplo.com"
          v-bind="atributosErro('email')"
        />
        <p v-if="erros.email" id="erro-email" class="erro-campo">
          {{ erros.email }}
        </p>
      </div>

      <div>
        <label for="senha" class="rotulo">Senha</label>
        <input
          id="senha"
          v-model="senha"
          type="password"
          autocomplete="new-password"
          class="campo"
          v-bind="atributosErro('senha', 'senha-dica')"
        />
        <p v-if="erros.senha" id="erro-senha" class="erro-campo">
          {{ erros.senha }}
        </p>
        <p id="senha-dica" class="mt-1.5 text-xs text-slate-500">
          Mínimo de {{ SENHA_MIN }} caracteres.
        </p>
      </div>

      <div>
        <label for="confirmacao" class="rotulo">Confirmar senha</label>
        <input
          id="confirmacao"
          v-model="confirmacao"
          type="password"
          autocomplete="new-password"
          class="campo"
          v-bind="atributosErro('confirmacao')"
        />
        <p v-if="erros.confirmacao" id="erro-confirmacao" class="erro-campo">
          {{ erros.confirmacao }}
        </p>
      </div>

      <button type="submit" class="botao-primario" :disabled="enviando">
        {{ enviando ? "Criando conta..." : "Criar conta" }}
      </button>
    </form>

    <p class="mt-6 text-center text-sm text-slate-600">
      Já tem uma conta?
      <RouterLink
        :to="{ name: 'login' }"
        class="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
      >
        Entrar
      </RouterLink>
    </p>
  </AuthLayout>
</template>
