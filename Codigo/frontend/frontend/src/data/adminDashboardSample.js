/**
 * Dados de EXEMPLO para os widgets do dashboard do admin cujo dado real
 * ainda não existe no banco — os módulos de Financeiro, Fornecedores, Funil
 * de marketing e Atendentes (equipe interna) do diagrama de classes ainda
 * não foram implementados no backend.
 *
 * Os widgets derivados de Cliente/SolicitacaoReserva (reservas por mês,
 * novos clientes, destinos mais vendidos, funil de vendas por status,
 * cotações pendentes, próximas viagens, clientes inativos) já vêm do banco
 * via GET /api/dashboard/resumo — ver src/services/dashboard.js — e não
 * aparecem aqui.
 *
 * Quando um desses módulos existir no backend, o widget correspondente deve
 * sair deste arquivo e passar a usar o serviço real, como já foi feito com
 * os widgets acima.
 */

export const KPIS_EXEMPLO = [
  {
    id: 'faturamento',
    label: 'Faturamento do mês',
    value: 284750,
    format: 'currency',
    variation: 12.4,
    comparativo: 'vs. mês anterior (R$ 253.320)',
  },
  {
    id: 'ticketMedio',
    label: 'Ticket médio por venda',
    value: 6058.4,
    format: 'currencyCents',
    variation: -3.2,
    comparativo: 'vs. mês anterior (R$ 6.259,60)',
  },
  {
    id: 'comissoes',
    label: 'Comissões a receber',
    value: 38920,
    format: 'currency',
    variation: null,
    comparativo: 'de fornecedores e consolidadoras',
  },
  {
    id: 'fluxoCaixa',
    label: 'Contas em aberto',
    value: 21480,
    format: 'currency',
    variation: null,
    comparativo: 'R$ 33.960 a pagar · R$ 55.440 a receber',
  },
]

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** Faturamento mensal (R$) com sazonalidade de alta (dez-fev e jul) e baixa (mar-jun) temporada. */
export const FATURAMENTO_MENSAL_EXEMPLO = [
  198000, 176500, 152300, 148900, 161200, 187400, 231800, 214600, 179300, 196700, 238100, 284750,
].map((value, i) => ({ label: MESES[i], value }))

/** Fornecedores/consolidadoras mais utilizados no período (por número de reservas). */
export const FORNECEDORES_MAIS_UTILIZADOS_EXEMPLO = [
  { label: 'CVC Consolidadora', value: 42 },
  { label: 'Schultz Turismo', value: 33 },
  { label: 'Latam Viagens', value: 27 },
  { label: 'Trend Operadora', value: 18 },
  { label: 'Decolar Corporate', value: 12 },
]

/** Vendas por atendente no período (número de reservas fechadas). */
export const VENDAS_POR_ATENDENTE_EXEMPLO = [
  { label: 'Camila Duarte', value: 16 },
  { label: 'Rafael Nunes', value: 13 },
  { label: 'Beatriz Lima', value: 11 },
  { label: 'Marcos Vieira', value: 7 },
]

/** Comparativo de faturamento (R$ mil) por trimestre, ano atual vs. ano anterior. */
export const COMPARATIVO_ANO_A_ANO_EXEMPLO = {
  seriesLabels: ['2025', '2026'],
  data: [
    { label: '1º tri', values: [412, 527] },
    { label: '2º tri', values: [489, 574] },
    { label: '3º tri', values: [561, 626] },
    { label: '4º tri', values: [598, 719] },
  ],
}

/** Distribuição do faturamento por tipo de produto vendido. */
export const DISTRIBUICAO_PRODUTO_EXEMPLO = [
  { label: 'Pacotes de viagem', value: 42 },
  { label: 'Passagens aéreas', value: 26 },
  { label: 'Hospedagem avulsa', value: 16 },
  { label: 'Seguro viagem', value: 10 },
  { label: 'Aluguel de carro', value: 6 },
]

/** Formas de pagamento utilizadas pelos clientes no período. */
export const FORMAS_PAGAMENTO_EXEMPLO = [
  { label: 'Pix', value: 38 },
  { label: 'Cartão de crédito', value: 34 },
  { label: 'Boleto parcelado', value: 20 },
  { label: 'Transferência', value: 8 },
]

/** Origem dos clientes que fecharam reserva no período. */
export const ORIGEM_CLIENTES_EXEMPLO = [
  { label: 'Indicação', value: 34 },
  { label: 'Redes sociais', value: 28 },
  { label: 'Site / busca orgânica', value: 22 },
  { label: 'WhatsApp direto', value: 11 },
  { label: 'Parcerias locais', value: 5 },
]

/** Reservas com pagamento em aberto (parcela vencida ou a vencer). */
export const RESERVAS_PAGAMENTO_PENDENTE_EXEMPLO = [
  { id: 1, cliente: 'Fernando Braga', destino: 'Porto de Galinhas, PE', valor: 4890, vencimento: '25/09', situacao: 'a_vencer' },
  { id: 2, cliente: 'Camila Rezende', destino: 'Fortaleza, CE', valor: 3120, vencimento: '18/09', situacao: 'atrasada' },
  { id: 3, cliente: 'Diego Andrade', destino: 'Buenos Aires, AR', valor: 6740, vencimento: '30/09', situacao: 'a_vencer' },
  { id: 4, cliente: 'Sabrina Teixeira', destino: 'Gramado, RS', valor: 2380, vencimento: '12/09', situacao: 'atrasada' },
]
