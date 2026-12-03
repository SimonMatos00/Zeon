import { useCallback, useEffect, useRef, useState } from 'react';
import VideoModal from './VideoModal.jsx';
import './VideoShowcase.css';

// ===== Anel =====
const SPIN = 12; // giro do anel (graus por segundo)
// Balanço do eixo do anel, como uma câmera na mão: inclinação base e quanto ela oscila (graus)
const TILT_X = 10;
const SWAY_X = 7;
const SWAY_Z = 8;

// ===== Grade =====
const GRID_DUR = 1.1; // duração da ida/volta de cada tela (segundos)
const GRID_STAGGER = 0.06; // atraso entre uma tela e a próxima
const GRID_TOP = 54; // espaço acima da grade para o X (fechar)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const power3InOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const quant = (v, step) => Math.round(v / step) * step;
// Ângulo entre -180° e 180°: na volta para a grade cada tela gira pelo lado mais curto
const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/**
 * Vitrine de Videomaker: as telas dos vídeos giram num anel 3D que balança devagar.
 * Clicar no anel espalha as telas numa grade, para escolher com calma; clicar numa tela da
 * grade abre os detalhes do vídeo. O X (ou Esc) remonta o anel.
 * Tudo é desenhado por um relógio (requestAnimationFrame) que só roda com o palco na tela.
 */
// projects: vídeos publicados (GET /api/portfolio/video), já com os nomes curtos (cover, video)
function VideoShowcase({ projects: VIDEO_PROJECTS }) {
  const stageRef = useRef(null);
  const backRef = useRef(null);
  const cardRefs = useRef([]);
  const shadeRefs = useRef([]);
  const [grid, setGrid] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  // O relógio lê daqui (sem re-renderizar o React)
  const ctl = useRef({ grid: false });
  const n = VIDEO_PROJECTS.length;

  useEffect(() => {
    ctl.current.grid = grid;
  }, [grid]);

  // Esc desfaz a grade (com os detalhes abertos, o Esc fecha só os detalhes)
  useEffect(() => {
    if (!grid || openIndex !== null) return undefined;
    const onKey = (e) => e.key === 'Escape' && setGrid(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [grid, openIndex]);

  useEffect(() => {
    const stage = stageRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kMax = 1 + GRID_STAGGER * (n - 1);
    let frame = 0;
    let last = 0;
    let time = 0; // relógio do balanço
    let spin = 0; // giro do anel
    let k = 0; // progresso da grade: 0 = anel, kMax = todas as telas na grade
    let L = null; // medidas atuais

    // Medidas do anel e da grade, conforme o tamanho do palco
    const measure = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const small = W < 700;
      // Anel: largura de cada tela e raio para as telas quase se tocarem
      const w = small ? W * 0.4 : Math.min(W * 0.25, 360);
      const h = (w * 9) / 16;
      // (com 1 vídeo a tela só gira no lugar; com 2 ou 3 o raio é o de um anel de 4, senão a
      // conta dá raio infinito (1 vídeo some) ou zero (2 vídeos ficam um em cima do outro))
      const R = n <= 1 ? 0 : (w / (2 * Math.tan(Math.PI / Math.max(n, 4)))) * 1.12;
      // Grade: colunas conforme a largura; o tamanho cabe no palco nas duas direções
      const cols = W >= 900 ? 4 : W >= 560 ? 3 : 2;
      const rows = Math.ceil(n / cols);
      const gap = small ? 12 : 18;
      const pad = small ? 8 : 24;
      // a grade pode passar um pouco da largura do conteúdo (até 20% a mais, sem encostar nas
      // bordas da tela): telas maiores
      const availW = Math.min(document.documentElement.clientWidth - pad * 2 - (small ? 0 : 40), W * 1.2);
      const availH = H - GRID_TOP - pad;
      const gw = Math.min((availW - gap * (cols - 1)) / cols, (((availH - gap * (rows - 1)) / rows) * 16) / 9);
      const gh = (gw * 9) / 16;
      const totalH = rows * gh + (rows - 1) * gap;
      // grade + X centralizados juntos no palco; o X fica no canto direito, acima da grade
      const blockTop = (H - GRID_TOP - totalH) / 2;
      const top = blockTop + GRID_TOP - H / 2;
      const gridW = Math.min(cols, n) * gw + (Math.min(cols, n) - 1) * gap;
      backRef.current.style.top = `${blockTop}px`;
      backRef.current.style.left = `${(W + gridW) / 2 - 42}px`;
      const slots = VIDEO_PROJECTS.map((_, i) => {
        const r = Math.floor(i / cols);
        const inRow = Math.min(cols, n - r * cols); // a última linha fica centralizada
        const c = i % cols;
        const rowW = inRow * gw + (inRow - 1) * gap;
        return { x: -rowW / 2 + c * (gw + gap) + gw / 2, y: top + r * (gh + gap) + gh / 2 };
      });
      L = { w, h, R, scale: gw / w, slots };
      cardRefs.current.forEach((el) => {
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
      });
      applied.forEach((a) => (a.t = a.s = ''));
    };

    // Desenha todas as telas. Cada uma mistura a posição no anel com a da grade (g: 0 a 1).
    const applied = VIDEO_PROJECTS.map(() => ({ t: '', s: '' }));
    const draw = () => {
      const tiltX = TILT_X + SWAY_X * Math.sin(time * 0.35);
      const tiltZ = SWAY_Z * Math.sin(time * 0.23 + 1);
      for (let i = 0; i < n; i++) {
        const g = power3InOut(clamp(k - i * GRID_STAGGER));
        const a = wrap180(spin + (360 / n) * i);
        const off = 1 - g;
        const slot = L.slots[i];
        const transform =
          `translate3d(${(slot.x * g).toFixed(1)}px, ${(slot.y * g).toFixed(1)}px, 0) ` +
          `scale(${lerp(1, L.scale, g).toFixed(4)}) ` +
          `rotateZ(${(tiltZ * off).toFixed(2)}deg) rotateX(${(-tiltX * off).toFixed(2)}deg) ` +
          `rotateY(${(a * off).toFixed(2)}deg) translateZ(${(L.R * off).toFixed(1)}px)`;
        // As telas de costas para quem vê ficam mais apagadas (em degraus: menos redesenho)
        const facing = (Math.cos((a * Math.PI) / 180) + 1) / 2;
        const shade = (quant(lerp(0.6, 0, facing), 0.05) * off).toFixed(2);
        const cache = applied[i];
        if (cache.t !== transform) cardRefs.current[i].style.transform = cache.t = transform;
        if (cache.s !== shade) shadeRefs.current[i].style.opacity = cache.s = shade;
      }
    };

    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const target = ctl.current.grid ? kMax : 0;
      if (reduce) k = target;
      else if (k !== target) k = k < target ? Math.min(target, k + dt / GRID_DUR) : Math.max(target, k - dt / GRID_DUR);
      // o anel só gira (e balança) enquanto não está todo na grade
      if (!reduce && k < kMax) {
        spin -= SPIN * dt;
        time += dt;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    const stopLoop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    measure();
    draw();
    const resizeObserver = new ResizeObserver(() => {
      measure();
      draw();
    });
    resizeObserver.observe(stage);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) startLoop();
      else stopLoop();
    });
    observer.observe(stage);

    return () => {
      stopLoop();
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, [n]);

  const openGrid = () => !grid && setGrid(true);
  const closeModal = useCallback(() => setOpenIndex(null), []);

  return (
    <div className="container video-showcase">
      <div
        ref={stageRef}
        className={`video-stage${grid ? ' is-grid' : ''}`}
        onClick={openGrid}
        // No anel o palco inteiro é um botão; na grade, cada tela é um botão
        role={grid ? undefined : 'button'}
        tabIndex={grid ? undefined : 0}
        aria-label={grid ? undefined : 'Ver todos os vídeos em grade'}
        onKeyDown={(e) => {
          if (!grid && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openGrid();
          }
        }}
      >
        <div className="video-ring">
          {VIDEO_PROJECTS.map((p, i) => (
            <button
              key={p.id ?? `${i}-${p.title}`}
              type="button"
              ref={(el) => (cardRefs.current[i] = el)}
              className="video-card"
              tabIndex={grid ? 0 : -1}
              aria-hidden={!grid}
              aria-label={`Ver detalhes: ${p.title}`}
              onClick={() => grid && setOpenIndex(i)}
            >
              <span className="video-card-inner">
                <img src={p.cover} alt="" loading="lazy" draggable="false" />
                <span ref={(el) => (shadeRefs.current[i] = el)} className="video-card-shade" />
                {/* Informações: só aparecem na grade */}
                <span className="video-card-info">
                  <span className="video-card-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                      <path d="M8 5.5v13l11-6.5z" />
                    </svg>
                  </span>
                  <span className="video-card-title">{p.title}</span>
                  <span className="video-card-meta">
                    {p.type} · {p.duration}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          ref={backRef}
          className="video-back"
          tabIndex={grid ? 0 : -1}
          aria-hidden={!grid}
          aria-label="Fechar a grade e voltar ao anel"
          onClick={(e) => {
            e.stopPropagation();
            setGrid(false);
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {/* Texto da categoria (o título "Videomaker" fica acima do anel, em Portfolio.jsx) */}
      <div className="video-caption">
        {/* Texto provisório: troque pela apresentação da categoria */}
        <p className="video-caption-text">
          Vídeos institucionais, reels e campanhas que dão movimento à sua marca, do roteiro à edição final.
        </p>
        <p className="video-caption-hint" aria-live="polite">
          {grid ? 'Escolha um vídeo para ver os detalhes' : 'Clique nas telas para ver todos os vídeos'}
        </p>
      </div>

      {openIndex !== null && (
        <VideoModal projects={VIDEO_PROJECTS} index={openIndex} onChange={setOpenIndex} onClose={closeModal} />
      )}
    </div>
  );
}

export default VideoShowcase;
