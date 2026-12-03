// Leitura pública do site (sem login), conforme o "Contrato da API do ADM":
//   GET /api/content            textos da entrada, vídeo do hero e textos do Sobre nós
//   GET /api/team               integrantes publicados
//   GET /api/portfolio/{cat}    itens publicados de design | web | video
//
// Se a API não responder (back end desligado, erro de rede etc.), o site continua
// funcionando com o conteúdo fixo de src/data e dos textos padrão abaixo.

import { useEffect, useState } from 'react';
import heroVideo from '../assets/zeon_hero_web.webm';
import designProjects from '../data/designProjects.js';
import webProjects from '../data/webProjects.js';
import videoProjects from '../data/videoProjects.js';

const USE_MOCK = import.meta.env.VITE_ADMIN_MOCK === 'true';

// ----- Conteúdo padrão (o mesmo que o site mostrava antes da API) -----
export const DEFAULT_CONTENT = {
  entry: {
    tagline: 'Onde ideias ganham vida',
    sideLines: ['Liberdade para criar,', 'Elegância pra entregar'],
  },
  hero: { videoUrl: heroVideo, posterUrl: null },
  about: {
    intro:
      'A Zeon nasceu da vontade de reunir em um só lugar tudo o que uma ideia precisa para sair do papel. É um time de desenvolvedores, designers e profissionais de marketing e vídeo que trabalham juntos para dar liberdade a quem cria e elegância na entrega. Acreditam que nenhuma ideia é grande ou estranha demais para ganhar forma, e cuidam de cada projeto com atenção aos detalhes, do primeiro rascunho à entrega final.',
    whatWeDo:
      'A agência atua em quatro frentes, que podem caminhar juntas ou separadas conforme a necessidade. São elas o desenvolvimento de sites, landing pages e sistemas de automação, o design de identidade visual e peças gráficas, o marketing digital para construção e acompanhamento de perfis, e a produção de vídeos curtos e institucionais.',
    team: 'É um time pequeno e próximo, formado por pessoas que se conheceram criando projetos juntas e decidiram transformar essa parceria em agência. Cada uma traz sua especialidade, do código ao design, do vídeo ao marketing. Gostam de conversar de perto com cada cliente, entender a ideia por trás do pedido e acompanhar o projeto do começo ao fim como se fosse seu.',
    manifesto:
      'A Zeon acredita na liberdade. Acreditamos que toda ideia carrega um potencial, mesmo antes de ganhar forma, e que o nosso papel é justamente esse: pegar o que existe só na sua mente e transformar em algo real, que você possa ver, usar e mostrar.',
  },
};

// Os componentes do site usam nomes curtos (image, cover, images, url, video).
// Aqui os campos da API (…Url) viram esses nomes.
const fromApi = {
  design: (p) => ({ ...p, image: p.imageUrl || null, video: p.videoUrl || null, tags: p.tags || [] }),
  web: (p) => ({
    ...p,
    cover: p.coverUrl,
    images: p.imageUrls || [],
    video: p.videoUrl || null,
    url: p.siteUrl || null,
    tags: p.tags || [],
  }),
  video: (p) => ({ ...p, cover: p.coverUrl, video: p.videoUrl || null, tags: p.tags || [] }),
};

// Exemplos fantasmas: quando uma categoria do portfólio não tem nenhum item publicado, mostra os
// exemplos de src/data (capas de teste) em vez de "Em breve", só para ver as animações.
// Ligado apenas no `npm run dev`; no site publicado (build) fica desligado.
// Para desligar também no dev, troque por: const GHOST_EXAMPLES = false;
const GHOST_EXAMPLES = import.meta.env.DEV;

const FALLBACK_PORTFOLIO ={ design: designProjects, web: webProjects, video: videoProjects };

async function get(path) {
  if (USE_MOCK) return publicFromMock(path);
  const response = await fetch(`/api${path}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`GET ${path}: ${response.status}`);
  return response.json();
}

// Com VITE_ADMIN_MOCK=true o site lê o mesmo servidor simulado do ADM (só o que está publicado)
async function publicFromMock(path) {
  // carregado só no modo simulado: o site normal não baixa o servidor simulado
  const { mockRequest } = await import('../admin/mockServer.js');
  if (path === '/content') return mockRequest('GET', '/content');
  const collection = path === '/team' ? 'team' : path.replace(/^\//, '');
  const items = await mockRequest('GET', `/admin/${collection}`);
  return items
    .filter((item) => item.published)
    .map(({ published, createdAt, updatedAt, ...rest }) => rest); // eslint-disable-line no-unused-vars
}

// Cada endereço é pedido uma vez só por visita, mesmo que vários componentes usem o mesmo dado
const cache = new Map();
function load(path) {
  if (!cache.has(path)) cache.set(path, get(path));
  return cache.get(path);
}

function useApi(path, transform, fallback) {
  const [state, setState] = useState({ data: fallback, loaded: false });
  useEffect(() => {
    let alive = true;
    load(path)
      .then((data) => alive && setState({ data: transform(data), loaded: true }))
      .catch((err) => {
        if (import.meta.env.DEV) console.warn(`[Zeon] usando conteúdo padrão para ${path}:`, err.message);
        if (alive) setState({ data: fallback, loaded: true });
      });
    return () => {
      alive = false;
    };
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

// Campo vazio na API (banco recém-criado, nada salvo pelo ADM ainda) não apaga o conteúdo padrão
const filled = (v) => (Array.isArray(v) ? v.some((x) => String(x || '').trim()) : v != null && String(v).trim() !== '');
const pick = (defaults, data) =>
  Object.fromEntries(Object.entries(defaults).map(([k, d]) => [k, filled(data?.[k]) ? data[k] : d]));

const mergeContent = (data) => ({
  entry: pick(DEFAULT_CONTENT.entry, data?.entry),
  hero: pick(DEFAULT_CONTENT.hero, data?.hero),
  about: pick(DEFAULT_CONTENT.about, data?.about),
});

/** Textos da entrada, vídeo do hero e textos do Sobre nós. Sempre tem conteúdo (padrão até a API responder). */
export function useSiteContent() {
  return useApi('/content', mergeContent, DEFAULT_CONTENT).data;
}

/** Integrantes publicados, em ordem. Lista vazia enquanto carrega ou se a API falhar. */
export function useTeam() {
  return useApi('/team', (list) => (Array.isArray(list) ? list : []), []).data;
}

/**
 * Itens publicados de uma categoria do portfólio ('design' | 'web' | 'video').
 * Devolve { projects, loaded }: enquanto `loaded` é false, `projects` é o conteúdo padrão.
 */
export function usePortfolio(category) {
  const { data, loaded } = useApi(
    `/portfolio/${category}`,
    (list) =>
      !Array.isArray(list) || (GHOST_EXAMPLES && list.length === 0)
        ? FALLBACK_PORTFOLIO[category]
        : list.map(fromApi[category]),
    FALLBACK_PORTFOLIO[category],
  );
  return { projects: data, loaded };
}

/** Separa um texto simples em parágrafos (linha em branco = novo parágrafo). */
export function paragraphs(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
