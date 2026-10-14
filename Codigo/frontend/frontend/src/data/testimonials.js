// ============================================================
// AVALIAÇÕES DO GOOGLE (manual, grátis, sem API nem backend)
//
// Para atualizar: copie novas avaliações do Google Maps e cole em
// TESTIMONIALS. Para mostrar o selo "X avaliações no Google" com link,
// preencha GOOGLE_PROFILE (rating, total e url). Se url ficar vazio,
// o selo não aparece.
// ============================================================

export const GOOGLE_PROFILE = {
  rating: null, // ex.: 4.9 (nota média que aparece no Google)
  total: null, // ex.: 120 (total de avaliações)
  url: '', // link do perfil no Google Maps ("Compartilhar" > copiar link)
}

export const TESTIMONIALS = [
  {
    name: 'Renata Williams',
    role: 'há 1 mês',
    rating: 5,
    photo: null, // opcional: '/avatars/renata.jpg' (arquivo em public/avatars)
    quote:
      'Como sempre atendimento e profissionalismo sensacionais! Ótimas recomendações, visando sempre os melhores passeios para a nossa família! Amamos!',
  },
  {
    name: 'Lia Lopes',
    role: 'há 1 mês',
    rating: 5,
    photo: null,
    quote:
      'Adorei Natal, praias lindas, pessoal educado, comida gostosa, paisagem de tirar o fôlego, lugar muito bem estruturado.',
  },
  {
    name: 'Reijane Teixeira',
    role: 'há 3 meses',
    rating: 5,
    photo: null,
    quote:
      'A C3T sempre prestativa. Trabalho impecável. Tudo sobre uma viagem ela resolve com prontidão. Obrigada pelas viagens que já me proporcionou.',
  },
  {
    name: 'Julibete Vieira',
    role: 'há 3 meses',
    rating: 5,
    photo: null,
    quote:
      'Atendimento perfeito, agilidade, preço ótimos. Eu só viajo com a C3T Viagens.',
  },
  {
    name: 'Karol Thomaz',
    role: 'há 3 meses',
    rating: 5,
    photo: null,
    quote:
      'Ótima… Sempre muito prestativa e cuidadosa com cada detalhe.',
  },
  {
    name: 'Beatriz Madureira',
    role: 'há 3 meses',
    rating: 5,
    photo: null,
    quote: 'Maravilhoso! Tudo que é preciso na viagem a C3T resolve.',
  },
  {
    name: 'Fabrício Berger',
    role: 'há 3 meses',
    rating: 5,
    photo: null,
    quote: 'Atendimento excelente, profissional com muito conhecimento.',
  },
  {
    name: 'Lúcio Moura',
    role: 'há 5 anos',
    rating: 5,
    photo: null,
    quote:
      'Já fizemos pelo menos três pacotes com a Fernanda da C3T, ela é muito educada e prestativa, conhece bem vários destinos e sempre nos apresentou excelentes opções de passeios.',
  },
]