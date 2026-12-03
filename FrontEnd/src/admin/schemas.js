// Telas do painel e os campos de cada uma, na mesma ordem do site.
// As regras (obrigatório, limites de caracteres etc.) seguem o "Contrato da API do ADM":
// se o contrato mudar, mude aqui também.
//
// Tipos de campo: text | textarea | number | url | duration | tags | colors | lines |
//                 image | images | video | toggle

const NEXT_YEAR = new Date().getFullYear() + 1;

// Campos que todo item do portfólio tem
const commonPortfolioFields = [
  { name: 'title', label: 'Título', type: 'text', required: true, max: 60, placeholder: 'Ex.: Café Monte' },
  { name: 'type', label: 'Tipo', type: 'text', required: true, max: 30 },
  { name: 'year', label: 'Ano', type: 'number', required: true, min: 2000, max: NEXT_YEAR },
  { name: 'description', label: 'Descrição', type: 'textarea', required: true, max: 300, rows: 4 },
  {
    name: 'tags',
    label: 'Tags',
    type: 'tags',
    maxItems: 6,
    maxEach: 24,
    hint: 'Até 6. Digite e aperte Enter para adicionar.',
  },
];

const publishedField = {
  name: 'published',
  label: 'Publicado',
  type: 'toggle',
  hint: 'Desligado, o item fica salvo como rascunho e não aparece no site.',
};

export const SECTIONS = [
  // ===== Conteúdo do site =====
  {
    id: 'inicio',
    group: 'Site',
    label: 'Início',
    kind: 'content',
    section: 'entry',
    title: 'Início: cena de entrada',
    description: 'Os textos da tela com a foto do setup e “Role para entrar”. A palavra “Zeon” e o vídeo de fundo são fixos.',
    fields: [
      {
        name: 'tagline',
        label: 'Frase embaixo da marca',
        type: 'text',
        required: true,
        max: 60,
        hint: 'Aparece à esquerda, logo abaixo de “Zeon”.',
      },
      {
        name: 'sideLines',
        label: 'Frases da direita',
        type: 'lines',
        required: true,
        count: 2,
        max: 40,
        hint: 'Duas linhas, uma embaixo da outra.',
      },
    ],
  },
  {
    id: 'hero',
    group: 'Site',
    label: 'Hero',
    kind: 'content',
    section: 'hero',
    title: 'Hero: vídeo',
    description: 'O vídeo em tela cheia que toca em loop, sem som, logo depois da entrada.',
    fields: [
      {
        name: 'videoUrl',
        label: 'Vídeo',
        type: 'video',
        required: true,
        aspect: '16 / 9',
        hint: 'MP4 ou WebM, deitado (16:9), até 50 MB. Quanto mais leve, mais rápido o site abre.',
      },
      {
        name: 'posterUrl',
        label: 'Imagem enquanto carrega',
        type: 'image',
        aspect: '16 / 9',
        hint: 'Opcional. Aparece até o vídeo começar a tocar.',
      },
    ],
  },
  {
    id: 'sobre',
    group: 'Site',
    label: 'Sobre nós',
    kind: 'content',
    section: 'about',
    title: 'Sobre nós: textos',
    description: 'Os três blocos da seção e a frase digitada no fim. Os títulos dos blocos são fixos.',
    fields: [
      { name: 'intro', label: 'Texto abaixo de “Sobre nós”', type: 'textarea', required: true, max: 900, rows: 6 },
      { name: 'whatWeDo', label: '“O que fazemos”', type: 'textarea', required: true, max: 900, rows: 5 },
      { name: 'team', label: '“Quem está por trás da Zeon”', type: 'textarea', required: true, max: 900, rows: 5 },
      {
        name: 'manifesto',
        label: 'Frase digitada no fim',
        type: 'textarea',
        required: true,
        max: 400,
        rows: 4,
        hint: 'É digitada letra por letra: textos longos demoram a aparecer inteiros.',
      },
    ],
    note: 'Para separar parágrafos, deixe uma linha em branco entre eles.',
  },
  {
    id: 'equipe',
    group: 'Site',
    label: 'Equipe',
    kind: 'list',
    collection: 'team',
    title: 'Integrantes',
    description: 'As fotos da equipe ao lado de “Quem está por trás da Zeon”.',
    itemName: 'integrante',
    addLabel: 'Adicionar integrante',
    emptyText: 'Nenhum integrante cadastrado ainda.',
    titleOf: (m) => m.name,
    subtitleOf: (m) => m.role,
    thumbOf: (m) => ({ src: m.photoUrl, aspect: '4 / 5' }),
    blank: { name: '', role: '', photoUrl: null, published: false },
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, max: 60 },
      { name: 'role', label: 'Função', type: 'text', required: true, max: 40, placeholder: 'Ex.: Designer' },
      {
        name: 'photoUrl',
        label: 'Foto',
        type: 'image',
        required: true,
        aspect: '4 / 5',
        hint: 'Retrato (em pé), proporção 4:5. JPG, PNG ou WebP até 5 MB.',
      },
      publishedField,
    ],
  },

  // ===== Portfólio =====
  {
    id: 'design',
    group: 'Portfólio',
    label: 'Design Gráfico',
    kind: 'list',
    collection: 'portfolio/design',
    title: 'Design Gráfico',
    description: 'Os trabalhos do disco de Design.',
    itemName: 'trabalho',
    addLabel: 'Adicionar trabalho',
    emptyText: 'Nenhum trabalho de design ainda.',
    titleOf: (p) => p.title,
    subtitleOf: (p) => `${p.type} · ${p.year}`,
    thumbOf: (p) => ({ src: p.imageUrl, aspect: '1 / 1', palette: p.palette, initial: p.title?.[0] }),
    blank: {
      title: '',
      type: '',
      year: new Date().getFullYear(),
      description: '',
      tags: [],
      palette: ['#c0a060', '#1c1b19'],
      imageUrl: null,
      videoUrl: null,
      published: false,
    },
    fields: [
      ...commonPortfolioFields,
      {
        name: 'imageUrl',
        label: 'Imagem do trabalho',
        type: 'image',
        aspect: '1 / 1',
        hint: 'Quadrada. Sem imagem, o site mostra uma arte com a inicial do título e as duas cores abaixo.',
      },
      { name: 'palette', label: 'Cores', type: 'colors', required: true, count: 2 },
      {
        name: 'videoUrl',
        label: 'Vídeo',
        type: 'video',
        aspect: '16 / 9',
        hint: 'Opcional. Para mostrar o trabalho em movimento (ex.: logo animado). MP4 ou WebM até 50 MB.',
      },
      publishedField,
    ],
  },
  {
    id: 'web',
    group: 'Portfólio',
    label: 'Desenvolvimento',
    kind: 'list',
    collection: 'portfolio/web',
    title: 'Desenvolvimento',
    description: 'Os sites da fita e da grade de Desenvolvimento.',
    itemName: 'site',
    addLabel: 'Adicionar site',
    emptyText: 'Nenhum site ainda.',
    titleOf: (p) => p.title,
    subtitleOf: (p) => `${p.type} · ${p.year}`,
    thumbOf: (p) => ({ src: p.coverUrl, aspect: '16 / 10' }),
    blank: {
      title: '',
      type: '',
      year: new Date().getFullYear(),
      description: '',
      tags: [],
      coverUrl: null,
      imageUrls: [],
      videoUrl: null,
      siteUrl: '',
      published: false,
    },
    fields: [
      ...commonPortfolioFields,
      {
        name: 'coverUrl',
        label: 'Capa',
        type: 'image',
        required: true,
        aspect: '16 / 10',
        hint: 'Imagem do site na vitrine. Deitada, 16:10 (ex.: 1280×800).',
      },
      {
        name: 'imageUrls',
        label: 'Capturas de tela',
        type: 'images',
        maxItems: 10,
        aspect: '16 / 10',
        hint: 'Até 10, mostradas ao clicar no projeto. Sem nenhuma, o site mostra só a capa.',
      },
      {
        name: 'videoUrl',
        label: 'Vídeo',
        type: 'video',
        aspect: '16 / 9',
        hint: 'Opcional. Uma gravação navegando pelo site, por exemplo. MP4 ou WebM até 50 MB.',
      },
      {
        name: 'siteUrl',
        label: 'Endereço do site',
        type: 'url',
        placeholder: 'https://',
        hint: 'Opcional. Sem ele, o botão “Visitar site” não aparece.',
      },
      publishedField,
    ],
  },
  {
    id: 'video',
    group: 'Portfólio',
    label: 'Videomaker',
    kind: 'list',
    collection: 'portfolio/video',
    title: 'Videomaker',
    description: 'Os vídeos do anel de Videomaker.',
    itemName: 'vídeo',
    addLabel: 'Adicionar vídeo',
    emptyText: 'Nenhum vídeo ainda.',
    titleOf: (p) => p.title,
    subtitleOf: (p) => `${p.type} · ${p.duration} · ${p.year}`,
    thumbOf: (p) => ({ src: p.coverUrl, aspect: '16 / 9' }),
    blank: {
      title: '',
      type: '',
      year: new Date().getFullYear(),
      duration: '',
      description: '',
      tags: [],
      coverUrl: null,
      videoUrl: null,
      published: false,
    },
    fields: [
      ...commonPortfolioFields.slice(0, 3),
      { name: 'duration', label: 'Duração', type: 'duration', required: true, placeholder: '1:42' },
      ...commonPortfolioFields.slice(3),
      {
        name: 'coverUrl',
        label: 'Capa',
        type: 'image',
        required: true,
        aspect: '16 / 9',
        hint: 'Deitada, 16:9 (ex.: 1280×720).',
      },
      {
        name: 'videoUrl',
        label: 'Vídeo',
        type: 'video',
        aspect: '16 / 9',
        hint: 'Opcional. MP4 ou WebM até 50 MB. Sem vídeo, o site mostra a capa com “Vídeo em breve”.',
      },
      publishedField,
    ],
  },

  // ===== Contas =====
  {
    id: 'usuarios',
    group: 'Contas',
    label: 'Usuários e admins',
    kind: 'users',
    title: 'Usuários e admins',
    description:
      'Quem tem conta no site. Adicione membros, bana ou exclua contas. Só o dono do site, ou quem ele liberar, pode promover, rebaixar ou banir admins.',
  },
];

// Marketing aparece no menu só como "Em breve"
export const SOON = [{ label: 'Marketing', group: 'Portfólio' }];

export function findSection(id) {
  return SECTIONS.find((s) => s.id === id) || SECTIONS[0];
}
