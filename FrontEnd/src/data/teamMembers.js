// Integrantes mostrados em "Quem está por trás da Zeon" enquanto o ADM não publica a equipe.
// Para colocar as fotos: salve as imagens em src/assets/equipe/ e importe aqui, por exemplo:
//   import fotoAna from '../assets/equipe/ana.webp';
//   { ..., photo: fotoAna, background: fotoAnaFundo }
// `photo` vai no círculo (quadrada, ~600×600) e `background` no fundo da seção (paisagem, ~1920×1080,
// WebP com qualidade ~75). Sem `background`, a própria foto vira o fundo. Sem `photo`, aparecem as iniciais.
const teamMembers = [
  {
    id: 'integrante-1',
    name: 'Nome Sobrenome',
    role: 'Desenvolvimento',
    description: 'Cuida do código: sites, landing pages e automações que fazem a ideia funcionar.',
    photo: null,
    background: null,
    tint: '#3a2f1c',
  },
  {
    id: 'integrante-2',
    name: 'Nome Sobrenome',
    role: 'Design',
    description: 'Dá forma à ideia: identidade visual, peças gráficas e cada detalhe que se vê.',
    photo: null,
    background: null,
    tint: '#1f2a2e',
  },
  {
    id: 'integrante-3',
    name: 'Nome Sobrenome',
    role: 'Vídeo & Marketing',
    description: 'Conta a história: vídeos, perfis e a presença da marca onde o público está.',
    photo: null,
    background: null,
    tint: '#2e1f24',
  },
];

export default teamMembers;
