/** Quantos dias faltam (no fuso local) até uma data "yyyy-mm-dd". Negativo se já passou. */
export function diasAte(data, agora = new Date()) {
  const [ano, mes, dia] = data.split('-').map(Number)
  const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  return Math.round((new Date(ano, mes - 1, dia) - base) / 86_400_000)
}