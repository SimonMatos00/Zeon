import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import spriteWhite from '../assets/mascote.webp';
import spriteDark from '../assets/mascote-escuro.webp';
import branchWhite from '../assets/galho.webp';
import branchDark from '../assets/galho-escuro.webp';
import leafTipW from '../assets/galho-tip.webp';
import leafTipD from '../assets/galho-tip-escuro.webp';
import leafLowW from '../assets/galho-low.webp';
import leafLowD from '../assets/galho-low-escuro.webp';
import leafTopW from '../assets/galho-top.webp';
import leafTopD from '../assets/galho-top-escuro.webp';
import { SPRITE, BRANCH } from './mascotSprite.js';
import './MascotGuide.css';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

/*
 * Mascote (águia) que acompanha a rolagem:
 *  1. se forma pousada num galho à direita do "Sobre nós" (traços que vêm de longe e se encaixam);
 *  2. levanta voo do galho e desce em onda pela margem direita conforme a rolagem
 *     (bate as asas, plana, paira quando a rolagem para; deixa um rastro leve);
 *  3. passa por trás do carrossel "Quem está por trás da Zeon" (camadas reais: z-index);
 *  4. pousa em cima do título "Design Gráfico" e fica olhando para baixo, curiosa;
 *  5. no contato, entra voando pela esquerda e pousa no bloco da ideia (ou ao lado do "Fale agora").
 * Rolando de volta ao topo da seção, ela volta e pousa no galho.
 *
 * Todas as posições saem dos elementos reais da página (getBoundingClientRect + scroll),
 * recalculadas quando o conteúdo muda de tamanho, a janela muda ou o tema troca.
 * Só transform e opacity são animados; um único loop por quadro (gsap.ticker).
 * A águia olha para a ESQUERDA (todos os quadros do sprite); só no voo de entrada do contato
 * ela é espelhada para olhar para a direita, e desvira ao pousar.
 */

// ===== Configuração: ajuste o percurso aqui, sem mexer na lógica =====
// Cada ponto: { selector, anchor: '<x> <y>', x, y }
//   x do anchor: left | center | right | lane (a faixa livre à direita do texto)
//   y do anchor: top | center | bottom
//   x/y: deslocamento extra em px. O ponto marca onde ficam os PÉS do mascote.
export const MASCOT_CONFIG = {
  // largura do quadro da águia na tela: clamp(min, vw * fração, max). A águia pousada ocupa
  // ~70% dessa largura; voando, ~85%.
  size: {
    desktop: { min: 170, vw: 0.11, max: 190 },
    mobile: { min: 100, vw: 0.27, max: 110 },
  },
  // abaixo desta largura de tela não há margem à direita: só os pousos (sem galho nem descida)
  mobileBelow: 768,
  // elemento cujo lado direito limita a faixa de voo (o mascote nunca passa por cima dele)
  laneAfter: '#sobre-nos .about-us-text',
  laneGap: 40, // folga entre o texto e o mascote
  edgeGap: 20, // folga até a borda direita da tela

  // 1. galho onde ela se forma: preso à borda direita da tela, na altura do primeiro bloco
  branch: {
    selector: '#sobre-nos .about-us-text .about-us-block',
    // largura: clamp(min, vw * fração, max), limitada ao espaço livre à direita do texto
    width: { min: 280, vw: 0.3, max: 520 },
    y: 40, // deslocamento vertical do ponto de pouso em relação ao centro do bloco
    overhang: 24, // quanto da base passa da borda direita (fica escondido)
    leafSway: 3, // balanço das folhas (graus)
  },
  // 2–3. pontos de passagem da descida (de cima para baixo); o primeiro é o galho
  route: [
    { selector: '#sobre-nos .about-us-block--late', anchor: 'lane center', x: 0, y: 0 },
    { selector: '#sobre-nos .about-us-orbit', anchor: 'lane top', x: 0, y: -30 },
    { selector: '#sobre-nos .about-us-orbit', anchor: 'lane bottom', x: 0, y: 40 },
    { selector: '#sobre-nos .about-us-quote', anchor: 'lane center', x: 0, y: 0 },
  ],
  // 4. pouso em cima do título "Design Gráfico"
  // text: true = mede a linha do texto (os pés ficam em cima das letras, não da caixa do título)
  design: { selector: '#portfolio-design .portfolio-category-head h3', anchor: 'center top', text: true, x: 0, y: 6 },
  // 5. pouso no contato: logado (bloco da ideia) ou visitante (botão "Fale agora")
  contact: {
    section: '#contato',
    // scale: tamanho do mascote quando pousado ali (1 = normal)
    // selector pode ser uma lista: vale o primeiro que existir (depois de enviar, a caixa de texto
    // some e ele pousa no bloco de "Recebemos sua ideia")
    logged: { selector: ['#contato .idea-message', '#contato .idea'], anchor: 'right top', x: -130, y: 1, scale: 1 },
    // visitante (sem login): pousa em cima do título "Tem um projeto em mente?", perto do fim
    // (text: true = em cima das letras da primeira linha; x negativo = para dentro do título)
    visitor: { selector: '#contato h2', anchor: 'right top', text: true, x: -80, y: 6, scale: 1 },
    typing: '#contato-ideia', // enquanto a pessoa digita, ela inclina a cabeça como quem lê
    at: 0.7, // quando o topo da seção chega a 70% da altura da tela, ele entra
  },

  // onda da descida
  wave: { amplitude: 70, wavelength: 620 },
  // altura da tela (0 = topo, 1 = base) onde ele fica enquanto acompanha a rolagem
  follow: 0.42,
  // atraso suave ao seguir a rolagem, em segundos (parecido com scrub: 1)
  smooth: 0.8,

  // voo: escolha entre bater asas e planar pela física do movimento
  flight: {
    hoverBelow: 30, // px/s: abaixo disso ela paira batendo as asas devagar
    climb: 25, // px/s subindo: bate as asas
    accel: 500, // px/s² acelerando: bate as asas
    turn: 2.2, // rad/s mudando de direção: bate as asas
    flapFps: [9, 18], // quadros/s da batida (mín, máx), sobe com a velocidade
    fpsPerSpeed: 0.012,
    hoverFps: 6,
    bob: 3, // sobe e desce do corpo a cada batida (px)
    maxTilt: 26, // inclinação máxima (graus)
    takeoffFps: 12,
    landFps: 11,
  },

  // rastro na descida (canvas atrás da águia)
  trail: {
    life: 0.8, // segundos até sumir
    minSpeed: 70, // px/s: abaixo disso, sem rastro
    fullSpeed: 900, // px/s: rastro com a força máxima
    opacity: 0.55,
    width: 1.2,
  },

  // formação: traços que vêm de longe e se encaixam no contorno
  formation: {
    traces: 96,
    length: [10, 22], // comprimento de cada traço (px)
    spread: 1.2, // segundos entre o primeiro e o último traço partir
    travel: [0.85, 1.3], // duração da viagem de cada traço (mín, máx)
    distance: [0.45, 1.2], // distância de partida, em frações da maior medida da tela
    reveal: 0.9, // brilho + aparecer da águia depois que o contorno fecha
  },

  // sombra nos pés ao pousar (tamanhos em frações da largura da águia)
  shadow: {
    width: 0.42,
    height: 0.07,
    y: 1, // px para baixo do ponto dos pés
    opacity: 1, // força (a cor fica no CSS, por tema)
    reach: 1.4, // começa a aparecer a esta distância do pouso (em larguras da águia)
  },

  // clique na águia: explode em fagulhas e, depois de `back` segundos, surge de novo no mesmo lugar
  explosion: {
    back: 5, // segundos até voltar
    particles: 120,
    speed: [260, 900], // px/s das fagulhas
    life: [0.6, 1.1], // segundos até cada fagulha sumir
    gold: 0.35, // fração das fagulhas douradas
    goldRgb: '192,160,96',
  },

  // pousada: olha para baixo e, de vez em quando, mexe a cabeça
  idle: { every: [1.4, 3.6], hold: [0.6, 1.5] },

  durations: {
    contactFlight: 1.8, // voo de entrada no contato
    contactLeave: 0.9, // saída pela esquerda ao rolar de volta
  },
};

const C = MASCOT_CONFIG;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);
const rand = (a, b) => a + Math.random() * (b - a);
const CY = SPRITE.cycles;

function docRect(el) {
  const r = el.getBoundingClientRect();
  return { left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY, bottom: r.bottom + scrollY };
}

/** Ponto do percurso em coordenadas da página, ou null se o elemento não existir. */
function resolvePoint(pt, laneX) {
  const list = pt ? [].concat(pt.selector) : [];
  const el = list.map((s) => document.querySelector(s)).find(Boolean);
  if (!el) return null;
  let r = docRect(el);
  // text: true usa a caixa do texto em si (primeira linha), não a do elemento inteiro
  if (pt.text) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const line = range.getClientRects()[0];
    if (line) r = { left: line.left + scrollX, right: line.right + scrollX, top: line.top + scrollY, bottom: line.bottom + scrollY };
  }
  const [ax, ay] = pt.anchor.split(' ');
  const x = ax === 'left' ? r.left : ax === 'right' ? r.right : ax === 'lane' ? laneX : (r.left + r.right) / 2;
  const y = ay === 'top' ? r.top : ay === 'bottom' ? r.bottom : (r.top + r.bottom) / 2;
  return { x: x + (pt.x || 0), y: y + (pt.y || 0) };
}

function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const fn = () => setOn(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [query]);
  return on;
}

// Folha de quadros; as duas cores ficam juntas e o CSS mostra a do tema
function Strip({ refEl }) {
  return (
    <div ref={refEl} className="mascot-strip">
      <img className="mascot-sheet mascot-sheet--white" src={spriteWhite} alt="" draggable="false" />
      <img className="mascot-sheet mascot-sheet--dark" src={spriteDark} alt="" draggable="false" />
    </div>
  );
}

const LEAF_SRC = { tip: [leafTipW, leafTipD], low: [leafLowW, leafLowD], top: [leafTopW, leafTopD] };

export default function MascotGuide() {
  const wide = useMedia(`(min-width: ${C.mobileBelow}px)`);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const rootRef = useRef(null);
  const flipRef = useRef(null);
  const shadowRef = useRef(null);
  const bodyRef = useRef(null);
  const frameRef = useRef(null);
  const stripRef = useRef(null);
  const glowRef = useRef(null);
  const glowStripRef = useRef(null);
  const outlineRef = useRef(null);
  const branchRef = useRef(null);
  const swayRef = useRef(null);
  const trailRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const flipEl = flipRef.current;
    const shadowEl = shadowRef.current;
    const body = bodyRef.current;
    const frame = frameRef.current;
    const strips = [stripRef.current, glowStripRef.current];
    const outlineSvg = outlineRef.current;
    const branchEl = branchRef.current;
    const swayEl = swayRef.current;
    const canvas = trailRef.current;
    const html = document.documentElement;
    html.classList.add('has-mascot');

    // ----- estado -----
    const full = wide && !reduced; // percurso completo (desktop, com animação)
    const useBranch = wide; // no celular não há espaço para o galho
    const pos = { x: -9999, y: 0 }; // pés do mascote, coordenadas da página
    const proxy = { x: 0, y: 0 }; // posição quando um tween comanda (voo do contato)
    const vel = { x: 0, y: 0, speed: 0, accel: 0, heading: 0, turn: 0 };
    const facing = { v: 1 }; // 1 = olhando para a esquerda; -1 = espelhada (direita)
    const idleRot = { v: 0 }; // inclinação extra da cabeça/corpo quando pousada
    let dims = { W: 180, H: 115, k: 0.5, AX: 90, AY: 110 };
    let geo = null; // geometria calculada a partir dos elementos
    let mode = 'hidden'; // hidden | forming | follow | contact
    let scripted = false; // true: posição vem do proxy (tween), não da rolagem
    let formed = false;
    let perchedAt = null; // 'branch' | 'design' | 'contact' | null (voando)
    let rot = 0;
    let bobY = 0;
    let scale = 1;
    let scaleTarget = 1;
    // anim.kind: perch | takeoff | fly | landing
    let anim = { kind: 'perch', t0: 0 };
    const flight = { cycle: 'flap', phase: 0, want: 'flap', wantT: 0 };
    const idle = { next: 0, until: 0, frame: null };
    let lastFrame = -1;
    let lastT = '';
    let lastFlip = '';
    let breathe = null;
    let contactTween = null;
    let inContact = false;
    let designShown = false;
    let formation = null;
    let formTarget = null; // onde ela se forma (galho, ou o lugar onde explodiu)
    const xf = { x: 0, y: 0, rot: 0, scale: 1 }; // transformação atual da águia
    // explosão ao clicar: fagulhas e onda no canvas; volta depois de alguns segundos
    const blast = { active: false, timer: 0, parts: [], ring: null };
    const tweens = []; // tweens contínuos (folhas) para limpar no fim

    // ----- tamanho (vem da largura da tela) -----
    const applyDims = () => {
      const vw = html.clientWidth;
      const s = wide ? C.size.desktop : C.size.mobile;
      const W = Math.round(clamp(vw * s.vw, s.min, s.max));
      const k = W / SPRITE.frameW;
      const H = SPRITE.frameH * k;
      dims = { W, H, k, AX: SPRITE.anchorX * k, AY: SPRITE.anchorY * k };
      root.style.width = `${W}px`;
      root.style.height = `${H}px`;
      if (shadowEl) {
        shadowEl.style.width = `${W * C.shadow.width}px`;
        shadowEl.style.height = `${W * C.shadow.height}px`;
      }
      root.style.transformOrigin = `${dims.AX}px ${dims.AY * 0.55}px`;
      flipEl.style.transformOrigin = `${dims.AX}px 0px`;
      body.style.transformOrigin = `${dims.AX}px ${dims.AY}px`;
      strips.forEach((st) => {
        st.style.width = `${W * SPRITE.cols}px`;
        st.style.height = `${H * SPRITE.rows}px`;
      });
      outlineSvg.setAttribute('width', W);
      outlineSvg.setAttribute('height', H);
      lastFrame = -1;
    };

    const setFrame = (f) => {
      if (f === lastFrame) return;
      lastFrame = f;
      const col = f % SPRITE.cols;
      const row = Math.floor(f / SPRITE.cols);
      const t = `translate3d(${-col * dims.W}px,${-row * dims.H}px,0)`;
      strips.forEach((st) => (st.style.transform = t));
    };

    // respiração quando parado (escala mínima a partir dos pés)
    const startBreathing = () => {
      breathe?.kill();
      if (reduced) return;
      breathe = gsap.to(body, { scaleY: 1.025, scaleX: 0.99, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    };
    const stopBreathing = () => {
      breathe?.kill();
      breathe = null;
      gsap.to(body, { scaleX: 1, scaleY: 1, duration: 0.2, overwrite: 'auto' });
    };

    // ----- galho -----
    let branchGeo = null;
    const kickBranch = (deg) => {
      if (!useBranch || reduced) return;
      gsap.fromTo(swayEl, { rotation: deg }, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, 0.28)', overwrite: true });
    };
    // o galho balança; a águia pousada nele acompanha (rotação em torno da base)
    const branchOffsetY = () => {
      if (!branchGeo || perchedAt !== 'branch') return 0;
      const r = (gsap.getProperty(swayEl, 'rotation') * Math.PI) / 180;
      return (branchGeo.perch.x - branchGeo.base.x) * Math.sin(r);
    };

    // ----- geometria -----
    const contactTarget = () => {
      const l = resolvePoint(C.contact.logged);
      if (l) return { ...l, scale: C.contact.logged.scale ?? 1 };
      const v = resolvePoint(C.contact.visitor);
      return v && { ...v, scale: C.contact.visitor.scale ?? 1 };
    };

    const measure = () => {
      applyDims();
      const { W, AX } = dims;
      const vw = html.clientWidth;
      const vh = window.innerHeight;
      const g = { vw, vh, design: resolvePoint(C.design), contact: contactTarget() };
      const sec = document.querySelector(C.contact.section);
      g.contactTop = sec ? docRect(sec).top : null;
      const textEl = document.querySelector(C.laneAfter);
      const textRight = textEl ? docRect(textEl).right : vw * 0.6;

      // galho: base na borda direita, pontas para o texto, sem cobrir o texto
      const bEl = document.querySelector(C.branch.selector);
      branchGeo = null;
      if (useBranch && bEl) {
        const r = docRect(bEl);
        const bw = C.branch.width;
        const free = vw + C.branch.overhang - (textRight + C.laneGap * 0.5);
        const w = Math.min(clamp(vw * bw.vw, bw.min, bw.max), free);
        const h = w / BRANCH.aspect;
        const left = vw + C.branch.overhang - w;
        const perchY = (r.top + r.bottom) / 2 + C.branch.y;
        const top = perchY - BRANCH.perch.y * h;
        branchGeo = {
          w,
          h,
          left,
          top,
          perch: { x: left + BRANCH.perch.x * w, y: perchY },
          base: { x: left + BRANCH.base.x * w, y: top + h },
        };
        branchEl.style.width = `${w}px`;
        branchEl.style.height = `${h}px`;
        branchEl.style.transform = `translate3d(${left}px,${top}px,0)`;
        g.startTop = r.top;
      }

      if (full) {
        const left = textRight + C.laneGap + AX; // pés: metade do desenho fica de cada lado
        const right = vw - C.edgeGap - (W - AX);
        const laneX = (left + right) / 2;
        const half = (right - left) / 2;
        g.lane = { x: laneX, half };
        g.amp = clamp(C.wave.amplitude, 0, Math.max(half, 0));
        const pts = C.route.map((p) => resolvePoint(p, laneX)).filter(Boolean);
        if (branchGeo) pts.unshift(branchGeo.perch);
        if (g.design) pts.push(g.design);
        pts.sort((a, b) => a.y - b.y);
        g.pts = pts;
        g.ok = half > -W * 0.25 && pts.length >= 2 && !!g.design && !!branchGeo;
        if (g.ok) {
          g.y0 = pts[0].y;
          g.yEnd = pts[pts.length - 1].y;
        }
      }
      return g;
    };

    // x da descida para uma altura y: liga os pontos com curvas suaves e soma a onda
    const pathX = (y) => {
      const { pts, amp, y0, yEnd } = geo;
      let i = 0;
      while (i < pts.length - 2 && y > pts[i + 1].y) i++;
      const a = pts[i];
      const b = pts[i + 1];
      const t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 1;
      const base = lerp(a.x, b.x, smoothstep(t));
      // a onda some perto da partida e do pouso
      const env = smoothstep(clamp((y - y0) / 220, 0, 1)) * smoothstep(clamp((yEnd - y) / 420, 0, 1));
      return base + Math.sin(((y - y0) / C.wave.wavelength) * Math.PI * 2) * amp * env;
    };

    const followTarget = () => {
      if (!geo) return null;
      if (!full) {
        // movimento reduzido no desktop: parada no galho até chegar perto do "Design Gráfico"
        if (useBranch && branchGeo && geo.design && scrollY + geo.vh * 0.5 < (branchGeo.perch.y + geo.design.y) / 2) {
          return { ...branchGeo.perch, at: 'branch' };
        }
        return geo.design && { ...geo.design, at: 'design' };
      }
      if (!geo.ok) return null;
      const y = clamp(scrollY + geo.vh * C.follow, geo.y0, geo.yEnd);
      const atStart = y <= geo.y0 + 0.5;
      const atEnd = y >= geo.yEnd - 0.5;
      return { x: pathX(y), y, atStart, atEnd, at: atStart ? 'branch' : atEnd ? 'design' : null };
    };

    // ----- ciclos de animação -----
    const play = (kind) => {
      anim = { kind, t0: performance.now() };
      if (kind === 'takeoff') {
        stopBreathing();
        idle.frame = null;
        gsap.to(idleRot, { v: 0, duration: 0.2, overwrite: true });
        // agacha e dá impulso
        gsap.fromTo(body, { scaleY: 0.86, scaleX: 1.08 }, { scaleY: 1, scaleX: 1, duration: 0.35, ease: 'back.out(3)', overwrite: 'auto' });
        if (perchedAt === 'branch') kickBranch(2.2); // perdeu o peso: o galho sobe e balança
        perchedAt = null;
      }
      if (kind === 'fly') {
        flight.cycle = 'flap';
        flight.phase = 0;
      }
    };

    const touchDown = (at) => {
      perchedAt = at;
      anim = { kind: 'perch', t0: performance.now() };
      // chegou espelhada (voo do contato): vira para a esquerda enquanto recolhe as asas
      if (facing.v < 1) gsap.to(facing, { v: 1, duration: 0.4, ease: 'sine.inOut', overwrite: true });
      idle.next = performance.now() + rand(...C.idle.every) * 1000;
      idle.frame = null;
      if (at === 'branch') kickBranch(-1.8); // peso chegando: o galho desce e volta
      if (reduced) return;
      gsap.fromTo(
        body,
        { scaleY: 0.84, scaleX: 1.12 },
        { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto', onComplete: startBreathing },
      );
    };

    // pousada: olha para baixo e, em tempos aleatórios, mexe a cabeça
    const idleFrame = (now) => {
      if (reduced) return SPRITE.perch;
      if (idle.frame !== null && now > idle.until) {
        idle.frame = null;
        gsap.to(idleRot, { v: 0, duration: 0.5, ease: 'sine.inOut', overwrite: true });
        idle.next = now + rand(...C.idle.every) * 1000;
      }
      if (idle.frame === null && now > idle.next) {
        const r = Math.random();
        if (r < 0.55) {
          // abaixa / vira a cabeça, curiosa
          const looks = CY.perchLookDown.slice(1);
          idle.frame = looks[Math.floor(Math.random() * looks.length)];
          gsap.to(idleRot, { v: rand(-3.5, 2), duration: 0.45, ease: 'sine.inOut', overwrite: true });
        } else if (r < 0.8) {
          // olhadela para o lado
          idle.frame = CY.glance[0];
        } else {
          // só inclina o corpo, sem trocar de quadro
          idle.frame = SPRITE.perch;
          gsap.to(idleRot, { v: rand(-4, 4), duration: 0.5, ease: 'sine.inOut', overwrite: true });
        }
        idle.until = now + rand(...C.idle.hold) * 1000;
      }
      return idle.frame ?? SPRITE.perch;
    };

    // enquanto a pessoa digita a ideia, ela inclina a cabeça como quem lê
    const onTyping = (e) => {
      if (reduced || perchedAt !== 'contact' || !e.target.matches?.(C.contact.typing)) return;
      const now = performance.now();
      idle.frame = CY.perchLookDown[CY.perchLookDown.length - 1];
      idle.until = now + 1400;
      gsap.to(idleRot, { v: -4, duration: 0.4, ease: 'sine.out', overwrite: true });
    };

    // voo: bate as asas ou plana conforme o movimento; paira quando para
    const flyFrame = (dt, now) => {
      const F = C.flight;
      const n = CY.flap.length;
      const P = 2 * n - 2; // vai e volta
      const sp = vel.speed;
      let want;
      if (scripted) want = 'flap';
      else if (sp < F.hoverBelow) want = 'hover';
      else if (vel.y < -F.climb || vel.accel > F.accel || Math.abs(vel.turn) > F.turn) want = 'flap';
      else if (vel.y > F.climb) want = 'glide';
      else want = 'flap';
      // histerese: só troca de ideia depois de ~0,12 s pedindo a mesma coisa
      if (want !== flight.want) {
        flight.want = want;
        flight.wantT = 0;
      } else flight.wantT += dt;
      const settled = flight.wantT > 0.12;

      if (flight.cycle === 'glide') {
        if (settled && flight.want !== 'glide') {
          flight.cycle = 'flap';
          flight.phase = n - 1; // recomeça das asas niveladas, subindo
        } else {
          bobY = lerp(bobY, 0, 1 - Math.exp(-dt / 0.2));
          // pequenos ajustes de asa enquanto plana
          const g = CY.glide;
          return g[Math.round(((Math.sin(now / 650) + 1) / 2) * (g.length - 1))];
        }
      }
      const fps = flight.want === 'hover' ? F.hoverFps : clamp(F.flapFps[0] + sp * F.fpsPerSpeed, F.flapFps[0], F.flapFps[1]);
      const prevStep = Math.floor(flight.phase);
      flight.phase = (flight.phase + fps * dt) % P;
      const step = Math.floor(flight.phase);
      // terminou a batida (asas niveladas): pode passar a planar
      if (settled && flight.want === 'glide' && prevStep < n - 1 && step >= n - 1) {
        flight.cycle = 'glide';
        return CY.flap[n - 1];
      }
      bobY = Math.sin((flight.phase / P) * Math.PI * 2) * F.bob * (dims.W / 180);
      return CY.flap[step < n ? step : P - step];
    };

    // ----- rastro -----
    const trail = { emitters: [[], []], smooth: [null, null], drawn: false, alive: false };
    let ctx2d = null;
    let dpr = 1;
    const sizeCanvas = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      ctx2d = canvas.getContext('2d');
      trail.drawn = true;
    };

    // ponto do quadro (px do sprite) -> coordenadas da página, com espelho, rotação e escala
    const toPage = (px, py) => {
      const { k, AX, AY } = dims;
      let lx = (px - SPRITE.anchorX) * k * facing.v + AX; // espelho em torno dos pés
      let ly = py * k;
      const ox = AX;
      const oy = AY * 0.55;
      const r = ((rot + idleRot.v) * Math.PI) / 180;
      lx = (lx - ox) * scale;
      ly = (ly - oy) * scale;
      const x = lx * Math.cos(r) - ly * Math.sin(r) + ox;
      const y = lx * Math.sin(r) + ly * Math.cos(r) + oy;
      return { x: pos.x - AX + x, y: pos.y - AY + y + bobY };
    };

    const updateTrail = (now, flying) => {
      if (!ctx2d || reduced) return;
      const T = C.trail;
      const life = T.life * 1000;
      const strength = flying ? clamp((vel.speed - T.minSpeed) / (T.fullSpeed - T.minSpeed), 0, 1) : 0;
      if (strength > 0.01 && lastFrame >= 0) {
        const pts = SPRITE.trail[lastFrame];
        [pts.wing, pts.tail].forEach((p, i) => {
          const q = toPage(p[0], p[1]);
          // suaviza o ponto de saída (a ponta da asa pula de quadro para quadro)
          const s = trail.smooth[i];
          const sm = s ? { x: lerp(s.x, q.x, 0.35), y: lerp(s.y, q.y, 0.35) } : q;
          trail.smooth[i] = sm;
          trail.emitters[i].push({ x: sm.x, y: sm.y, t: now, a: strength });
        });
      } else trail.smooth = [null, null];
      trail.alive = false;
      trail.emitters.forEach((list) => {
        while (list.length && now - list[0].t > life) list.shift();
        if (list.length) trail.alive = true;
      });
    };

    // um só canvas para o rastro e os traços da formação (bem mais leve que um SVG de tela cheia)
    const drawCanvas = (now, dt = 0) => {
      if (!ctx2d) return;
      const hasForm = formation && formation.fade.v > 0.01;
      const hasBlast = blast.parts.length > 0 || !!blast.ring;
      if (!trail.alive && !hasForm && !hasBlast) {
        if (trail.drawn) {
          ctx2d.setTransform(1, 0, 0, 1, 0, 0);
          ctx2d.clearRect(0, 0, canvas.width, canvas.height);
          trail.drawn = false;
        }
        return;
      }
      const rgb = html.getAttribute('data-theme') === 'light' ? '28,28,28' : '242,234,216';
      ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      ctx2d.lineCap = 'round';
      if (trail.alive) {
        const T = C.trail;
        const life = T.life * 1000;
        // rastro em coordenadas da página: acompanha a rolagem
        ctx2d.setTransform(dpr, 0, 0, dpr, -scrollX * dpr, -scrollY * dpr);
        ctx2d.lineWidth = T.width;
        trail.emitters.forEach((list) => {
          for (let i = 1; i < list.length; i++) {
            const a = list[i - 1];
            const b = list[i];
            if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 90) continue; // salto: não liga
            const al = Math.min(a.a, b.a) * (1 - (now - b.t) / life) * T.opacity;
            if (al < 0.01) continue;
            ctx2d.strokeStyle = `rgba(${rgb},${al.toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.moveTo(a.x, a.y);
            ctx2d.lineTo(b.x, b.y);
            ctx2d.stroke();
          }
        });
      }
      if (hasForm) {
        // traços da formação em coordenadas da tela
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.lineWidth = 1.7;
        for (const tr of formation.traces) {
          const al = tr.alpha * formation.fade.v;
          if (al < 0.01) continue;
          const hx = (Math.cos(tr.a) * tr.len) / 2;
          const hy = (Math.sin(tr.a) * tr.len) / 2;
          ctx2d.strokeStyle = `rgba(${rgb},${al.toFixed(3)})`;
          ctx2d.beginPath();
          ctx2d.moveTo(tr.x - hx, tr.y - hy);
          ctx2d.lineTo(tr.x + hx, tr.y + hy);
          ctx2d.stroke();
        }
      }
      if (hasBlast) drawBlast(now, dt, rgb);
      trail.drawn = true;
    };

    // ----- desenho a cada quadro -----
    // ponto onde ela está pousando agora (rolagem ou contato)
    const landTarget = () => (scripted ? geo?.contact && { ...geo.contact, at: 'contact' } : followTarget());

    const render = (now, dt) => {
      if (!geo) return;
      if (mode === 'exploded') {
        updateTrail(now, false);
        return;
      }
      let tx;
      let ty;
      if (scripted) {
        tx = proxy.x;
        ty = proxy.y;
      } else if (mode === 'follow' || mode === 'forming') {
        const t = mode === 'follow' ? followTarget() : formTarget?.();
        if (!t) return;
        tx = t.x;
        ty = t.y;
      } else return;

      const prevX = pos.x;
      const prevY = pos.y;
      if (pos.x === -9999 || scripted || reduced || !full || mode === 'forming') {
        pos.x = tx;
        pos.y = ty;
      } else {
        // no pouso ela chega mais decidida (sem ficar "flutuando" perto do lugar)
        const f = 1 - Math.exp(-dt / (anim.kind === 'landing' ? C.smooth * 0.35 : C.smooth));
        pos.x += (tx - pos.x) * f;
        pos.y += (ty - pos.y) * f;
      }

      // velocidade, aceleração e curva (suavizadas), para escolher o ciclo e inclinar
      if (dt > 0 && prevX !== -9999) {
        const ivx = (pos.x - prevX) / dt;
        const ivy = (pos.y - prevY) / dt;
        const a = 1 - Math.exp(-dt / 0.12);
        vel.x += (ivx - vel.x) * a;
        vel.y += (ivy - vel.y) * a;
        const sp = Math.hypot(vel.x, vel.y);
        vel.accel += ((sp - vel.speed) / dt - vel.accel) * a;
        vel.speed = sp;
        if (sp > 40) {
          const h = Math.atan2(vel.y, vel.x);
          let dh = h - vel.heading;
          dh = Math.atan2(Math.sin(dh), Math.cos(dh));
          vel.turn += (dh / dt - vel.turn) * a;
          vel.heading = h;
        } else vel.turn *= 1 - a;
      }

      // pousar / decolar no percurso da rolagem
      if (mode === 'follow' && !scripted && full && geo.ok) {
        const t = followTarget();
        const dist = Math.hypot(t.x - pos.x, t.y - pos.y);
        if (anim.kind === 'fly' && t.at && dist < dims.W * 0.9) play('landing');
        else if ((anim.kind === 'perch' || anim.kind === 'landing') && !t.at && dist > 6) play('takeoff');
        else if (anim.kind === 'perch' && t.at && t.at !== perchedAt) play('takeoff');
      }

      // quadro do sprite
      const el = (now - anim.t0) / 1000;
      let f = SPRITE.perch;
      const F = C.flight;
      if (anim.kind === 'perch') f = idleFrame(now);
      else if (anim.kind === 'takeoff') {
        const s = Math.floor(el * F.takeoffFps);
        if (s >= CY.takeoff.length) {
          play('fly');
          f = CY.flap[0];
        } else f = CY.takeoff[s];
      } else if (anim.kind === 'landing') {
        // os quadros do pouso acompanham a DISTÂNCIA até o lugar (não um relógio fixo):
        // freia com as asas abertas enquanto se aproxima e só toca quando os pés chegam
        const lt = landTarget();
        const d = lt ? Math.hypot(lt.x - pos.x, lt.y - pos.y) : 0;
        const n = CY.landing.length - 1; // último quadro = tocando o chão
        if (!anim.d0) anim.d0 = Math.max(d, 1);
        if (!anim.touch && (d < 4 || el > 3)) {
          anim.touch = now;
          if (lt) {
            pos.x = lt.x;
            pos.y = lt.y;
          }
        }
        if (anim.touch) {
          f = CY.landing[n];
          if (now - anim.touch > 110) {
            touchDown(lt?.at || 'design');
            f = SPRITE.perch;
          }
        } else f = CY.landing[Math.min(n - 1, Math.floor((1 - clamp(d / anim.d0, 0, 1)) * n))];
      } else f = flyFrame(dt, now);
      setFrame(f);
      if (anim.kind !== 'fly') bobY = lerp(bobY, 0, 1 - Math.exp(-dt / 0.15));

      // inclinação: nariz para baixo ao descer, para cima ao subir, e inclina nas curvas
      const flying = anim.kind === 'fly' || anim.kind === 'takeoff';
      let target = 0;
      if (flying && !reduced) {
        const bank = clamp(vel.turn * 6, -10, 10);
        target = clamp((-vel.y * 0.028 + bank) * facing.v, -F.maxTilt, F.maxTilt);
        if (flight.want === 'hover') target *= 0.3;
      }
      rot += (target - rot) * (1 - Math.exp(-dt / 0.22));

      scale += (scaleTarget - scale) * (1 - Math.exp(-dt / 0.25));
      // a escala parte do centro do corpo; compensa para os pés ficarem no ponto certo
      const { AX, AY } = dims;
      const fy = AY * 0.45 * (1 - scale);
      const by = bobY + branchOffsetY();
      // guarda a transformação atual (usada para saber se o clique acertou a águia)
      xf.x = pos.x - AX;
      xf.y = pos.y - AY + fy + by;
      xf.rot = rot + idleRot.v;
      xf.scale = scale;
      const tr = `translate3d(${xf.x.toFixed(1)}px,${xf.y.toFixed(1)}px,0) rotate(${xf.rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      if (tr !== lastT) {
        root.style.transform = tr;
        lastT = tr;
      }
      const fl = `scaleX(${facing.v.toFixed(3)})`;
      if (fl !== lastFlip) {
        flipEl.style.transform = fl;
        lastFlip = fl;
      }
      updateShadow(now, el);
      updateTrail(now, flying && mode !== 'forming');
    };

    // sombra nos pés: fica no "chão" (não gira com a águia). Aparece e cresce enquanto ela desce
    // para pousar, fica inteira com ela pousada e some ao decolar.
    let ground = null;
    let lastShadow = '';
    const updateShadow = (now, el) => {
      if (!shadowEl) return;
      let gx = 0;
      let gy = 0;
      let vis = 0;
      if (anim.kind === 'perch') {
        gx = pos.x;
        gy = pos.y + branchOffsetY();
        vis = 1;
        ground = { x: gx, y: gy };
      } else if (anim.kind === 'landing') {
        const lt = landTarget();
        if (lt) {
          gx = lt.x;
          gy = lt.y;
          const d = Math.hypot(lt.x - pos.x, lt.y - pos.y);
          vis = anim.touch ? 1 : clamp(1 - d / (dims.W * C.shadow.reach), 0, 1) ** 1.4;
          ground = { x: gx, y: gy };
        }
      } else if (anim.kind === 'takeoff' && ground) {
        gx = ground.x;
        gy = ground.y;
        vis = clamp(1 - el / 0.35, 0, 1);
      }
      // some junto com a águia (formação, explosão, fade do celular)
      vis *= Number(gsap.getProperty(root, 'opacity')) * Number(gsap.getProperty(frame, 'opacity'));
      const sw = dims.W * C.shadow.width;
      const sh = dims.W * C.shadow.height;
      const s = 0.45 + 0.55 * vis;
      const t = vis < 0.01
        ? 'o0'
        : `translate3d(${(gx - sw / 2).toFixed(1)}px,${(gy - sh / 2 + C.shadow.y).toFixed(1)}px,0) scale(${s.toFixed(3)})|${(vis * C.shadow.opacity).toFixed(3)}`;
      if (t === lastShadow) return;
      lastShadow = t;
      if (t === 'o0') {
        shadowEl.style.opacity = '0';
        return;
      }
      const [tr, op] = t.split('|');
      shadowEl.style.transform = tr;
      shadowEl.style.opacity = op;
    };

    // ----- formação: traços que vêm de longe e se encaixam no contorno -----
    const outlinePaths = [...outlineSvg.querySelectorAll('.mascot-outline-path')];

    const form = () => {
      if (mode !== 'hidden') return;
      geo = measure();
      const start = geo?.ok ? branchGeo?.perch : null;
      if (!start) return;
      gsap.to(branchEl, { autoAlpha: 1, duration: 0.8 });
      // já passou da partida (ex.: pulou pelo menu): aparece direto, sem formação
      if (start.y < scrollY + 40) {
        mode = 'follow';
        formed = true;
        perchedAt = 'branch';
        anim = { kind: 'perch', t0: performance.now() };
        gsap.to(root, { opacity: 1, duration: 0.5 });
        return;
      }
      perchedAt = 'branch';
      startFormation(
        () => branchGeo?.perch,
        () => {
          mode = 'follow';
          formed = true;
        },
      );
    };

    // forma a águia (traços que vêm de longe) no ponto dado; onDone ao terminar
    const startFormation = (getTarget, onDone) => {
      mode = 'forming';
      formTarget = getTarget;
      pos.x = -9999;
      anim = { kind: 'perch', t0: performance.now() };
      idle.next = Infinity;
      idle.frame = null;
      facing.v = 1;
      rot = 0;
      render(performance.now(), 0);
      const finish = () => {
        formation = null;
        idle.next = performance.now() + 1200;
        startBreathing();
        onDone();
      };
      // movimento reduzido: só aparece (sem traços)
      if (reduced) {
        gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.5, onComplete: finish });
        gsap.set(frame, { opacity: 1 });
        return;
      }
      gsap.set(root, { opacity: 1 });
      gsap.set(frame, { opacity: 0 });
      gsap.set(outlineSvg, { opacity: 1 });

      // pontos-alvo ao longo do contorno: vêm prontos do mascotSprite.js (medir o SVG aqui travava)
      const lens = SPRITE.outlineLens;
      outlinePaths.forEach((p, i) => {
        p.style.strokeDasharray = `${lens[i]} ${lens[i]}`;
        p.style.strokeDashoffset = String(lens[i]);
      });
      const Fm = C.formation;
      const N = Fm.traces;
      const span = Math.max(innerWidth, innerHeight);
      const ctm0 = outlineSvg.getScreenCTM();
      const OP = SPRITE.outlinePoints;
      const traces = Array.from({ length: N }, (_, i) => {
        const [px, py, tan] = OP[Math.floor(((i + Math.random() * 0.8) / N) * OP.length) % OP.length];
        const p = { x: px, y: py };
        // partida longe, espalhada pela tela (algumas de fora dela)
        const scr = new DOMPoint(p.x, p.y).matrixTransform(ctm0);
        const ang = Math.random() * Math.PI * 2;
        const d = rand(...Fm.distance) * span;
        const sx = scr.x + Math.cos(ang) * d;
        const sy = scr.y + Math.sin(ang) * d;
        // curva levemente diferente para cada um
        const bend = rand(-0.35, 0.35) * d;
        return {
          len0: rand(...Fm.length),
          len: 0,
          x: 0,
          y: 0,
          a: 0,
          alpha: 0,
          p,
          tan,
          sx,
          sy,
          bx: -Math.sin(ang) * bend,
          by: Math.cos(ang) * bend,
          delay: (i / N) * Fm.spread + rand(0, 0.15),
          dur: rand(...Fm.travel),
          done: false,
        };
      });
      formation = { t0: performance.now(), traces, lens, revealed: false, fade: { v: 1 }, onDone: finish };
    };

    const updateFormation = (now) => {
      if (!formation) return;
      const t = (now - formation.t0) / 1000;
      const ctm = outlineSvg.getScreenCTM();
      if (!ctm) return;
      const scaleK = Math.hypot(ctm.a, ctm.b);
      let arrived = 0;
      for (const tr of formation.traces) {
        const e = clamp((t - tr.delay) / tr.dur, 0, 1);
        const end = new DOMPoint(tr.p.x, tr.p.y).matrixTransform(ctm);
        if (e <= 0) {
          tr.alpha = 0;
          continue;
        }
        const u = e ** 2.2; // acelera no fim
        // curva quadrática: partida -> controle (meio, desviado) -> ponto do contorno
        const cx = (tr.sx + end.x) / 2 + tr.bx;
        const cy = (tr.sy + end.y) / 2 + tr.by;
        const x = (1 - u) * (1 - u) * tr.sx + 2 * (1 - u) * u * cx + u * u * end.x;
        const y = (1 - u) * (1 - u) * tr.sy + 2 * (1 - u) * u * cy + u * u * end.y;
        const dx = 2 * (1 - u) * (cx - tr.sx) + 2 * u * (end.x - cx);
        const dy = 2 * (1 - u) * (cy - tr.sy) + 2 * u * (end.y - cy);
        let a = Math.atan2(dy, dx);
        // nos últimos 20%, gira para ficar alinhado com o contorno
        const fit = smoothstep(clamp((e - 0.8) / 0.2, 0, 1));
        let da = tr.tan - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        a += da * fit;
        tr.x = x;
        tr.y = y;
        tr.a = a;
        tr.len = tr.len0 * lerp(1, scaleK * 0.9, fit); // encolhe para a escala do contorno
        tr.alpha = Math.min(1, e * 6) * 0.95;
        if (e >= 1) arrived++;
      }
      // o contorno se completa conforme os traços chegam
      const frac = smoothstep(arrived / formation.traces.length);
      outlinePaths.forEach((p, i) => {
        p.style.strokeDashoffset = String(formation.lens[i] * (1 - frac));
      });
      if (arrived === formation.traces.length && !formation.revealed) {
        formation.revealed = true;
        const R = C.formation.reveal;
        const done = formation.onDone;
        const tl = gsap.timeline({ onComplete: done });
        // brilho rápido no contorno, a águia aparece por dentro e os traços se dissolvem
        tl.to(outlinePaths, { strokeWidth: 2.2, duration: R * 0.2, yoyo: true, repeat: 1 }, 0);
        tl.fromTo(glowRef.current, { autoAlpha: 0 }, { autoAlpha: 0.9, duration: R * 0.25, yoyo: true, repeat: 1 }, R * 0.1);
        tl.to(frame, { opacity: 1, duration: R * 0.55, ease: 'power1.out' }, R * 0.25);
        tl.to(outlineSvg, { opacity: 0, duration: R * 0.5 }, R * 0.5);
        tl.to(formation.fade, { v: 0, duration: R * 0.5 }, R * 0.4);
      }
    };

    // ----- clique: explosão e volta -----
    // mapa de transparência do sprite, para o clique só contar em cima do desenho (não da caixa)
    let alphaMap = null;
    {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth;
        cv.height = img.naturalHeight;
        const c2 = cv.getContext('2d', { willReadFrequently: true });
        c2.drawImage(img, 0, 0);
        const data = c2.getImageData(0, 0, cv.width, cv.height).data;
        const a = new Uint8Array(cv.width * cv.height);
        for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3];
        alphaMap = { w: cv.width, h: cv.height, a, sx: cv.width / (SPRITE.frameW * SPRITE.cols) };
      };
      img.src = spriteWhite;
    }

    // o ponto da tela (clientX/Y) está em cima da águia?
    const hitBird = (cx, cy) => {
      if (!alphaMap || blast.active || lastFrame < 0) return false;
      if (mode !== 'follow' && mode !== 'contact') return false;
      if (Number(getComputedStyle(root).opacity) < 0.5 || Math.abs(facing.v) < 0.2) return false;
      const { AX, AY, k } = dims;
      const ox = AX;
      const oy = AY * 0.55;
      // desfaz translate -> rotate -> scale (em torno de O) e o espelho
      let lx = cx + scrollX - xf.x - ox;
      let ly = cy + scrollY - xf.y - oy;
      const r = (-xf.rot * Math.PI) / 180;
      [lx, ly] = [lx * Math.cos(r) - ly * Math.sin(r), lx * Math.sin(r) + ly * Math.cos(r)];
      lx = lx / xf.scale + ox;
      ly = ly / xf.scale + oy;
      lx = AX + (lx - AX) / facing.v;
      const fx = lx / k;
      const fy = ly / k;
      if (fx < 0 || fy < 0 || fx >= SPRITE.frameW || fy >= SPRITE.frameH) return false;
      const col = lastFrame % SPRITE.cols;
      const row = Math.floor(lastFrame / SPRITE.cols);
      const s = alphaMap.sx;
      const px = Math.round((col * SPRITE.frameW + fx) * s);
      const py = Math.round((row * SPRITE.frameH + fy) * s);
      // tolerância de alguns pixels em volta (asas e pés são finos)
      for (let dy = -4; dy <= 4; dy += 2) {
        for (let dx = -4; dx <= 4; dx += 2) {
          const x = px + dx;
          const y = py + dy;
          if (x >= 0 && y >= 0 && x < alphaMap.w && y < alphaMap.h && alphaMap.a[y * alphaMap.w + x] > 40) return true;
        }
      }
      return false;
    };

    const explode = () => {
      const E = C.explosion;
      const wasContact = inContact;
      const at = perchedAt;
      // de onde ela vai voltar: o mesmo lugar (se estava pousada, o mesmo pouso, que acompanha a página)
      let getBack;
      if (wasContact) {
        const p = { x: pos.x, y: pos.y };
        getBack = () => (at === 'contact' ? geo?.contact || p : p);
      } else if (at === 'design') getBack = () => geo?.design;
      else if (at === 'branch') getBack = () => branchGeo?.perch;
      else {
        const p = { x: pos.x, y: pos.y };
        getBack = () => p;
      }

      // fagulhas saindo do corpo (a partir do contorno, em coordenadas da tela)
      const now = performance.now();
      if (!reduced) {
        const ctm = outlineSvg.getScreenCTM();
        const c = new DOMPoint(SPRITE.anchorX, SPRITE.anchorY * 0.62).matrixTransform(ctm);
        const OP = SPRITE.outlinePoints;
        blast.parts = Array.from({ length: E.particles }, () => {
          const [px, py] = OP[Math.floor(Math.random() * OP.length)];
          const q = new DOMPoint(px, py).matrixTransform(ctm);
          const t = rand(0.25, 1);
          const x = lerp(c.x, q.x, t);
          const y = lerp(c.y, q.y, t);
          let ang = Math.atan2(y - c.y, x - c.x) + rand(-0.45, 0.45);
          if (!Number.isFinite(ang)) ang = rand(0, Math.PI * 2);
          const sp = rand(...E.speed);
          return {
            x,
            y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            len: rand(5, 15),
            life: rand(...E.life) * 1000,
            t0: now,
            gold: Math.random() < E.gold,
          };
        });
        blast.ring = { x: c.x, y: c.y, t0: now, r: dims.W * 0.85 };
      }

      contactTween?.kill();
      stopBreathing();
      gsap.killTweensOf([facing, idleRot]);
      idleRot.v = 0;
      formation = null;
      scripted = false;
      mode = 'exploded';
      if (shadowEl) shadowEl.style.opacity = '0';
      lastShadow = '';
      blast.active = true;
      html.classList.remove('mascot-hover');
      // a águia some num estalo (um leve "inchar" antes de sumir)
      gsap.to(root, { opacity: 0, duration: reduced ? 0.3 : 0.09, ease: 'power2.in', overwrite: true });
      if (perchedAt === 'branch') kickBranch(2.2);

      clearTimeout(blast.timer);
      blast.timer = setTimeout(() => {
        perchedAt = at;
        scaleTarget = wasContact ? (geo?.contact?.scale ?? 1) : 1;
        scale = scaleTarget;
        // volta com a mesma animação de quando surge, no mesmo lugar
        startFormation(getBack, () => {
          blast.active = false;
          if (wasContact && inContact) {
            const p = getBack();
            mode = 'contact';
            scripted = true;
            proxy.x = p.x;
            proxy.y = p.y;
            perchedAt = 'contact';
          } else {
            mode = 'follow';
            formed = true;
          }
          // se explodiu no meio do voo, depois de surgir ela segue para onde a rolagem está
          anim = { kind: 'perch', t0: performance.now() };
        });
      }, E.back * 1000);
    };

    // fagulhas e onda da explosão (desenhadas no mesmo canvas)
    const drawBlast = (now, dt, rgb) => {
      const E = C.explosion;
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (blast.ring) {
        const e = (now - blast.ring.t0) / 450;
        if (e >= 1) blast.ring = null;
        else {
          const ease = 1 - (1 - e) ** 3;
          ctx2d.lineWidth = 1.5 * (1 - e) + 0.3;
          ctx2d.strokeStyle = `rgba(${rgb},${(0.7 * (1 - e)).toFixed(3)})`;
          ctx2d.beginPath();
          ctx2d.arc(blast.ring.x, blast.ring.y, blast.ring.r * ease, 0, Math.PI * 2);
          ctx2d.stroke();
          // clarão no centro, bem rápido
          if (e < 0.35) {
            ctx2d.fillStyle = `rgba(${E.goldRgb},${(0.55 * (1 - e / 0.35)).toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(blast.ring.x, blast.ring.y, dims.W * 0.25 * (0.6 + e), 0, Math.PI * 2);
            ctx2d.fill();
          }
        }
      }
      const drag = Math.exp(-dt * 2.6);
      ctx2d.lineWidth = 1.6;
      blast.parts = blast.parts.filter((p) => now - p.t0 < p.life);
      for (const p of blast.parts) {
        p.vx *= drag;
        p.vy = p.vy * drag + 160 * dt; // cai um pouco
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const e = (now - p.t0) / p.life;
        const al = (1 - e) ** 1.5;
        const sp = Math.hypot(p.vx, p.vy);
        const L = p.len * (0.4 + Math.min(sp / 600, 1));
        const ux = sp > 0 ? p.vx / sp : 1;
        const uy = sp > 0 ? p.vy / sp : 0;
        ctx2d.strokeStyle = `rgba(${p.gold ? E.goldRgb : rgb},${al.toFixed(3)})`;
        ctx2d.beginPath();
        ctx2d.moveTo(p.x - ux * L, p.y - uy * L);
        ctx2d.lineTo(p.x, p.y);
        ctx2d.stroke();
      }
    };

    const onClick = (e) => {
      if (!hitBird(e.clientX, e.clientY)) return;
      // o clique era na águia: não passa para o que estiver embaixo
      e.preventDefault();
      e.stopPropagation();
      explode();
    };
    let hoverRaf = 0;
    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse' || hoverRaf) return;
      const { clientX, clientY } = e;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        html.classList.toggle('mascot-hover', hitBird(clientX, clientY));
      });
    };

    let lastNow = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.1);
      lastNow = now;
      triggers();
      render(now, dt);
      updateFormation(now);
      drawCanvas(now, dt);
    };

    // ----- contato -----
    const enterContact = () => {
      if (inContact) return;
      const t = geo?.contact || contactTarget();
      if (!t) return;
      inContact = true;
      scaleTarget = t.scale ?? 1;
      contactTween?.kill();
      formation = null;
      mode = 'contact';
      scripted = true;
      stopBreathing();
      gsap.killTweensOf(root, 'opacity');
      gsap.set(frame, { opacity: 1 });
      gsap.set(outlineSvg, { opacity: 0 });
      if (reduced) {
        proxy.x = t.x;
        proxy.y = t.y;
        perchedAt = 'contact';
        anim = { kind: 'perch', t0: 0 };
        gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.5 });
        return;
      }
      gsap.set(root, { opacity: 1 });
      const vh = window.innerHeight;
      Object.assign(proxy, { x: -dims.W * 1.2, y: t.y - vh * 0.3 });
      pos.x = proxy.x;
      pos.y = proxy.y;
      perchedAt = null;
      // vem da esquerda para a direita: olha para a direita durante o voo
      gsap.killTweensOf(facing);
      facing.v = -1;
      anim = { kind: 'fly', t0: performance.now() };
      flight.cycle = 'flap';
      let landing = false;
      contactTween = gsap.to(proxy, {
        duration: C.durations.contactFlight,
        ease: 'power2.out',
        motionPath: {
          path: [
            { x: t.x * 0.35, y: t.y - vh * 0.4 },
            { x: t.x * 0.75, y: t.y - vh * 0.12 },
            { x: t.x, y: t.y },
          ],
          curviness: 1.4,
        },
        onUpdate() {
          if (!landing && this.progress() > 0.7) {
            landing = true;
            anim = { kind: 'landing', t0: performance.now() };
            // (ao tocar e recolher as asas ela vira para a esquerda: ver touchDown)
          }
        },
      });
    };

    const leaveContact = () => {
      if (!inContact) return;
      inContact = false;
      scaleTarget = 1;
      contactTween?.kill();
      stopBreathing();
      gsap.killTweensOf(facing);
      facing.v = 1;
      const backToFollow = () => {
        scripted = false;
        mode = formed || !full ? 'follow' : 'hidden';
        pos.x = -9999; // reaparece direto no lugar certo (fora da tela agora)
        const t = mode === 'follow' ? followTarget() : null;
        if (t?.at) {
          perchedAt = t.at;
          anim = { kind: 'perch', t0: performance.now() };
          startBreathing();
        } else {
          perchedAt = null;
          anim = { kind: 'fly', t0: performance.now() };
          flight.cycle = 'flap';
        }
        gsap.set(root, { opacity: mode === 'follow' && (full || designShown) ? 1 : 0 });
      };
      if (reduced) {
        gsap.to(root, { opacity: 0, duration: 0.3, onComplete: backToFollow });
        return;
      }
      perchedAt = 'contact';
      play('takeoff');
      contactTween = gsap.to(proxy, {
        x: -dims.W * 1.5,
        y: proxy.y - window.innerHeight * 0.35,
        duration: C.durations.contactLeave,
        ease: 'power2.in',
        onComplete: backToFollow,
      });
    };

    // ----- celular / movimento reduzido: só os pousos -----
    let reducedAt = null;
    const showDesign = (on) => {
      designShown = on;
      if (mode !== 'follow') return;
      if (!on) {
        gsap.to(root, { opacity: 0, duration: 0.3, overwrite: 'auto' });
        return;
      }
      gsap.to(root, { opacity: 1, duration: 0.45, overwrite: 'auto' });
      if (!reduced) {
        perchedAt = null;
        anim = { kind: 'landing', t0: performance.now() };
        gsap.fromTo(body, { y: -36 }, { y: 0, duration: 0.45, ease: 'power2.out' });
      }
    };

    // ----- montagem -----
    // Os gatilhos (formação, pousos, contato) são decididos a cada quadro pela posição da rolagem
    // contra a geometria medida. Assim, quando o conteúdo da API chega e a página cresce, o estado
    // se corrige sozinho (um gatilho já disparado não fica "preso"). Nada acontece antes de o
    // percurso existir (título "Design Gráfico" carregado).
    const ctx = gsap.context(() => {
      geo = measure();
      sizeCanvas();
      gsap.set(branchEl, { autoAlpha: 0 });
      gsap.set(glowRef.current, { autoAlpha: 0 });
      if (!full) {
        mode = 'follow';
        formed = true;
        perchedAt = 'design';
        anim = { kind: 'perch', t0: 0 };
        if (useBranch) gsap.set(branchEl, { autoAlpha: 1 });
      }
      // folhas balançando de leve (cada grupo no seu ritmo)
      if (useBranch && !reduced) {
        branchEl.querySelectorAll('.mascot-leaf').forEach((leaf, i) => {
          const amp = C.branch.leafSway;
          gsap.set(leaf, { rotation: -amp * 0.5 });
          tweens.push(gsap.to(leaf, { rotation: amp * 0.5, duration: rand(1.6, 2.6), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.3 }));
        });
      }
    }, root);

    const triggers = () => {
      if (!geo?.design) return;
      if (blast.active) return; // explodiu: nada muda até ela voltar
      if (full && !geo.ok) return;
      const vh = geo.vh;
      if (geo.contactTop != null) {
        const want = scrollY + vh * C.contact.at >= geo.contactTop;
        if (want && !inContact) enterContact();
        else if (!want && inContact) leaveContact();
      }
      if (inContact) return;
      if (full) {
        if (mode === 'hidden' && geo.startTop != null && scrollY + vh * 0.8 >= geo.startTop) form();
      } else if (reduced && useBranch) {
        // desktop com movimento reduzido: aparece parado no galho ou no "Design Gráfico"
        const t = followTarget();
        if (t && t.at !== reducedAt) {
          reducedAt = t.at;
          perchedAt = t.at;
          gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.5, overwrite: 'auto' });
          pos.x = -9999;
        }
      } else {
        const want = scrollY + vh * 0.88 >= geo.design.y;
        if (want !== designShown) showDesign(want);
      }
    };

    // recalcula tudo quando os elementos mudam
    const onRefresh = () => {
      geo = measure();
      sizeCanvas();
      if (mode === 'contact' && geo.contact && contactTween && !contactTween.isActive()) {
        proxy.x = geo.contact.x;
        proxy.y = geo.contact.y;
        scaleTarget = geo.contact.scale ?? 1;
      }
    };
    ScrollTrigger.addEventListener('refresh', onRefresh);

    let debounce = 0;
    const scheduleRefresh = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => ScrollTrigger.refresh(), 150);
    };
    const ro = new ResizeObserver(scheduleRefresh);
    ro.observe(document.body);
    const main = document.querySelector('main');
    if (main) ro.observe(main);
    const themeMo = new MutationObserver(scheduleRefresh);
    themeMo.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    // login/logout troca o bloco do contato: recalcula o alvo do pouso
    const contactEl = document.querySelector(C.contact.section);
    const contactMo = new MutationObserver(scheduleRefresh);
    if (contactEl) contactMo.observe(contactEl, { childList: true, subtree: true });
    // blocos que entram com animação (reveal) mudam de lugar ao terminar: só remede
    const onReveal = (e) => {
      if (e.propertyName && e.propertyName !== 'transform') return;
      if (e.target.closest?.('.portfolio-reveal, .about-us-block, .idea, .contact-intro')) onRefresh();
    };
    document.addEventListener('transitionend', onReveal, true);
    document.addEventListener('animationend', onReveal, true);
    document.addEventListener('input', onTyping, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointermove', onPointerMove, { passive: true });

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      clearTimeout(debounce);
      ro.disconnect();
      themeMo.disconnect();
      contactMo.disconnect();
      document.removeEventListener('transitionend', onReveal, true);
      document.removeEventListener('animationend', onReveal, true);
      document.removeEventListener('input', onTyping, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(hoverRaf);
      clearTimeout(blast.timer);
      html.classList.remove('mascot-hover');
      breathe?.kill();
      contactTween?.kill();
      tweens.forEach((t) => t.kill());
      gsap.killTweensOf([facing, idleRot, swayEl, body]);
      ctx.revert();
      gsap.set([root, body, frame, branchEl, swayEl], { clearProps: 'opacity,transform,visibility' });
      ctx2d?.clearRect(0, 0, canvas.width, canvas.height);
      html.classList.remove('has-mascot');
    };
  }, [wide, reduced]);

  const L = BRANCH.leaves;

  return createPortal(
    <>
      {/* rastro e traços da formação: canvas fixo de tela cheia, atrás da águia (e do carrossel) */}
      <canvas ref={trailRef} className="mascot-trail" aria-hidden="true" />
      <div className="mascot-layer" aria-hidden="true">
        {/* galho: base na borda direita, pontas para o texto */}
        <div ref={branchRef} className="mascot-branch">
          <div
            ref={swayRef}
            className="mascot-branch-sway"
            style={{ transformOrigin: `${BRANCH.base.x * 100}% ${BRANCH.base.y * 100}%` }}
          >
            <img className="mascot-branch-img mascot-sheet--white" src={branchWhite} alt="" draggable="false" />
            <img className="mascot-branch-img mascot-sheet--dark" src={branchDark} alt="" draggable="false" />
            {Object.entries(L).map(([name, l]) => (
              <div
                key={name}
                className="mascot-leaf"
                style={{
                  left: `${l.x * 100}%`,
                  top: `${l.y * 100}%`,
                  width: `${l.w * 100}%`,
                  height: `${l.h * 100}%`,
                  transformOrigin: `${l.ox * 100}% ${l.oy * 100}%`,
                }}
              >
                <img className="mascot-branch-img mascot-sheet--white" src={LEAF_SRC[name][0]} alt="" draggable="false" />
                <img className="mascot-branch-img mascot-sheet--dark" src={LEAF_SRC[name][1]} alt="" draggable="false" />
              </div>
            ))}
          </div>
        </div>

        {/* sombra nos pés (fica no chão, atrás da águia) */}
        <div ref={shadowRef} className="mascot-shadow" />

        <div ref={rootRef} className="mascot">
          <div ref={flipRef} className="mascot-flip">
            <div ref={bodyRef} className="mascot-body">
              <div ref={frameRef} className="mascot-frame">
                <Strip refEl={stripRef} />
              </div>
              {/* brilho rápido quando a imagem real aparece na formação */}
              <div ref={glowRef} className="mascot-frame mascot-glow">
                <Strip refEl={glowStripRef} />
              </div>
              <svg ref={outlineRef} className="mascot-outline" viewBox={`0 0 ${SPRITE.frameW} ${SPRITE.frameH}`}>
                {SPRITE.outline.map((d, i) => (
                  <path key={i} className="mascot-outline-path" d={d} />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
