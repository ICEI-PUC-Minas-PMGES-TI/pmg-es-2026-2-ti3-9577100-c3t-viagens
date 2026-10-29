export const MAX_TENTATIVAS = 3

export const STATUS_LEMBRETE = [
  { value: 'ENVIADO', label: 'Enviado' },
  { value: 'FALHA', label: 'Falha no envio' },
  { value: 'SEM_EMAIL', label: 'Sem e-mail' },
]

export const ROTULO_LEMBRETE = Object.fromEntries(STATUS_LEMBRETE.map((item) => [item.value, item.label]))

const TOM_LEMBRETE = {
  ENVIADO: 'confirmada',
  FALHA: 'atrasada',
  SEM_EMAIL: 'pendente',
}

export function tomDoLembrete(status) {
  return TOM_LEMBRETE[status] ?? 'neutral'
}

export function orientacaoDoLembrete(lembrete) {
  if (lembrete.status === 'ENVIADO') return 'Nenhuma ação necessária.'
  if (lembrete.status === 'SEM_EMAIL') return 'Cliente sem e-mail válido: entre em contato por outro canal.'
  if (lembrete.tentativas >= MAX_TENTATIVAS) return 'Tentativas esgotadas: entre em contato com o cliente.'
  return 'Nova tentativa automática no próximo envio das 8h.'
}

export function resumirLembretes(lembretes) {
  const resumo = { ENVIADO: 0, FALHA: 0, SEM_EMAIL: 0, total: 0 }
  for (const lembrete of lembretes ?? []) {
    if (lembrete.status in resumo) resumo[lembrete.status] += 1
    resumo.total += 1
  }
  return resumo
}

export function juntarComViagens(lembretes, viagens) {
  const porId = new Map((viagens ?? []).map((viagem) => [viagem.id, viagem]))
  return (lembretes ?? []).map((lembrete) => {
    const viagem = porId.get(lembrete.viagemId)
    return {
      id: lembrete.id,
      viagemId: lembrete.viagemId,
      status: lembrete.status,
      tentativas: lembrete.tentativas ?? 0,
      ultimaTentativaEm: lembrete.ultimaTentativaEm ?? null,
      enviadoEm: lembrete.enviadoEm ?? null,
      destino: viagem?.destino ?? null,
      dataIda: viagem?.dataIda ?? null,
    }
  })
}

export function filtrarPorStatus(linhas, status) {
  if (!status) return linhas
  return linhas.filter((linha) => linha.status === status)
}

export function ordenarPorPendencia(linhas) {
  const peso = { FALHA: 0, SEM_EMAIL: 1, ENVIADO: 2 }
  return [...linhas].sort((a, b) => {
    const diferenca = (peso[a.status] ?? 3) - (peso[b.status] ?? 3)
    if (diferenca !== 0) return diferenca
    return String(b.ultimaTentativaEm ?? '').localeCompare(String(a.ultimaTentativaEm ?? ''))
  })
}
