import { useEffect, useRef, useState } from 'react';
import entryVideo from '../assets/zeon_sugado.mp4';
import { useSiteContent } from '../services/siteApi.js';
import './EntryScene.css';

// No vídeo, a câmera se aproxima do setup e faz um zoom para dentro do monitor (≈3,1 s a 3,6 s).
// Depois disso ele mostra um "site" gravado, que não queremos: cortamos no auge do zoom e, dali,
// o zoom continua e a cena some, "sugando" a pessoa para dentro do site de verdade.
const CUT_AT = 3.45; // segundos do vídeo
const SUCK_MS = 700; // duração do "sugar" (zoom final + sumir)

/**
 * Cena de entrada: o vídeo do setup (parado no primeiro quadro) com as frases e a dica
 * "Role para entrar". Ao rolar, as frases saem, o vídeo toca e, no zoom, a pessoa é "sugada"
 * para dentro do site.
 * introDone: a animação de carregamento terminou (as frases e a dica podem aparecer)
 * onDone: a cena terminou e pode ser removida
 */
function EntryScene({ introDone, onDone }) {
  // Textos editáveis pelo ADM (GET /api/content → entry). "Zeon" e o vídeo ficam fixos.
  const { entry } = useSiteContent();
  const sceneRef = useRef(null);
  const videoRef = useRef(null);
  const [entering, setEntering] = useState(false);
  const leavingRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // Sai da cena: o vídeo continua o zoom (aumenta) enquanto a cena some
  const leave = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    const video = videoRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    video.pause();
    if (!reduce) {
      video.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }], {
        duration: SUCK_MS,
        easing: 'cubic-bezier(0.55, 0, 1, 0.45)',
        fill: 'forwards',
      });
    }
    sceneRef.current
      .animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: reduce ? 300 : SUCK_MS * 0.8,
        delay: reduce ? 0 : SUCK_MS * 0.2,
        easing: 'ease-in',
        fill: 'forwards',
      })
      .finished.then(() => onDoneRef.current());
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;

  // Entrar rolando: rodinha do mouse para baixo, deslizar o dedo para cima ou as teclas
  // ↓ / Page Down / Espaço / Enter. Só depois que as frases apareceram.
  useEffect(() => {
    if (!introDone || entering) return undefined;
    const go = () => setEntering(true);
    const onWheel = (e) => e.deltaY > 0 && go();
    let touchY = null;
    const onTouchStart = (e) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      if (touchY !== null && touchY - e.touches[0].clientY > 30) go();
    };
    const onKey = (e) => {
      if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        go();
      }
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [introDone, entering]);

  // Rolou: toca o vídeo e corta no auge do zoom
  useEffect(() => {
    if (!entering) return undefined;
    const video = videoRef.current;
    // Preferência do sistema por menos movimento: pula o vídeo
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      leaveRef.current();
      return undefined;
    }

    let frame = 0;
    // Confere o tempo do vídeo a cada quadro (o evento "timeupdate" é espaçado demais para o corte)
    const watch = () => {
      if (video.currentTime >= CUT_AT || video.ended) {
        leaveRef.current();
        return;
      }
      frame = requestAnimationFrame(watch);
    };
    // o gesto de rolar já libera o play; se mesmo assim falhar, entra direto no site
    video.play().catch(() => leaveRef.current());
    frame = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(frame);
  }, [entering]);

  return (
    <section ref={sceneRef} className={`entry${entering ? ' is-entering' : ''}`} aria-label="Boas-vindas">
      {/* Fundo: o vídeo parado no primeiro quadro até a pessoa rolar */}
      <video
        ref={videoRef}
        className="entry-video"
        src={entryVideo}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
      />

      {/* Frases sobre o vídeo: surgem quando o carregamento termina e saem para os lados ao rolar */}
      <div className={`entry-taglines${introDone ? ' is-visible' : ''}`}>
        <p className="entry-tagline entry-tagline--left">
          <span className="entry-brand">Zeon</span>
          <span>{entry.tagline}</span>
        </p>
        <p className="entry-tagline entry-tagline--right">
          {entry.sideLines.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </p>
      </div>

      {/* Dica: rolar (ou deslizar o dedo para cima) entra no site */}
      <p className={`entry-hint${introDone ? ' is-visible' : ''}`} aria-live="polite">
        <span className="entry-mouse" aria-hidden="true">
          <span />
        </span>
        Role para entrar
      </p>
    </section>
  );
}

export default EntryScene;
