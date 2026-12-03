import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import DesignArt from './DesignArt.jsx';
import './DesignGallery.css';

const pad = (n) => String(n).padStart(3, '0');

const ArrowIcon = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d={dir === 'left' ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} />
  </svg>
);

// Página de um trabalho: imagem grande, título e todas as informações
function ProjectView({ project, index, total, prev, next, onBack, onGo }) {
  return (
    <article className="project-view" aria-labelledby="project-view-title">
      <button type="button" className="project-back" onClick={onBack}>
        <ArrowIcon dir="left" />
        Todos os trabalhos
      </button>

      <div className="project-view-art">
        {/* Com vídeo (ex.: logo animado), o trabalho aparece em movimento; a imagem vira a capa */}
        {project.video ? (
          <video
            key={project.video}
            className="design-art"
            src={project.video}
            poster={project.image || undefined}
            controls
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          <DesignArt project={project} full />
        )}
      </div>

      <div className="project-view-body">
        <div>
          <p className="eyebrow">
            {pad(index + 1)} / {pad(total)}
          </p>
          <h2 id="project-view-title" className="project-view-title">
            {project.title}
          </h2>
        </div>

        <div>
          <p className="project-view-text">{project.description}</p>
          <dl className="project-view-facts">
            <div>
              <dt>Categoria</dt>
              <dd>{project.type}</dd>
            </div>
            <div>
              <dt>Ano</dt>
              <dd>{project.year}</dd>
            </div>
            <div>
              <dt>Entregas</dt>
              <dd>{project.tags.join(', ')}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Navegação entre trabalhos */}
      <nav className="project-view-nav" aria-label="Outros trabalhos">
        <button type="button" onClick={() => onGo(prev.index)}>
          <span className="project-view-nav-label">
            <ArrowIcon dir="left" /> Anterior
          </span>
          <span className="project-view-nav-name">{prev.project.title}</span>
        </button>
        <button type="button" className="is-next" onClick={() => onGo(next.index)}>
          <span className="project-view-nav-label">
            Próximo <ArrowIcon dir="right" />
          </span>
          <span className="project-view-nav-name">{next.project.title}</span>
        </button>
      </nav>
    </article>
  );
}

/**
 * Grade com todos os trabalhos de design, por cima do site.
 * Clicar num trabalho abre a página dele aqui mesmo; "Todos os trabalhos" volta à grade.
 */
function DesignGallery({ projects, onClose }) {
  const rootRef = useRef(null);
  const closeRef = useRef(null);
  // posição da rolagem da grade, para voltar ao mesmo ponto ao sair de um trabalho
  const gridScroll = useRef(0);
  // null = grade | número = trabalho aberto
  const [open, setOpen] = useState(null);
  const lastOpened = useRef(null);

  const openProject = useCallback((i) => {
    if (open === null) gridScroll.current = rootRef.current.scrollTop;
    lastOpened.current = i;
    setOpen(i);
  }, [open]);

  const backToGrid = useCallback(() => setOpen(null), []);

  // Ao trocar de tela: trabalho começa do topo; a grade volta onde estava e foca o último aberto
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (open === null) {
      root.scrollTop = gridScroll.current;
      if (lastOpened.current !== null) {
        root.querySelectorAll('.gallery-item')[lastOpened.current]?.focus({ preventScroll: true });
      }
    } else {
      root.scrollTop = 0;
      root.querySelector('.project-back')?.focus({ preventScroll: true });
    }
  }, [open]);

  // Esc: dentro de um trabalho volta à grade; na grade fecha tudo.
  // Setas ← → passam de um trabalho para outro.
  useEffect(() => {
    const n = projects.length;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (open !== null) backToGrid();
        else onClose();
      } else if (open !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        openProject((open + (e.key === 'ArrowRight' ? 1 : -1) + n) % n);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, projects.length, backToGrid, onClose, openProject]);

  // Trava o scroll do site enquanto a galeria está aberta e foca o botão de fechar
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const n = projects.length;
  const at = (i) => ({ index: (i + n) % n, project: projects[(i + n) % n] });

  // Vai direto no <body>, para ficar por cima de tudo independente de onde foi aberta
  return createPortal(
    <div ref={rootRef} className="gallery" role="dialog" aria-modal="true" aria-labelledby="gallery-title">
      <div className="gallery-inner container">
        <header className="gallery-head">
          <div>
            <p className="eyebrow">Serviços · Design</p>
            <p id="gallery-title" className="gallery-title">
              Todos os trabalhos
            </p>
          </div>
          <button ref={closeRef} type="button" className="gallery-close" onClick={onClose} aria-label="Fechar galeria">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        {open === null ? (
          // ao voltar de um trabalho, a grade aparece direto, sem repetir a entrada
          <ul className={`gallery-grid${lastOpened.current !== null ? ' is-back' : ''}`}>
            {projects.map((p, i) => (
              <li key={p.title} style={{ '--i': i }}>
                <button type="button" className="gallery-item" onClick={() => openProject(i)}>
                  <span className="gallery-art">
                    <DesignArt project={p} />
                  </span>
                  <span className="gallery-meta">
                    <span className="gallery-number">
                      {pad(i + 1)} · {p.type}
                    </span>
                    <span className="gallery-name">{p.title}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ProjectView
            // key: ao trocar de trabalho a animação de entrada toca de novo
            key={open}
            project={projects[open]}
            index={open}
            total={n}
            prev={at(open - 1)}
            next={at(open + 1)}
            onBack={backToGrid}
            onGo={openProject}
          />
        )}
      </div>
    </div>,
    document.body,
  );
}

export default DesignGallery;
