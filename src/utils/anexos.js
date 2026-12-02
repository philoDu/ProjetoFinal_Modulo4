// Mesmos limites da API (RN19, em src/constants/anexo.js do backend)
export const ANEXO_TAMANHO_MAX = 5 * 1024 * 1024 // 5 MB
export const ANEXOS_POR_TAREFA = 10
export const ANEXOS_POR_ENVIO = 5 // a API aceita até 5 arquivos por requisição
export const ANEXO_TIPOS = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
]
// Filtro da janela de escolha de arquivos
export const ANEXO_ACEITOS = '.png,.jpg,.jpeg,.gif,.webp,.pdf,.txt'

// 1536 -> "1,5 KB"
export function formatarTamanho(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`
  return `${(kb / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

export function iconeAnexo(tipo) {
  if (tipo.startsWith('image/')) return '🖼️'
  if (tipo === 'application/pdf') return '📕'
  return '📄'
}
