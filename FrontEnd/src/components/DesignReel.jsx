import { useCallback, useEffect, useRef, useState } from 'react';
import DesignArt from './DesignArt.jsx';
import DesignGallery from './DesignGallery.jsx';
import './DesignReel.css';

// Os cards ficam num arco de círculo (como cartas em leque) e passam por ele em loop.
// Com poucos trabalhos a lista é repetida, para o arco nunca ficar com buracos.
const MIN_CARDS = 8;
// Ângulo entre um card e o próximo no arco
const STEP = 18;
// Cards mais longe do destaque que isto (em "cards") vão sumindo até desaparecer
const FADE_START = 2.2;
const FADE_END = 3.2;
// Giro automático: cards por milissegundo (um card a cada ~4s)
const IDLE_SPEED = 0.00025;
// Suavidade do movimento até o alvo (quanto maior, mais lento)
const EASE_MS = 170;
// Quanto cada "clique" da rodinha do mouse gira (em cards por pixel de rolagem)
const WHEEL_SPEED = 1 / 280;
// Depois de usar a rodinha ou arrastar, espera isto antes de voltar a girar sozinho
const RESUME_MS = 2500;
// Duração da saída do texto antes de o próximo entrar (igual ao CSS .is-leaving)
const LEAVE_MS = 380;
// Abaixo desta largura o arco fica deitado: cards passam da esquerda para a direita
const MOBILE_QUERY = '(max-width: 820px)';

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const pad = (n) => String(n).padStart(3, '0');
// Diferença circular entre duas posições, entre -n/2 e n/2
const wrap = (v, n) => {
  const d = ((v % n) + n) % n;
  return d >= n / 2 ? d - n : d;
};


/**
 * Categoria Design do portfólio: cards em leque que giram sozinhos à esquerda
 * (ou com a rodinha do mouse) e um texto à direita. Ao escolher um trabalho, o
 * leque traz o card para o destaque, o texto de apresentação sai e os detalhes
 * do trabalho entram no lugar.
 */
// projects: trabalhos publicados (GET /api/portfolio/design), já com os nomes curtos (image, video…)
function DesignReel({ projects }) {
  // Cada card guarda o índice do trabalho que mostra (repete os trabalhos até ter cards suficientes)
  const cards = Array.from(
    { length: projects.length * Math.ceil(MIN_CARDS / projects.length) },
    (_, k) => k % projects.length,
  );
  const n = cards.length;

  const stageRef = useRef(null);
  const reelRef = useRef(null);
  const cardRefs = useRef([]);
  // Estado do movimento fica fora do React: muda a cada quadro e não precisa renderizar nada.
  // pos = qual card está no destaque (fracionário durante o movimento)
  const motion = useRef({ pos: -0.5, target: null, paused: false, resumeAt: 0, selected: null });
  const geometry = useRef(null);
  const leaveTimer = useRef(0);

  const [visible, setVisible] = useState(false);
  // selected: card escolhido no leque | view: o que o texto mostra agora (null = apresentação)
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const closeGallery = useCallback(() => setGalleryOpen(false), []);

  // Troca o texto com a animação de saída antes da de entrada
  const showView = useCallback((next) => {
    clearTimeout(leaveTimer.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setView(next);
      return;
    }
    setLeaving(true);
    leaveTimer.current = setTimeout(() => {
      setView(next);
      setLeaving(false);
    }, LEAVE_MS);
  }, []);

  const select = useCallback(
    (k) => {
      const m = motion.current;
      if (k === m.selected) return;
      m.target = m.pos + wrap(k - m.pos, n);
      m.selected = k;
      setSelected(k);
      if (cards[k] !== view) showView(cards[k]);
    },
    [view, showView],
  );

  const close = useCallback(() => {
    const m = motion.current;
    if (m.selected === null) return;
    // sem alvo, o leque volta a girar sozinho a partir de onde está
    m.selected = null;
    m.target = null;
    setSelected(null);
    showView(null);
  }, [showView]);

  const go = useCallback(
    (dir) => {
      const m = motion.current;
      const from = m.selected ?? Math.round(m.pos);
      select((((from + dir) % n) + n) % n);
    },
    [select],
  );

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia(MOBILE_QUERY);
    const reel = reelRef.current;
    let frame = 0;
    let last = 0;
    let snapTimer = 0;

    // Centro e raio do arco, a partir do tamanho do palco e dos cards
    const measure = () => {
      const card = cardRefs.current[0];
      const w = reel.clientWidth;
      const h = reel.clientHeight;
      const cw = card.offsetWidth;
      const ch = card.offsetHeight;
      if (mobile.matches) {
        // arco deitado: centro acima, card em destaque embaixo e no meio
        const r = cw * 2.6;
        geometry.current = { cw, ch, r, focus: 90, cx: w / 2, cy: h / 2 - r };
      } else {
        // arco em pé: centro fora da tela à esquerda, card em destaque a 27% da largura do palco
        const r = h * 0.8;
        const stageW = stageRef.current.clientWidth;
        geometry.current = { cw, ch, r, focus: 0, cx: stageW * 0.27 - r, cy: h / 2 };
      }
    };

    // Posiciona cada card no arco conforme a distância até o destaque.
    // Só mexe no DOM quando algo mudou: parado (mouse em cima ou trabalho escolhido) não custa nada.
    let lastPos = null;
    const applied = cardRefs.current.map(() => ({ z: '', vis: '' }));
    const layout = (force = false) => {
      const g = geometry.current;
      const { pos } = motion.current;
      if (!force && pos === lastPos) return;
      lastPos = pos;
      cardRefs.current.forEach((el, k) => {
        if (!el) return;
        const d = wrap(k - pos, n);
        const ad = Math.abs(d);
        const opacity = clamp((FADE_END - ad) / (FADE_END - FADE_START));
        const vis = opacity > 0 ? 'visible' : 'hidden';
        const cache = applied[k];
        if (cache.vis !== vis) {
          el.style.visibility = vis;
          cache.vis = vis;
        }
        // card invisível não precisa ser reposicionado
        if (vis === 'hidden') return;
        const angle = ((g.focus + d * STEP) * Math.PI) / 180;
        const x = g.cx + g.r * Math.cos(angle) - g.cw / 2;
        const y = g.cy + g.r * Math.sin(angle) - g.ch / 2;
        const scale = 1 - Math.min(ad, 3) * 0.06;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(d * STEP).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        const z = String(100 - Math.round(ad * 10));
        if (cache.z !== z) {
          el.style.zIndex = z;
          cache.z = z;
        }
      });
    };

    const tick = (now) => {
      const m = motion.current;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (m.target !== null) {
        const diff = m.target - m.pos;
        if (Math.abs(diff) < 0.0005 || reduce.matches) {
          m.pos = m.target;
          // terminou de girar pela rodinha: depois de um tempo volta ao giro automático
          if (m.selected === null && now > m.resumeAt) m.target = null;
        } else {
          m.pos += diff * (1 - Math.exp(-dt / EASE_MS));
        }
      } else if (!m.paused && !reduce.matches) {
        m.pos += IDLE_SPEED * dt;
      }
      layout();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Move o leque por um tanto de cards (rodinha ou arraste) e, ao parar, encaixa num card.
    // O encaixe segue a direção do movimento: um único clique da rodinha já passa para o próximo.
    const nudge = (amount) => {
      const m = motion.current;
      m.target = (m.target ?? m.pos) + amount;
      m.resumeAt = performance.now() + RESUME_MS;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (m.target === null) return;
        m.target = amount > 0 ? Math.ceil(m.target - 0.1) : Math.floor(m.target + 0.1);
      }, 160);
    };

    // Rodinha do mouse sobre os cards gira o leque em vez de rolar a página
    const onWheel = (e) => {
      e.preventDefault();
      const px = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      nudge(px * WHEEL_SPEED);
    };

    // No celular (toque), arrastar para os lados gira o leque
    let drag = null;
    const onPointerDown = (e) => {
      if (e.pointerType === 'mouse') return;
      drag = { x: e.clientX, y: e.clientY, moved: false };
    };
    const onPointerMove = (e) => {
      if (!drag) return;
      const g = geometry.current;
      const delta = mobile.matches ? e.clientX - drag.x : e.clientY - drag.y;
      if (!drag.moved && Math.abs(delta) < 8) return;
      drag.moved = true;
      // a distância entre dois cards no arco equivale a um card
      const spacing = g.r * Math.sin((STEP * Math.PI) / 180);
      nudge(-delta / spacing);
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    let dragEndAt = 0;
    const onPointerUp = () => {
      if (drag?.moved) dragEndAt = performance.now();
      drag = null;
    };
    // um arraste não deve contar como clique no card em que o dedo terminou
    const onClickCapture = (e) => {
      if (performance.now() - dragEndAt < 300) e.stopPropagation();
    };

    const onResize = () => {
      measure();
      layout(true);
    };

    measure();
    layout(true);
    reel.addEventListener('wheel', onWheel, { passive: false });
    reel.addEventListener('pointerdown', onPointerDown);
    reel.addEventListener('pointermove', onPointerMove);
    reel.addEventListener('click', onClickCapture, true);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', onResize);
    mobile.addEventListener('change', onResize);

    // Só anima enquanto a seção está na tela
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
        else stop();
        // o texto de apresentação entra quando boa parte da seção aparece (só uma vez)
        if (entry.intersectionRatio >= 0.35) setVisible(true);
      },
      { threshold: [0, 0.35] },
    );
    observer.observe(stageRef.current);

    return () => {
      stop();
      clearTimeout(snapTimer);
      observer.disconnect();
      reel.removeEventListener('wheel', onWheel);
      reel.removeEventListener('pointerdown', onPointerDown);
      reel.removeEventListener('pointermove', onPointerMove);
      reel.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      mobile.removeEventListener('change', onResize);
    };
  }, []);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'Escape') {
      close();
    }
  };

  const project = view === null ? null : projects[view];

  return (
    <div
      ref={stageRef}
      className={`design-stage${visible ? ' is-visible' : ''}${selected !== null ? ' has-selection' : ''}`}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={reelRef}
        className="design-reel"
        onPointerEnter={() => (motion.current.paused = true)}
        onPointerLeave={() => (motion.current.paused = false)}
      >
        {cards.map((p, k) => {
          const item = projects[p];
          // só a primeira cópia de cada trabalho entra na navegação por teclado/leitor de tela
          const copy = k >= projects.length;
          return (
            <div key={k} ref={(el) => (cardRefs.current[k] = el)} className="design-card">
              <button
                type="button"
                className={`design-card-inner${selected === k ? ' is-active' : ''}`}
                onClick={() => select(k)}
                aria-label={`Ver ${item.title}`}
                aria-pressed={selected === k}
                tabIndex={copy ? -1 : undefined}
                aria-hidden={copy || undefined}
              >
                <DesignArt project={item} />
                <span className="design-card-label">
                  <span>{pad(p + 1)}</span>
                  <span>{item.title}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="design-panel" aria-live="polite">
        <div key={view ?? 'intro'} className={`design-pane${leaving ? ' is-leaving' : ''}`}>
          {project ? (
            <>
              <button type="button" className="design-close" onClick={close} aria-label="Voltar à apresentação">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <div className="design-preview">
                <DesignArt project={project} full />
              </div>
              <p className="design-eyebrow">
                {pad(view + 1)} · {project.type} · {project.year}
              </p>
              <h3 className="design-title">{project.title}</h3>
              <p className="design-text">{project.description}</p>
              <ul className="design-tags">
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h3 className="design-title design-title--intro">Ideias que ganham forma</h3>
              <p className="design-text">
                Conheça alguns dos nossos trabalhos de design: identidades visuais, embalagens e peças gráficas que dão
                personalidade às marcas. Escolha um projeto para ver de perto.
              </p>
            </>
          )}
        </div>

        <button type="button" className="design-all" onClick={() => setGalleryOpen(true)}>
          Ver todos os trabalhos
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {galleryOpen && (
        <DesignGallery projects={projects} onClose={closeGallery} />
      )}
    </div>
  );
}

export default DesignReel;
