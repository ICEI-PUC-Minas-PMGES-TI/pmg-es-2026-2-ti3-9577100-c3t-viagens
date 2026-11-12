/**
 * Plugin PostCSS de acessibilidade (roda no build e no `npm run dev`).
 *
 * Ele permite ter "Aumentar fonte" e "Modo escuro" sem reescrever as ~14 mil
 * linhas de CSS existentes. Os arquivos .css continuam sendo escritos
 * normalmente; o plugin ajusta o resultado final:
 *
 * 1) FONTE: todo `font-size: Npx` vira `calc(Npx * var(--font-scale, 1))`.
 *    A variável --font-scale é definida pelo menu de acessibilidade.
 *
 * 2) TEMAS: os tokens de cor são usados tanto como fundo quanto como texto
 *    (ex.: --color-white é fundo de cartão E texto de botão). Para o modo
 *    escuro funcionar, o plugin troca o token pelo equivalente SEMÂNTICO
 *    conforme a propriedade:
 *      background: var(--color-white)  ->  background: var(--surface)
 *      color: var(--color-navy-900)    ->  color: var(--text-strong)
 *    Os valores de cada tema ficam em src/styles/tokens.css.
 *
 * Arquivos ignorados: tokens.css e acessibilidade.css (já são "fonte da
 * verdade" dos temas e usam valores literais de propósito).
 */

const ARQUIVOS_IGNORADOS = /(tokens|acessibilidade)\.css$/

const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Converte uma lista [origem, destino] em regex (hex ignora maiúsculas). */
const montar = (pares) =>
  pares.map(([de, para]) => [
    new RegExp(escapar(de) + (de.startsWith('#') ? '(?![0-9a-fA-F])' : ''), 'gi'),
    para,
  ])

// ---------- Fundos ----------
const FUNDOS = montar([
  ['var(--color-white)', 'var(--surface)'],
  ['var(--color-blue-100)', 'var(--surface-soft)'],
  ['var(--color-paper)', 'var(--surface-page)'],
  // Estados (erro / sucesso / aviso / info)
  ...['#fbe5e3', '#fdecea', '#fffafa'].map((c) => [c, 'var(--danger-bg)']),
  ...['#e1f3e7', '#e8f5ec', '#e9f6ee'].map((c) => [c, 'var(--success-bg)']),
  ...['#fff4dc', '#fdf0d5', '#fdf1d8', '#fff4e0'].map((c) => [c, 'var(--warning-bg)']),
  ['#e3ecfb', 'var(--info-bg)'],
  // Cinzas azulados claros usados como fundo
  ...['#f6f9fb', '#f4f6f9', '#f3f7fa', '#fafcfd', '#e9eef3', '#e6ecf1', '#e4eaf0'].map((c) => [c, 'var(--surface-soft)']),
  ...['#f6f3ec', '#f5f6f4'].map((c) => [c, 'var(--surface-page)']),
])

// ---------- Textos ----------
const TEXTOS = montar([
  ['var(--color-navy-900)', 'var(--text-strong)'],
  ['var(--color-blue-700)', 'var(--text-link)'],
  ['var(--color-blue-600)', 'var(--text-accent)'],
  ['var(--chart-negative)', 'var(--danger-text)'],
  ['var(--chart-positive)', 'var(--success-text)'],
  ['#0b2545', 'var(--text-strong)'],
  ['#14547e', 'var(--text-link)'],
  ['#1c6a9c', 'var(--text-accent)'],
  ...['#b3261e', '#8f1e18', '#8a1c16'].map((c) => [c, 'var(--danger-text)']),
  ...['#1c7a3e', '#15803d', '#14532d'].map((c) => [c, 'var(--success-text)']),
  ...['#8a5a00', '#7a4b00', '#b27300'].map((c) => [c, 'var(--warning-text)']),
  ['#1c4a9c', 'var(--info-text)'],
])

// Formas SVG (gráficos): só o azul-marinho precisa inverter no escuro.
const FORMAS = montar([['var(--color-navy-900)', 'var(--text-strong)']])

// Banners/avatares em gradiente usam os azuis da marca COM texto branco por
// cima. Eles mantêm as cores originais em qualquer tema (no escuro os tokens
// ficam mais claros e o banner perderia o aspecto de azul profundo).
const GRADIENTES = montar([
  ['var(--color-navy-900)', '#0b2545'],
  ['var(--color-blue-700)', '#14547e'],
  ['var(--color-blue-600)', '#1c6a9c'],
])

const BORDAS = montar([['#f3c5c1', 'var(--danger-border)']])

// Variáveis locais que precisam virar tokens de tema.
const VARIAVEIS = {
  '--admin-bg': () => 'var(--surface-admin)',
  '--chart-positive': () => 'var(--chart-pos)',
  '--chart-negative': () => 'var(--chart-neg)',
  '--tone': (v) => aplicar(v, TEXTOS),
  '--tone-bg': (v) => aplicar(v, FUNDOS),
}

function aplicar(valor, pares) {
  let resultado = valor
  for (const [regex, destino] of pares) {
    regex.lastIndex = 0
    resultado = resultado.replace(regex, destino)
  }
  return resultado
}

function escalarFonte(valor) {
  if (valor.includes('--font-scale')) return valor
  return valor.replace(/(\d*\.?\d+)px/g, 'calc($1px * var(--font-scale, 1))')
}

function tabelaDaPropriedade(prop) {
  if (prop === 'background' || prop === 'background-color' || prop === 'background-image') return FUNDOS
  if (prop === 'color' || prop === '-webkit-text-fill-color' || prop === 'caret-color') return TEXTOS
  if (prop === 'fill' || prop === 'stroke') return FORMAS
  if (prop === 'border' || prop.startsWith('border-') || prop === 'outline') return BORDAS
  return null
}

export default function postcssAcessibilidade() {
  return {
    postcssPlugin: 'postcss-acessibilidade',
    Declaration(decl) {
      const arquivo = decl.source?.input?.file ?? ''
      if (ARQUIVOS_IGNORADOS.test(arquivo)) return

      const prop = decl.prop.toLowerCase()
      let novo = decl.value

      if (prop === 'font-size') {
        novo = escalarFonte(decl.value)
      } else if (VARIAVEIS[prop]) {
        novo = VARIAVEIS[prop](decl.value)
      } else {
        const tabela = tabelaDaPropriedade(prop)
        if (tabela) {
          const base = tabela === FUNDOS && decl.value.includes('gradient(')
            ? aplicar(decl.value, GRADIENTES)
            : decl.value
          novo = aplicar(base, tabela)
        }
      }

      if (novo !== decl.value) decl.value = novo
    },
  }
}

postcssAcessibilidade.postcss = true