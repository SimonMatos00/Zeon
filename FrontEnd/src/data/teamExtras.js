// Textos curtos das laterais em "Quem está por trás da Zeon", por integrante.
// A chave é o NOME do integrante como está cadastrado no painel. Pode ser o nome completo
// ("simon matos") ou só o primeiro nome ("simon"); maiúsculas e acentos não importam.
// `left` aparece à esquerda e `right` à direita. Para quebrar linha, use \n.
// Deixe vazio ('') para não mostrar aquele lado.
//
// Quando o back end passar a enviar `leftText` e `rightText` em GET /api/team,
// os textos do painel têm prioridade sobre os daqui.
const teamExtras = {
  'simon matos': {
    left: 'Designer Gráfico e Gestor de Marketing.\nUnindo tecnologia, criatividade e estratégia para transformar ideias em resultados.',
    right: 'Desenvolvedor Full Stack com ênfase em Java\nSócio-Fundador da Zeon',
  },
  'reginaldo franca': {
    left: 'Texto curto da esquerda.\nEdite em src/data/teamExtras.js',
    right: 'Texto curto da direita.\nEdite em src/data/teamExtras.js',
  },
  'gabriel santos': {
    left: 'Texto curto da esquerda.\nEdite em src/data/teamExtras.js',
    right: 'Texto curto da direita.\nEdite em src/data/teamExtras.js',
  },
};

// "Reginaldo França " -> "reginaldo franca"
const normalize = (s = '') =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

const byName = Object.fromEntries(Object.entries(teamExtras).map(([k, v]) => [normalize(k), v]));

/** Textos laterais de um integrante (pelo nome completo ou primeiro nome), ou {} se não houver. */
export function extrasFor(name = '') {
  const full = normalize(name);
  return byName[full] || byName[full.split(' ')[0]] || {};
}

export default teamExtras;
