import { useEffect, useRef } from 'react';
import { useSiteContent } from '../services/siteApi.js';
import AdminEdit from './AdminEdit.jsx';

/**
 * Hero: showreel da Zeon em tela cheia, em loop e sem som.
 * active: a pessoa já entrou no site (antes disso o vídeo fica parado atrás da cena de entrada)
 * Só toca enquanto aparece na tela, e avisa o cabeçalho quando está por baixo dele
 * (classe .is-over-hero, para o "Entrar" ficar claro sobre o vídeo).
 */
function HeroVideo({ active }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  // Vídeo e capa editáveis pelo ADM (GET /api/content → hero)
  const { hero } = useSiteContent();

  // Play/pause conforme a seção aparece na tela
  useEffect(() => {
    const video = videoRef.current;
    if (!active) {
      video.pause();
      return undefined;
    }
    const play = () =>
      video.play().catch((err) => {
        // O navegador recusou (economia de energia, interrupção etc.): tenta de novo quando houver dados
        if (import.meta.env.DEV) console.warn('[Zeon] vídeo do hero não iniciou:', err.name, err.message);
        video.addEventListener('canplay', play, { once: true });
      });
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play();
      else video.pause();
    });
    observer.observe(sectionRef.current);
    return () => {
      observer.disconnect();
      video.removeEventListener('canplay', play);
    };
  }, [active, hero.videoUrl]); // vídeo trocado pela API: volta a tocar o novo

  // Cabeçalho sobre o vídeo? (basta o vídeo cobrir metade da altura do cabeçalho)
  useEffect(() => {
    const header = document.querySelector('.header');
    if (!header) return undefined;
    let frame = 0;
    let last = null;
    const update = () => {
      frame = 0;
      const over = sectionRef.current.getBoundingClientRect().bottom > header.offsetHeight / 2;
      if (over !== last) {
        header.classList.toggle('is-over-hero', over);
        last = over;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      header.classList.remove('is-over-hero');
    };
  }, []);

  return (
    <section ref={sectionRef} id="inicio" className="hero">
      <video
        ref={videoRef}
        className="hero-video"
        src={hero.videoUrl}
        poster={hero.posterUrl || undefined}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      {/* Só admins veem: atalhos para o painel */}
      <AdminEdit section="hero" label="Editar vídeo" floating />
      <AdminEdit section="inicio" label="Editar cena de entrada" floating />
    </section>
  );
}

export default HeroVideo;
