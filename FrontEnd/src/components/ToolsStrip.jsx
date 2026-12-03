import './ToolsStrip.css';

// Texto sobre as ferramentas de cada categoria (os nomes das ferramentas ficam em destaque)
const TOOLS_TEXT = {
  design: (
    <>
      No design, usamos o <strong>Figma</strong> para criar layouts, protótipos e identidades visuais, o{' '}
      <strong>Adobe Photoshop</strong> para tratar imagens e montar composições, e o <strong>Canva</strong> para
      produzir peças ágeis para as redes sociais.
    </>
  ),
  web: (
    <>
      No desenvolvimento, construímos cada página com <strong>HTML</strong>, <strong>CSS</strong> e{' '}
      <strong>JavaScript</strong>, e criamos interfaces rápidas com <strong>React</strong>. No back end, trabalhamos
      com <strong>Java</strong> e <strong>Spring Boot</strong>, além de <strong>PHP</strong>, <strong>Python</strong>{' '}
      e <strong>C</strong>, conforme o que cada projeto pede. Os dados ficam organizados em bancos{' '}
      <strong>MySQL</strong>, com consultas em <strong>SQL</strong>, e todo o código é versionado com{' '}
      <strong>Git</strong> e <strong>GitHub</strong>.
    </>
  ),
  video: (
    <>
      Na edição, usamos o <strong>DaVinci Resolve</strong> para cortes profissionais e correção de cor, e o{' '}
      <strong>CapCut</strong> para vídeos curtos e dinâmicos, pensados para reels e redes sociais.
    </>
  ),
};

/**
 * "Ferramentas que usamos": um parágrafo curto embaixo da vitrine de uma categoria.
 * category: chave de TOOLS_TEXT ('design' | 'web' | 'video')
 */
function ToolsStrip({ category }) {
  return (
    <div className="container tools">
      <p className="tools-label">Ferramentas que usamos</p>
      <p className="tools-text">{TOOLS_TEXT[category]}</p>
    </div>
  );
}

export default ToolsStrip;
