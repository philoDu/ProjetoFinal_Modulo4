import axios from 'axios'

// Cliente HTTP da API do TaskFlow (backend do Módulo 5).
// VITE_API_URL vem do .env.development (local) ou, no Render, da variável de
// ambiente do Static Site (o Vite a embute no código durante o build).
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
})

// --- token: guardado no localStorage para a sessão sobreviver ao F5 ---
const CHAVE_TOKEN = 'token'

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN)
}

export function salvarToken(token) {
  if (token) localStorage.setItem(CHAVE_TOKEN, token)
  else localStorage.removeItem(CHAVE_TOKEN)
}

// Toda requisição leva o token no cabeçalho, se houver um
api.interceptors.request.use((config) => {
  const token = lerToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Quem trata a sessão expirada é definido no main.js (store + router),
// para este arquivo não depender deles (evita importação circular)
let aoNaoAutorizado = () => {}
export function definirAoNaoAutorizado(funcao) {
  aoNaoAutorizado = funcao
}

// Transforma o erro do Axios em um Error com a mensagem da API, em português.
// A API responde { erro } e, nos erros de validação, também { campos }.
api.interceptors.response.use(
  (resposta) => resposta,
  async (erro) => {
    const resposta = erro.response
    if (!resposta) {
      return Promise.reject(new Error('Não foi possível conectar à API. Tente novamente.'))
    }
    // 401 fora do login (token vencido ou inválido): encerra a sessão
    if (resposta.status === 401 && !erro.config.url.startsWith('/auth/')) {
      aoNaoAutorizado()
    }
    // Nos downloads (responseType: 'blob'), o JSON de erro chega como Blob
    let dados = resposta.data
    if (dados instanceof Blob) {
      try {
        dados = JSON.parse(await dados.text())
      } catch {
        dados = null
      }
    }
    const { erro: mensagem, campos } = dados ?? {}
    const detalhes = campos ? ` ${Object.values(campos).join(' ')}` : ''
    return Promise.reject(new Error((mensagem ?? 'Erro inesperado.') + detalhes))
  },
)
