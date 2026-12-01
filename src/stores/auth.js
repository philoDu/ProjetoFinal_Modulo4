import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { carregar } from '@/utils/storage'
import { api, lerToken, salvarToken } from '@/services/api'

// O token JWT tem 3 partes separadas por ponto; a do meio (payload) traz
// "exp", o vencimento em segundos. Só lemos: quem confere a assinatura é a API.
function tokenVencido(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.exp * 1000 < Date.now()
  } catch {
    return true
  }
}

export const useAuthStore = defineStore('auth', () => {
  // --- state ---
  const tokenInicial = lerToken()
  const sessaoValida = tokenInicial && !tokenVencido(tokenInicial)
  const token = ref(sessaoValida ? tokenInicial : null)
  const usuarioLogado = ref(sessaoValida ? carregar('usuarioLogado', null) : null)
  const usuarios = ref([]) // lista da API, para escolher responsáveis

  // --- getters ---
  const estaLogado = computed(() => token.value !== null && usuarioLogado.value !== null)

  // --- actions ---
  // A API devolve { token, usuario } no cadastro e no login
  function iniciarSessao(resposta) {
    token.value = resposta.token
    usuarioLogado.value = resposta.usuario
  }

  async function cadastrar({ nome, email, senha }) {
    const { data } = await api.post('/auth/registro', { nome, email, senha })
    iniciarSessao(data)
  }

  async function login(email, senha) {
    const { data } = await api.post('/auth/login', { email, senha })
    iniciarSessao(data)
  }

  function logout() {
    token.value = null
    usuarioLogado.value = null
    usuarios.value = []
  }

  async function carregarUsuarios() {
    const { data } = await api.get('/usuarios')
    usuarios.value = data
  }

  // --- persistência: a sessão sobrevive ao recarregar a página ---
  watch(token, (valor) => salvarToken(valor), { immediate: true })
  watch(
    usuarioLogado,
    (valor) => {
      if (valor) localStorage.setItem('usuarioLogado', JSON.stringify(valor))
      else localStorage.removeItem('usuarioLogado')
    },
    { immediate: true },
  )

  return { usuarios, usuarioLogado, estaLogado, cadastrar, login, logout, carregarUsuarios }
})
