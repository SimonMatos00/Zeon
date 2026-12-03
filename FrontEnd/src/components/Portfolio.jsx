import DesignReel from './DesignReel.jsx';
import WebShowcase from './WebShowcase.jsx';
import VideoShowcase from './VideoShowcase.jsx';
import ToolsStrip from './ToolsStrip.jsx';
import { useReveal } from '../hooks/useReveal.js';
import { usePortfolio } from '../services/siteApi.js';
import AdminEdit from './AdminEdit.jsx';
import './Portfolio.css';

// Categorias na ordem em que aparecem ao rolar a página.
// Cada uma ganha a sua vitrine (`Component`); as que ainda não têm mostram "Em breve".
const categories = [
  // tools: mostra embaixo da vitrine o texto "Ferramentas que usamos" (o texto fica em ToolsStrip.jsx)
  { id: 'design', Component: DesignReel, title: 'Design Gráfico', tools: true },
  { id: 'web', Component: WebShowcase, title: 'Desenvolvimento', tools: true },
  // Videomaker: o título fica acima do anel; o texto da categoria, embaixo dele (dentro da vitrine)
  { id: 'video', Component: VideoShowcase, title: 'Videomaker', tools: true },
  {
    id: 'marketing',
    label: 'Marketing',
    title: 'Estratégia que gera resultado',
    text: 'Campanhas, conteúdo e gestão de redes sociais com foco em crescimento real.',
  },
];

// Bloco de uma categoria: surge (sobe e aparece) quando o usuário rola até ele
function PortfolioCategory({ category }) {
  const [ref, revealed] = useReveal(0.12);
  return category.Component ? (
    <ApiCategory category={category} revealRef={ref} revealed={revealed} />
  ) : (
    <CategoryBlock category={category} revealRef={ref} revealed={revealed} />
  );
}

// Categoria com vitrine: os itens vêm da API (GET /api/portfolio/{id})
function ApiCategory(props) {
  const { projects, loaded } = usePortfolio(props.category.id);
  // A API respondeu sem nenhum item publicado: a categoria aparece como "Em breve"
  const empty = loaded && projects.length === 0;
  return <CategoryBlock {...props} projects={projects} loaded={loaded} empty={empty} />;
}

function CategoryBlock({ category, revealRef: ref, revealed, projects, loaded, empty }) {
  const { id } = category;
  const Component = empty ? null : category.Component;

  return (
    <div
      ref={ref}
      id={`portfolio-${id}`}
      className={`portfolio-category portfolio-reveal${revealed ? ' is-revealed' : ''}`}
    >
      {Component ? (
        <>
          {/* Título da categoria, centralizado acima da vitrine */}
          {category.title && (
            <div className="container portfolio-category-head">
              {category.label && <p className="eyebrow">{category.label}</p>}
              <h3>{category.title}</h3>
              <AdminEdit section={id} label="Editar portfólio" />
              {category.text && <p className="portfolio-soon-text">{category.text}</p>}
            </div>
          )}
          {/* A vitrine só monta quando a API respondeu (ou falhou e ficou o conteúdo padrão):
              assim ela não troca de itens no meio da animação */}
          {loaded && <Component projects={projects} />}
          {category.tools && <ToolsStrip category={id} />}
        </>
      ) : (
        <div className="container portfolio-soon">
          {category.label && <p className="eyebrow">{category.label}</p>}
          <h3>{category.title}</h3>
          {category.Component && <AdminEdit section={id} label="Adicionar projetos" />}
          {category.text && <p className="portfolio-soon-text">{category.text}</p>}
          <span className="portfolio-soon-badge">Em breve</span>
        </div>
      )}
    </div>
  );
}

function Portfolio() {
  // o bloco ficou mais alto (texto + foto): basta um quarto dele na tela para surgir
  const [headRef, headRevealed] = useReveal(0.25);

  return (
    <section id="servicos" className="section portfolio">
      <div ref={headRef} className={`container portfolio-head${headRevealed ? ' is-revealed' : ''}`}>
        <h2 className="portfolio-reveal" style={{ '--r': 0 }}>
          Serviços
        </h2>
        <p className="portfolio-intro portfolio-reveal" style={{ '--r': 1 }}>
          Trabalhamos com total liberdade e entregamos cada serviço com elegância: da identidade visual ao site no
          ar, tudo é criado com o cuidado de uma equipe inteira. Conheça alguns dos nossos projetos.
        </p>
        {/* Foto provisória: troque por <img src={foto} alt="..." /> */}
        <figure className="portfolio-photo portfolio-reveal" style={{ '--r': 2 }}>
          <div className="portfolio-photo-placeholder" role="img" aria-label="Espaço para uma foto">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="1.8" />
              <path d="M21 16l-5-5-7 7" />
            </svg>
            <span>Espaço para foto</span>
          </div>
        </figure>
      </div>

      {categories.map((c) => (
        <PortfolioCategory key={c.id} category={c} />
      ))}
    </section>
  );
}

export default Portfolio;
