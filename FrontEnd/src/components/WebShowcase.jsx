import { useCallback, useEffect, useRef, useState } from 'react';
import WebProjectModal from './WebProjectModal.jsx';
import './WebShowcase.css';

// ===== Linha do tempo (segundos) =====
const WORDS_IN = [0, 1.9]; // as palavras entram pelas laterais e desaceleram
const WORDS_OUT = [1.9, 7.8]; // e seguem deslizando, se cruzam e saem pelo lado oposto
const RIBBON = [1.2, 7.6]; // a fita de sites passa pelo palco
const GRID_START = 7.2; // os sites começam a cair na grade
const GRID_STAGGER = 0.42; // um depois do outro
const GRID_DUR = 1.3;

// ===== Fita =====
// Uma "cobra" de telas: todas seguem o mesmo caminho 3D, uma atrás da outra, viradas na
// direção do caminho. Ele entra embaixo à esquerda, corre pela parte de baixo, faz a curva
// vindo até perto da câmera (as telas ficam grandes, passando da direita para a esquerda),
// sobe e sai pelo alto, à direita.
const RIBBON_CARDS = 13; // telas na fita (repetem os sites)
const RIBBON_W = 0.13; // largura de cada tela, em fração da largura do palco
// Pontos do caminho: x (fração da largura), y (fração da altura), z (fração da perspectiva:
// positivo = mais perto da câmera). A curva passa suavemente por todos eles.
const RIBBON_PATH = [
  [-1.2, 0.78, -0.2],
  [-0.62, 0.42, -0.25],
  [-0.15, 0.3, -0.3],
  [0.3, 0.22, -0.25],
  [0.48, 0.04, 0.05],
  [0.15, -0.02, 0.58],
  [-0.25, 0.0, 0.58],
  [-0.44, -0.15, 0.05],
  [-0.2, -0.38, -0.3],
  [0.25, -0.46, -0.35],
  [0.72, -0.6, -0.3],
  [1.25, -0.85, -0.25],
];
// De onde cada site cai na grade (fração do palco, a partir do centro) e a inclinação inicial
const GRID_FROM = [
  [-0.75, -0.1, -12],
  [0.05, -0.85, 6],
  [0.78, -0.45, 10],
  [-0.75, 0.65, -8],
  [0.05, 0.85, 5],
  [0.78, 0.55, -10],
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const expoOut = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
const quartOut = (t) => 1 - (1 - t) ** 4;
const sineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const span = (t, [a, b]) => clamp((t - a) / (b - a));
const DEG = 180 / Math.PI;
// Curva suave (Catmull-Rom) passando pelos valores, com u de 0 a 1
const spline = (keys, u) => {
  const last = keys.length - 1;
  const f = clamp(u) * last;
  const i = Math.min(last - 1, Math.floor(f));
  const k = f - i;
  const p0 = keys[Math.max(0, i - 1)];
  const p1 = keys[i];
  const p2 = keys[i + 1];
  const p3 = keys[Math.min(last, i + 2)];
  return (
    0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k)
  );
};

/**
 * Vitrine de Desenvolvimento Web, direto na página (sem moldura):
 * 1. "Desenvolvimento" e "Web" entram pelas laterais;
 * 2. uma fita 3D com os sites atravessa o palco numa curva contínua, chegando perto da câmera
 *    no meio, enquanto as palavras se cruzam e saem pelo lado oposto;
 * 3. os sites caem, um a um, numa grade. Clicar num site abre os detalhes.
 * Toca uma vez quando o palco aparece na tela (pausa se sair dela).
 */
// projects: sites publicados (GET /api/portfolio/web), já com os nomes curtos (cover, images, url, video)
function WebShowcase({ projects: WEB_PROJECTS }) {
  const windowRef = useRef(null);
  const sceneRef = useRef(null);
  const topWordRef = useRef(null);
  const bottomWordRef = useRef(null);
  const subRef = useRef(null);
  const ribbonRefs = useRef([]);
  const gridRefs = useRef([]);
  const [openIndex, setOpenIndex] = useState(null);
  const n = WEB_PROJECTS.length;

  useEffect(() => {
    const win = windowRef.current;
    const scene = sceneRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const END = GRID_START + (n - 1) * GRID_STAGGER + GRID_DUR;
    let t = reduce ? END : 0;
    let started = reduce;
    let visible = false;
    let frame = 0;
    let last = 0;
    let L = null;

    const measure = () => {
      const W = win.clientWidth;
      const H = win.clientHeight;
      const P = W * 1.2; // perspectiva (distância da câmera)
      scene.style.perspective = `${P}px`;

      const rw = W * RIBBON_W;
      const rh = (rw * 10) / 16;

      // Caminho da fita em px e tabela do comprimento ao longo dele (para espaçar as telas por igual)
      const xs = RIBBON_PATH.map((p) => p[0] * W);
      const ys = RIBBON_PATH.map((p) => p[1] * H);
      const zs = RIBBON_PATH.map((p) => p[2] * P);
      const STEPS = 800;
      const table = [];
      for (let i = 0; i <= STEPS; i++) {
        const u = i / STEPS;
        const pt = { x: spline(xs, u), y: spline(ys, u), z: spline(zs, u), s: 0 };
        if (i) {
          const prev = table[i - 1];
          pt.s = prev.s + Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z);
        }
        table.push(pt);
      }

      // Grade: 3 colunas (2 no celular), centralizada no palco
      const cols = W >= 600 ? 3 : 2;
      const rows = Math.ceil(n / cols);
      const gap = Math.max(10, W * 0.018);
      const barTop = 8;
      const barBottom = 8;
      const availW = W * (cols === 3 ? 0.78 : 0.9);
      const availH = H - barTop - barBottom - 16;
      const gw = Math.min((availW - gap * (cols - 1)) / cols, (((availH - gap * (rows - 1)) / rows) * 16) / 10);
      const gh = (gw * 10) / 16;
      const gridH = rows * gh + (rows - 1) * gap;
      const top = barTop + (availH + 16 - gridH) / 2 - H / 2;
      const slots = WEB_PROJECTS.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const inRow = Math.min(cols, n - r * cols);
        const rowW = inRow * gw + (inRow - 1) * gap;
        return {
          x: -rowW / 2 + c * (gw + gap) + gw / 2,
          y: top + r * (gh + gap) + gh / 2,
        };
      });

      ribbonRefs.current.forEach((el) => {
        el.style.width = `${rw}px`;
        el.style.height = `${rh}px`;
        el.style.margin = `${-rh / 2}px 0 0 ${-rw / 2}px`;
      });
      gridRefs.current.forEach((el) => {
        el.style.width = `${gw}px`;
        el.style.height = `${gh}px`;
        el.style.margin = `${-gh / 2}px 0 0 ${-gw / 2}px`;
      });
      L = { W, H, table, total: table[STEPS].s, spacing: rw * 1.03, fade: W * 0.15, slots };
    };

    // Ponto da fita a uma distância s do começo do caminho (busca binária na tabela)
    const at = (s) => {
      const { table } = L;
      let lo = 0;
      let hi = table.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (table[mid].s < s) lo = mid;
        else hi = mid;
      }
      const a = table[lo];
      const b = table[hi];
      const k = clamp((s - a.s) / (b.s - a.s || 1));
      return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) };
    };

    const set = (el, prop, value) => {
      if (el._v?.[prop] !== value) {
        el._v = { ...el._v, [prop]: value };
        el.style[prop] = value;
      }
    };

    const draw = () => {
      const { W, H } = L;

      // 1) Palavras: entram, depois se cruzam e saem pelo lado oposto
      const wIn = expoOut(span(t, WORDS_IN));
      // depois de entrar, seguem deslizando sem parar (começa bem devagar), cruzando a fita com calma
      const wOut = span(t, WORDS_OUT) ** 1.6;
      const topX = -W * (1 - wIn) + W * 1.1 * wOut;
      set(topWordRef.current, 'transform', `translate3d(${topX.toFixed(1)}px, 0, 0)`);
      set(bottomWordRef.current, 'transform', `translate3d(${(-topX).toFixed(1)}px, 0, 0)`);
      const sub = clamp((t - 0.6) / 0.8) * (1 - clamp((t - 5.6) / 1));
      set(subRef.current, 'opacity', sub.toFixed(2));

      // 2) Fita: cada tela segue o caminho, a uma distância fixa da tela da frente
      const u = span(t, RIBBON);
      const travel = (0.75 * u + 0.25 * sineInOut(u)) * (L.total + L.spacing * RIBBON_CARDS);
      for (let i = 0; i < RIBBON_CARDS; i++) {
        const el = ribbonRefs.current[i];
        const s = travel - i * L.spacing;
        if (u <= 0 || s <= 0 || s >= L.total) {
          set(el, 'visibility', 'hidden');
          continue;
        }
        const q = at(s);
        // direção do caminho neste ponto; a tela fica no plano dele, sempre de frente para quem vê
        const a = at(s - 6);
        const b = at(s + 6);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        if (dx < 0) {
          dx = -dx;
          dy = -dy;
          dz = -dz;
        }
        const len = Math.hypot(dx, dy, dz) || 1;
        const rotY = Math.atan2(-dz, dx) * DEG;
        const rotZ = Math.asin(clamp(dy / len, -1, 1)) * DEG;
        // aparece e some suavemente nas pontas do caminho
        const fade = Math.min(1, s / L.fade, (L.total - s) / L.fade);
        set(el, 'visibility', 'visible');
        set(el, 'opacity', fade.toFixed(2));
        set(
          el,
          'transform',
          `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, ${q.z.toFixed(1)}px) ` +
            `rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`,
        );
      }

      // 3) Grade: cada site cai de um lado, girando, e assenta no seu lugar
      for (let i = 0; i < n; i++) {
        const el = gridRefs.current[i];
        const g = clamp((t - GRID_START - i * GRID_STAGGER) / GRID_DUR);
        if (g <= 0) {
          set(el, 'visibility', 'hidden');
          continue;
        }
        const e = quartOut(g);
        const [fx, fy, fr] = GRID_FROM[i % GRID_FROM.length];
        const slot = L.slots[i];
        set(el, 'visibility', 'visible');
        set(
          el,
          'transform',
          `translate3d(${lerp(fx * W, slot.x, e).toFixed(1)}px, ${lerp(fy * H, slot.y, e).toFixed(1)}px, 0) ` +
            `rotateX(${(-14 * (1 - e)).toFixed(2)}deg) rotateY(${(fr * 2 * (1 - e)).toFixed(2)}deg) ` +
            `rotate(${(fr * (1 - e)).toFixed(2)}deg) scale(${lerp(1.15, 1, e).toFixed(3)})`,
        );
      }
    };

    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t = Math.min(END, t + dt);
      draw();
      if (t < END) frame = requestAnimationFrame(tick);
      else frame = 0;
    };
    const play = () => {
      if (!frame && t < END && visible) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Decodifica as imagens antes: assim a fita não engasga quando as telas aparecem
    win.querySelectorAll('img').forEach((img) => img.decode?.().catch(() => {}));

    measure();
    draw();
    const resizeObserver = new ResizeObserver(() => {
      measure();
      draw();
    });
    resizeObserver.observe(win);

    // Começa quando metade do palco está na tela; pausa se ele sair
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !started && entry.intersectionRatio >= 0.5) started = true;
        if (visible && started) play();
        else pause();
      },
      { threshold: [0, 0.5] },
    );
    observer.observe(win);

    return () => {
      pause();
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, [n]);

  const closeModal = useCallback(() => setOpenIndex(null), []);

  return (
    // Sem moldura: a animação acontece direto na página. O invólucro corta só nas laterais da
    // tela (a fita e as palavras entram e saem pelas bordas sem criar rolagem para os lados).
    <div className="web-showcase">
      <div className="container web-showcase-inner">
        <div ref={windowRef} className="webx-window">
          <div ref={sceneRef} className="webx-scene">
            <div className="webx-3d">
              <p className="webx-word webx-word--top" aria-hidden="true">
                <span ref={topWordRef}>Sites e aplicações</span>
              </p>
              <p className="webx-word webx-word--bottom" aria-hidden="true">
                <span ref={bottomWordRef}>Qualidade</span>
              </p>
              {/* "de", no meio das duas palavras: aparece e some com o texto */}
              <p ref={subRef} className="webx-sub" aria-hidden="true">
                de
              </p>

              {/* Fita (decorativa): as telas repetem os sites */}
              {Array.from({ length: RIBBON_CARDS }, (_, i) => (
                <span
                  key={i}
                  ref={(el) => (ribbonRefs.current[i] = el)}
                  className="webx-ribbon-card"
                  aria-hidden="true"
                >
                  <img src={WEB_PROJECTS[i % n].cover} alt="" draggable="false" />
                </span>
              ))}

              {/* Grade final: cada site é um botão que abre os detalhes */}
              {WEB_PROJECTS.map((p, i) => (
                <button
                  key={p.title}
                  type="button"
                  ref={(el) => (gridRefs.current[i] = el)}
                  className="webx-card"
                  onClick={() => setOpenIndex(i)}
                  aria-label={`Ver detalhes: ${p.title}`}
                >
                  <span className="webx-card-inner">
                    <img src={p.cover} alt="" draggable="false" />
                    <span className="webx-card-info">
                      <span className="webx-card-title">{p.title}</span>
                      <span className="webx-card-type">{p.type}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Texto embaixo da animação */}
        <p className="webx-caption">
          Conheça alguns dos sites que criamos
          <br />
          Clique em um projeto para ver os detalhes
        </p>
      </div>

      {openIndex !== null && (
        <WebProjectModal projects={WEB_PROJECTS} index={openIndex} onChange={setOpenIndex} onClose={closeModal} />
      )}
    </div>
  );
}

export default WebShowcase;
