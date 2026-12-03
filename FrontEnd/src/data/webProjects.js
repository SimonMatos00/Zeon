// ===== Sites do portfólio =====
// Troque pelos seus: coloque as imagens em src/assets/web/, importe aqui
// (ex.: import lojaCapa from '../assets/web/loja-capa.webp') e use no lugar dos links do picsum.
// cover: imagem do site na fita e na grade (de preferência deitada, 16:10)
// images: capturas de tela mostradas ao clicar | url: endereço do botão "Visitar site"
const WEB_PROJECTS = [
  {
    title: 'Neurociência',
    type: 'Landing Page',
    year: 2025,
    description:
      'Página educativa sobre o cérebro, com navegação por regiões, ilustrações e uma linha do tempo de pesquisadores.',
    tags: ['React', 'Animações', 'Responsivo'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-1/1280/800',
    images: [
      'https://picsum.photos/seed/zeon-web-1a/1600/1000',
      'https://picsum.photos/seed/zeon-web-1b/1600/1000',
      'https://picsum.photos/seed/zeon-web-1c/1600/1000',
    ],
  },
  {
    title: 'Educação Financeira',
    type: 'Aplicação Web',
    year: 2025,
    description:
      'Painel para controlar o capital inicial e os gastos de cada período, com gráfico de distribuição e histórico.',
    tags: ['Dashboard', 'Gráficos', 'JavaScript'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-2/1280/800',
    images: ['https://picsum.photos/seed/zeon-web-2a/1600/1000', 'https://picsum.photos/seed/zeon-web-2b/1600/1000'],
  },
  {
    title: 'Café Monte',
    type: 'Site Institucional',
    year: 2024,
    description: 'Site da marca de cafés especiais, com catálogo por região produtora e página de assinatura.',
    tags: ['Institucional', 'Catálogo', 'SEO'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-3/1280/800',
    images: [
      'https://picsum.photos/seed/zeon-web-3a/1600/1000',
      'https://picsum.photos/seed/zeon-web-3b/1600/1000',
      'https://picsum.photos/seed/zeon-web-3c/1600/1000',
    ],
  },
  {
    title: 'Studio Norte',
    type: 'Portfólio',
    year: 2024,
    description: 'Portfólio de um estúdio de arquitetura, com galeria de projetos em tela cheia e transições suaves.',
    tags: ['Portfólio', 'Galeria', 'Performance'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-4/1280/800',
    images: ['https://picsum.photos/seed/zeon-web-4a/1600/1000', 'https://picsum.photos/seed/zeon-web-4b/1600/1000'],
  },
  {
    title: 'Vértice Imóveis',
    type: 'Site Institucional',
    year: 2025,
    description: 'Vitrine de imóveis com busca por bairro, fichas detalhadas e contato direto com o corretor.',
    tags: ['Busca', 'Filtros', 'WhatsApp'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-5/1280/800',
    images: ['https://picsum.photos/seed/zeon-web-5a/1600/1000', 'https://picsum.photos/seed/zeon-web-5b/1600/1000'],
  },
  {
    title: 'Bloom Store',
    type: 'E-commerce',
    year: 2024,
    description: 'Loja virtual de moda com vitrine por coleção, carrinho rápido e checkout simplificado.',
    tags: ['E-commerce', 'Checkout', 'Responsivo'],
    url: 'https://example.com',
    cover: 'https://picsum.photos/seed/zeon-web-6/1280/800',
    images: [
      'https://picsum.photos/seed/zeon-web-6a/1600/1000',
      'https://picsum.photos/seed/zeon-web-6b/1600/1000',
      'https://picsum.photos/seed/zeon-web-6c/1600/1000',
    ],
  },
];

export default WEB_PROJECTS;
