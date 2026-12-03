import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './WebProjectModal.css';
import FitImage from './FitImage.jsx';

const Arrow = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

/**
 * Detalhes de um site do portfólio: galeria com as capturas de tela, descrição e o botão
 * "Visitar site". Abre por cima da página; fecha no X, no Esc ou clicando fora.
 * index: site aberto | onChange(i): abre outro site | onClose: fecha
 */
function WebProjectModal({ projects, index, onChange, onClose }) {
  const project = projects[index];
  // Com vídeo (ex.: gravação navegando pelo site), ele é o primeiro item da galeria
  const pictures = project.images?.length ? project.images : [project.cover];
  const images = project.video ? [project.video, ...pictures] : pictures;
  const isVideo = (i) => Boolean(project.video) && i === 0;
  const [shot, setShot] = useState(0);
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const n = projects.length;

  // Outro site: volta para a primeira imagem e para o topo
  useEffect(() => {
    setShot(0);
    panelRef.current?.scrollTo(0, 0);
  }, [index]);

  // Esc fecha; ← → passam as imagens
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setShot((s) => (s + 1) % images.length);
      else if (e.key === 'ArrowLeft') setShot((s) => (s - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length, onClose]);

  // Trava o scroll do site e foca o botão de fechar
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return createPortal(
    <div className="webp" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panelRef} className="webp-panel" role="dialog" aria-modal="true" aria-labelledby="webp-title">
        <button ref={closeRef} type="button" className="webp-close" onClick={onClose} aria-label="Fechar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div key={index} className="webp-content">
          {/* Galeria: imagem grande + miniaturas */}
          <div className="webp-gallery">
            <div className="webp-shot">
              {isVideo(shot) ? (
                <video
                  key={images[shot]}
                  src={images[shot]}
                  poster={project.cover}
                  controls
                  autoPlay
                  muted
                  playsInline
                  aria-label={`${project.title} — vídeo`}
                />
              ) : (
                <FitImage key={images[shot]} src={images[shot]} alt={`${project.title} — imagem ${shot + 1} de ${images.length}`} />
              )}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="webp-shot-nav webp-shot-nav--prev"
                    onClick={() => setShot((s) => (s - 1 + images.length) % images.length)}
                    aria-label="Imagem anterior"
                  >
                    <Arrow dir="left" />
                  </button>
                  <button
                    type="button"
                    className="webp-shot-nav webp-shot-nav--next"
                    onClick={() => setShot((s) => (s + 1) % images.length)}
                    aria-label="Próxima imagem"
                  >
                    <Arrow dir="right" />
                  </button>
                  <span className="webp-shot-count">
                    {shot + 1} / {images.length}
                  </span>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="webp-thumbs">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    className={`webp-thumb${i === shot ? ' is-active' : ''}`}
                    onClick={() => setShot(i)}
                    aria-label={`Ver imagem ${i + 1}`}
                    aria-pressed={i === shot}
                  >
                    {isVideo(i) ? (
                      <img src={project.cover} alt="" loading="lazy" />
                    ) : (
                      <img src={src} alt="" loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Informações */}
          <div className="webp-info">
            <p className="eyebrow">
              {project.type} · {project.year}
            </p>
            <h2 id="webp-title" className="webp-title">
              {project.title}
            </h2>
            <p className="webp-text">{project.description}</p>
            {project.tags?.length > 0 && (
              <ul className="webp-tags">
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            )}
            {project.url && (
              <a className="webp-visit" href={project.url} target="_blank" rel="noopener noreferrer">
                Visitar site
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M7 17L17 7M9 7h8v8" />
                </svg>
              </a>
            )}

            {/* Outros sites */}
            <nav className="webp-nav" aria-label="Outros sites">
              <button type="button" onClick={() => onChange((index - 1 + n) % n)}>
                <Arrow dir="left" />
                {projects[(index - 1 + n) % n].title}
              </button>
              <button type="button" onClick={() => onChange((index + 1) % n)}>
                {projects[(index + 1) % n].title}
                <Arrow dir="right" />
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default WebProjectModal;
