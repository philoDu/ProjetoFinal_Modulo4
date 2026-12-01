import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './assets/main.css'

import App from './App.vue'
import router from './router'
import { definirAoNaoAutorizado } from './services/api'
import { useAuthStore } from './stores/auth'
import { useTarefasStore } from './stores/tarefas'

// Dados da versão antiga (só localStorage), que agora vêm da API
localStorage.removeItem('usuarios')
localStorage.removeItem('tarefas')

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Token vencido ou inválido (401): encerra a sessão e volta ao login
definirAoNaoAutorizado(() => {
  useAuthStore().logout()
  useTarefasStore().limpar()
  const atual = router.currentRoute.value
  if (!atual.meta.publica) {
    router.push({ name: 'login', query: { redirect: atual.fullPath } })
  }
})

app.mount('#app')
