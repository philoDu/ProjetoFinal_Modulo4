<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AuthLayout from "@/components/AuthLayout.vue";
import AvisoMensagem from "@/components/AvisoMensagem.vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const email = ref("");
const senha = ref("");
const erro = ref("");
const erros = ref({});
const enviando = ref(false);

function validar() {
  const novos = {};
  if (!email.value.trim()) novos.email = "Informe o e-mail.";
  if (!senha.value) novos.senha = "Informe a senha.";
  erros.value = novos;
  return Object.keys(novos).length === 0;
}

async function entrar() {
  erro.value = "";
  if (!validar()) return;
  enviando.value = true;
  try {
    await auth.login(email.value, senha.value);
    // Volta para a página que a pessoa tentou acessar, se for um caminho interno
    const destino = route.query.redirect;
    const caminhoInterno =
      typeof destino === "string" && destino.startsWith("/");
    router.push(caminhoInterno ? destino : { name: "dashboard" });
  } catch (e) {
    erro.value = e.message;
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <AuthLayout
    titulo="Entrar"
    subtitulo="Acesse sua conta para gerenciar suas tarefas."
  >
    <!-- novalidate: as mensagens são do app, não os balões do navegador -->
    <form novalidate class="space-y-5" @submit.prevent="entrar">
      <AvisoMensagem v-if="erro">{{ erro }}</AvisoMensagem>

      <div>
        <label for="email" class="rotulo">E-mail</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="email"
          class="campo"
          placeholder="voce@exemplo.com"
          :aria-invalid="erros.email ? 'true' : 'false'"
          :aria-describedby="erros.email ? 'erro-email' : undefined"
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
          autocomplete="current-password"
          class="campo"
          :aria-invalid="erros.senha ? 'true' : 'false'"
          :aria-describedby="erros.senha ? 'erro-senha' : undefined"
        />
        <p v-if="erros.senha" id="erro-senha" class="erro-campo">
          {{ erros.senha }}
        </p>
      </div>

      <button type="submit" class="botao-primario" :disabled="enviando">
        {{ enviando ? "Entrando..." : "Entrar" }}
      </button>
    </form>

    <p class="mt-6 text-center text-sm text-slate-600">
      Não tem uma conta?
      <RouterLink
        :to="{ name: 'cadastro' }"
        class="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
      >
        Cadastre-se
      </RouterLink>
    </p>
  </AuthLayout>
</template>
