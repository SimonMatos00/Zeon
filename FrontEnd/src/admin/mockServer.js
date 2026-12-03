// ===== Servidor simulado =====
// Enquanto o back end não existe, o painel conversa com este arquivo em vez da API.
// Ele responde do mesmo jeito que o contrato manda (endereços, campos, erros), e guarda
// tudo no localStorage deste navegador. Quando a API ficar pronta, ele deixa de ser usado
// (ver USE_MOCK em src/services/adminApi.js) e pode ser apagado.

import { ApiError } from '../services/authApi.js';
import { SECTIONS } from './schemas.js';
import { UPLOAD_RULES, checkFile, validate, clean } from './validate.js';
import designProjects from '../data/designProjects.js';
import webProjects from '../data/webProjects.js';
import videoProjects from '../data/videoProjects.js';
import heroVideo from '../assets/zeon_hero_web.webm';

const STORAGE_KEY = 'zeon_admin_simulado';
const DELAY_MS = 250; // imita o tempo de resposta de um servidor de verdade

// ----- Conteúdo inicial: o que o site mostra hoje -----
function seed() {
  const now = new Date().toISOString();
  let nextId = 1;
  const withMeta = (items) =>
    items.map((item, i) => ({ id: nextId++, ...item, published: true, order: i + 1, createdAt: now, updatedAt: now }));

  return {
    content: {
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
      updatedAt: now,
    },
    collections: {
      team: [],
      'portfolio/design': withMeta(
        designProjects.map(({ image, ...p }) => ({ ...p, imageUrl: image || null, videoUrl: null })),
      ),
      'portfolio/web': withMeta(
        webProjects.map(({ cover, images, url, ...p }) => ({
          ...p,
          coverUrl: cover,
          imageUrls: images || [],
          videoUrl: null,
          siteUrl: url || null,
        })),
      ),
      'portfolio/video': withMeta(
        videoProjects.map(({ cover, video, ...p }) => ({ ...p, coverUrl: cover, videoUrl: video || null })),
      ),
    },
    nextId,
  };
}

// ----- Guardar e ler -----
let memory = null; // cópia em memória, caso o localStorage não esteja disponível

function load() {
  if (memory) return memory;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    memory = saved ? JSON.parse(saved) : seed();
  } catch {
    memory = seed();
  }
  return memory;
}

function save(db) {
  memory = db;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // sem espaço ou sem armazenamento: os dados ficam só até recarregar
  }
}

// Volta tudo para o conteúdo atual do site
export function resetMock() {
  memory = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nada a fazer
  }
}

// ----- Regras do contrato -----
const CONTENT_FIELDS = Object.fromEntries(
  SECTIONS.filter((s) => s.kind === 'content').map((s) => [s.section, s.fields]),
);
const COLLECTION_FIELDS = Object.fromEntries(
  SECTIONS.filter((s) => s.kind === 'list').map((s) => [s.collection, s.fields]),
);

function check(fields, body) {
  const fieldErrors = validate(fields, body || {});
  if (Object.keys(fieldErrors).length) throw new ApiError('Confira os campos destacados.', 400, fieldErrors);
  return clean(fields, body);
}

const notFound = () => new ApiError('Não encontrado.', 404);
const sorted = (list) => [...list].sort((a, b) => a.order - b.order);
// O que os endereços públicos devolvem: só publicados e sem os campos de controle
const toPublic = (list) =>
  sorted(list)
    .filter((item) => item.published)
    .map(({ published, createdAt, updatedAt, ...rest }) => rest);

// ----- Endereços -----
function route(method, path, body) {
  const db = load();
  const now = new Date().toISOString();

  // Conteúdo
  if (method === 'GET' && path === '/content') return db.content;

  const contentMatch = path.match(/^\/admin\/content\/(entry|hero|about)$/);
  if (contentMatch && method === 'PUT') {
    const section = contentMatch[1];
    db.content[section] = check(CONTENT_FIELDS[section], body);
    db.content.updatedAt = now;
    save(db);
    return db.content[section];
  }

  // Envio de arquivos: no modo simulado o arquivo fica só na memória desta aba
  if (path === '/admin/uploads' && method === 'POST') {
    const file = body.get('file');
    if (!file) throw new ApiError('Nenhum arquivo enviado.', 400);
    const kind = file.type.startsWith('video/') ? 'video' : 'image';
    const problem = checkFile(file, kind);
    // 415 = formato não aceito | 413 = arquivo grande demais
    if (problem) throw new ApiError(problem, UPLOAD_RULES[kind].types.includes(file.type) ? 413 : 415);
    return { url: URL.createObjectURL(file), kind, contentType: file.type, size: file.size };
  }

  // Listas públicas
  const publicMatch = path.match(/^\/(team|portfolio\/(?:design|web|video))$/);
  if (publicMatch && method === 'GET') return toPublic(db.collections[publicMatch[1]]);

  // Listas do admin: /admin/{coleção}[/{id}|/order]
  const adminMatch = path.match(/^\/admin\/(team|portfolio\/[a-z]+)(?:\/(\d+|order))?$/);
  if (!adminMatch || !db.collections[adminMatch[1]]) throw notFound();
  const [, collection, tail] = adminMatch;
  const fields = COLLECTION_FIELDS[collection];
  const list = db.collections[collection];

  if (!tail) {
    if (method === 'GET') return sorted(list);
    if (method === 'POST') {
      const item = {
        id: db.nextId++,
        ...check(fields, body),
        order: list.reduce((max, i) => Math.max(max, i.order), 0) + 1,
        createdAt: now,
        updatedAt: now,
      };
      list.push(item);
      save(db);
      return item;
    }
  }

  if (tail === 'order' && method === 'PUT') {
    const ids = body?.ids || [];
    const same = ids.length === list.length && list.every((i) => ids.includes(i.id));
    if (!same) throw new ApiError('A lista de ids precisa ter todos os itens, sem repetir.', 400);
    ids.forEach((id, index) => {
      list.find((i) => i.id === id).order = index + 1;
    });
    save(db);
    return sorted(list);
  }

  const index = list.findIndex((i) => i.id === Number(tail));
  if (index === -1) throw notFound();

  if (method === 'PUT') {
    const { id, order, createdAt } = list[index];
    list[index] = { id, ...check(fields, body), order, createdAt, updatedAt: now };
    save(db);
    return list[index];
  }
  if (method === 'DELETE') {
    list.splice(index, 1);
    save(db);
    return null;
  }

  throw notFound();
}

// Mesma "cara" de uma chamada de rede: demora um pouco e devolve uma cópia dos dados
export function mockRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const result = route(method, path, body);
        resolve(result === null ? null : structuredClone(result));
      } catch (err) {
        reject(err);
      }
    }, DELAY_MS);
  });
}
