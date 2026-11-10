// Quantos degradês diferentes existem para destinos sem foto (ver data-tom nos CSS do carrossel e do modal).
export const TONS_DESTINO = 6

/** Escolhe sempre o mesmo degradê para o mesmo nome de destino (usado quando não há foto de capa). */
export function tomDoDestino(nome) {
  let hash = 0
  for (let i = 0; i < nome.length; i += 1) hash = (hash * 31 + nome.charCodeAt(i)) >>> 0
  return hash % TONS_DESTINO
}