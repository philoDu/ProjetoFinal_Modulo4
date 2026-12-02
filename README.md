# TaskFlow — Gerenciador de Tarefas

Aplicação web de gerenciamento de tarefas inspirada no Jira, desenvolvida como projeto final do **Módulo 4 — Introdução ao Vue.js e Desenvolvimento de Componentes** do curso técnico do Senac.

O projeto é uma refatoração completa, em Vue.js, da interface entregue no Módulo 3 (HTML5 e CSS3), com navegação entre páginas, estado compartilhado e fluxo de autenticação. Desde o Módulo 5, os dados vêm da **[TaskFlow API](https://github.com/philoDu/ProjetoFinal_Modulo5)** (Node.js, Express e MongoDB), com login por token JWT.

- 🌐 **Aplicação publicada:** [taskflow-unf0.onrender.com](https://taskflow-unf0.onrender.com) (entre com `ana@email.com` e a senha `123456`, ou crie a sua conta). No plano gratuito do Render, a API "dorme" depois de 15 minutos sem uso, e o primeiro acesso depois disso pode levar cerca de um minuto.

---

## Funcionalidades

- **Autenticação:** cadastro de conta, login e logout pela API (token JWT), com proteção das páginas internas e retorno automático ao login quando a sessão expira.
- **Quadro Kanban:** tarefas organizadas em quatro colunas (A fazer, Em andamento, Em revisão, Concluída), com busca por título ou código (`TF-n`) e filtro "Só minhas tarefas".
- **Detalhes da tarefa:** código, tipo (tarefa, bug ou chamado), descrição, solução dos chamados, responsáveis, prioridade, pontos, datas, criador, tarefas vinculadas e troca rápida de status.
- **Criação e edição de tarefas:** formulário compartilhado, com validação de campos e de datas.
- **Exclusão de tarefas:** com confirmação e remoção automática dos vínculos em outras tarefas.
- **Indicação de atraso:** tarefas não concluídas com data de entrega vencida aparecem destacadas.
- **Dados compartilhados:** usuários e tarefas ficam no MongoDB, pela API; todos os usuários veem o mesmo quadro. As mensagens de erro da API (por exemplo, um chamado concluído sem solução) aparecem nos formulários.

As contas são criadas pela própria tela de cadastro.

## Telas e rotas

| Tela | Rota | Acesso |
|---|---|---|
| Login | `/login` | Público |
| Cadastro | `/cadastro` | Público |
| Quadro (Dashboard) | `/` | Requer login |
| Nova tarefa | `/tarefas/nova` | Requer login |
| Detalhes da tarefa | `/tarefas/:id` | Requer login |
| Edição da tarefa | `/tarefas/:id/editar` | Requer login |

## Tecnologias

- **[Vue.js 3](https://vuejs.org/)** com `<script setup>` (Composition API)
- **[Vite](https://vite.dev/)** — servidor de desenvolvimento com HMR e build de produção
- **[Vue Router](https://router.vuejs.org/)** — navegação entre páginas e guarda de rotas
- **[Pinia](https://pinia.vuejs.org/)** — gerenciamento de estado (sucessor oficial do Vuex)
- **[Tailwind CSS 4](https://tailwindcss.com/)** — estilização *mobile-first* com classes utilitárias
- **[Axios](https://axios-http.com/)** — chamadas à API, com o token no cabeçalho `Authorization`
- **ESLint** e **Prettier** — padronização e qualidade do código

## Como executar localmente

Pré-requisitos: [Node.js](https://nodejs.org/) na versão LTS e a **[TaskFlow API](https://github.com/philoDu/ProjetoFinal_Modulo5) rodando** (por padrão, em `http://localhost:3000`; veja o README da API).

```sh
# Clonar o repositório
git clone https://github.com/philoDu/ProjetoFinal_Modulo4.git
cd ProjetoFinal_Modulo4

# Instalar as dependências
npm install

# Rodar em modo de desenvolvimento
npm run dev
```

A aplicação ficará disponível no endereço exibido no terminal (por padrão, `http://localhost:5173`).

O endereço da API vem da variável `VITE_API_URL`: no `npm run dev`, do arquivo `.env.development`; na publicação, da variável de ambiente cadastrada no Render, que o Vite embute no código durante o build. A API precisa autorizar o endereço do front na variável `CORS_ORIGENS` dela.

### Publicação (Render)

O front é um *Static Site* no [Render](https://render.com/), publicado a cada push na `main`:

- **Build Command:** `npm ci && npm run build`; **Publish Directory:** `dist`.
- **Variável de ambiente:** `VITE_API_URL=https://taskflow-api-rahn.onrender.com`.
- **Rewrite:** `/*` → `/index.html`. As rotas (`/tarefas/123`, `/login`...) são tratadas pelo Vue Router no navegador; sem essa regra, abrir ou recarregar uma delas daria 404 no servidor.

Para gerar a versão de produção:

```sh
npm run build
```

## Estrutura do projeto

```
src/
├── assets/
│   └── main.css             # Tailwind, foco visível e classes reutilizáveis (@apply)
├── components/
│   ├── AppHeader.vue        # Cabeçalho com navegação e logout
│   ├── AuthLayout.vue       # Layout das telas de login e cadastro (com slot)
│   ├── AvatarUsuario.vue    # Avatar com as iniciais do usuário
│   ├── BadgePrioridade.vue  # Etiqueta colorida de prioridade
│   ├── TarefaCard.vue       # Card de tarefa do quadro Kanban
│   └── TarefaForm.vue       # Formulário compartilhado entre criar e editar
├── router/
│   └── index.js             # Rotas e guarda de autenticação
├── services/
│   └── api.js               # Cliente Axios: URL da API, token e mensagens de erro
├── stores/
│   ├── auth.js              # Sessão (token e usuário), login, cadastro, logout e lista de usuários
│   └── tarefas.js           # Tarefas pela API: carregar, criar, atualizar e excluir
├── utils/
│   ├── datas.js             # Formatação de datas e verificação de atraso
│   ├── opcoes.js            # Rótulos e cores de tipo, status e prioridade
│   └── storage.js           # Leitura segura do localStorage (sessão)
├── views/                   # Uma view por página
├── App.vue                  # Moldura da aplicação (cabeçalho + RouterView)
└── main.js                  # Ponto de entrada: cria o app e registra Router e Pinia
```

## Decisões de arquitetura

- **Estado centralizado:** os dados de usuários e tarefas ficam em dois stores. As views nunca alteram os dados diretamente: toda mudança passa pelas actions do store.
- **API centralizada:** só os stores chamam a API, pelo cliente de `services/api.js`. Ele põe o token em toda requisição, transforma as respostas de erro em mensagens em português e, num `401`, encerra a sessão.
- **Sessão no navegador:** só o token e os dados do usuário logado ficam no `localStorage`, para a sessão sobreviver ao recarregamento; um token vencido é descartado ao abrir o app.
- **Guarda de rota:** um `router.beforeEach` redireciona visitantes não autenticados para o login, guardando a página de destino para retornar a ela depois de entrar.
- **Componentes reutilizáveis:** o mesmo formulário atende às telas de criação e edição. Cada view passa ao formulário a função que envia os dados à API (`aoSalvar`); se a API recusar, o formulário mostra a mensagem.
- **Formulário com cópia local:** a edição trabalha sobre uma cópia da tarefa. O store só é alterado quando o usuário confirma, o que permite cancelar sem efeitos colaterais.

## Responsividade e acessibilidade

- Layout *mobile-first*: no celular, as colunas do quadro rolam na horizontal com encaixe; em telas grandes, formam uma grade de quatro colunas.
- HTML semântico (`header`, `main`, `nav`, `section`, `aside`, `article`, `dl`, `fieldset`).
- Navegação completa pelo teclado, com foco visível e link "Pular para o conteúdo".
- Rótulos associados a todos os campos, mensagens de erro anunciadas por leitores de tela (`role="alert"`) e textos alternativos para elementos visuais.

## Limitações conhecidas

- Não há troca de senha nem recuperação de senha por e-mail.

## Autor

**Felipe Duarte** — [github.com/philoDu](https://github.com/philoDu)

Projeto desenvolvido no Módulo 4 do Curso Programador Web EaD - 2º/2026 - Noturno, da Escola Técnica do Guará-DF.
