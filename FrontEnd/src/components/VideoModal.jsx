import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './WebProjectModal.css';
import FitImage from './FitImage.jsx';

const Arrow = ({ dir }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

/**
 * Detalhes de um vídeo do portfólio: player, descrição e navegação para os outros vídeos.
 * Mesmo visual dos detalhes de site (WebProjectModal). Fecha no X, no Esc ou clicando fora.
 * index: vídeo aberto | onChange(i): abre outro vídeo | onClose: fecha
 */
function VideoModal({ projects, index, onChange, onClose }) {
  const project = projects[index];
  const closeRef = useRef(null);
  const n = projects.length;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
      <div className="webp-panel" role="dialog" aria-modal="true" aria-labelledby="videop-title">
        <button ref={closeRef} type="button" className="webp-close" onClick={onClose} aria-label="Fechar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div key={index} className="webp-content">
          <div className="webp-gallery">
            <div className="webp-shot video-player">
              {project.video ? (
                <video src={project.video} poster={project.cover} controls autoPlay playsInline />
              ) : (
                <>
                  <FitImage src={project.cover} alt={project.title} />
                  <div className="video-player-soon">
                    <span aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                        <path d="M8 5.5v13l11-6.5z" />
                      </svg>
                    </span>
                    Vídeo em breve
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="webp-info">
            <p className="eyebrow">
              {project.type} · {project.year} · {project.duration}
            </p>
            <h2 id="videop-title" className="webp-title">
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

            <nav className="webp-nav" aria-label="Outros vídeos">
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

export default VideoModal;
