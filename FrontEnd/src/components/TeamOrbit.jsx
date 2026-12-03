import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BlurredPhoto } from './FitImage.jsx';
import './TeamOrbit.css';

/*
 * Carrossel "em órbita" de pessoas: fundo em tela cheia, retratos circulares num arco
 * (o escolhido grande no centro, os outros menores nas laterais) e nome + descrição embaixo.
 * Clicar num círculo gira o arco até ele, troca o fundo com fade e reescreve o texto.
 *
 * people: [{ id, name, role, description, photo, background, tint, leftText, rightText }]
 *   photo/background são URLs (podem faltar: aparecem iniciais e um fundo em degradê na cor `tint`).
 *   Com `background`, a imagem cobre a seção inteira. Só com `photo`, a seção ganha um fundo
 *   desfocado nas cores da foto e o retrato aparece na frente, na altura toda, com as bordas
 *   se dissolvendo (sem cortar o rosto nem esticar a foto pela largura da tela).
 *   leftText / rightText: textos curtos nas laterais (esquerda e direita).
 * label / actions: rótulo pequeno no topo e elementos extras ao lado dele (ex.: botão de editar).
 * autoplay: ms entre uma pessoa e a próxima (0 = desligado). O anel da bolinha ativa se enche
 *   nesse tempo; pausa com o mouse/foco nas bolinhas, fora da tela ou com a aba escondida.
 * edgeFade: dissolve as bordas de cima e de baixo na cor de --orbit-edge-color (altura: --orbit-fade).
 */

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Resto sempre positivo
const mod = (a, n) => ((a % n) + n) % n;

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

// "Nome do Meio Sobrenome" → ["Nome do Meio", "Sobrenome"]: o sobrenome vai em itálico
function splitName(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return [name, ''];
  return [parts.slice(0, -1).join(' '), parts[parts.length - 1]];
}

// Cada letra num <span> para animar uma a uma
function Letters({ text, className }) {
  return (
    <span className={className}>
      {[...text].map((ch, i) => (
        <span key={i} className="orbit-char">
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  );
}

/*
 * Degradês em tela cheia custam caro para o navegador pintar (cada pixel é recalculado ao rolar).
 * Aqui eles são desenhados uma vez num <canvas> minúsculo (CW×CH) que o CSS estica até o tamanho
 * da seção: a placa de vídeo só amplia a imagem pronta, e degradês ampliados continuam lisos.
 */
const CW = 96;
const CH = 96;

function Paint({ draw, className, deps = [] }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const ctx = ref.current.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    draw(ctx, ref.current);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={CW} height={CH} className={className} aria-hidden="true" />;
}

// "#3a2f1c" → [r, g, b]
function rgb(hex = '#2a2418') {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.replace(/./g, '$&$&') : h;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) || 0);
}
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Elipse em coordenadas relativas (0–1): centro (cx, cy) e raios (rx, ry)
function ellipse(ctx, cx, cy, rx, ry, stops) {
  ctx.save();
  ctx.translate(cx * CW, cy * CH);
  ctx.scale(rx * CW, ry * CH);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(-3, -3, 6, 6);
  ctx.restore();
}

function vertical(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, CH);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CW, CH);
}

// Fundo provisório (sem foto): preto com uma luz na cor da pessoa
const drawPlaceholder = (tint) => (ctx) => {
  const t = rgb(tint);
  ctx.fillStyle = '#070707';
  ctx.fillRect(0, 0, CW, CH);
  ellipse(ctx, 0.5, 0.35, 0.7, 0.6, [[0, rgba(mix(t, [255, 255, 255], 0.08))], [1, rgba(t, 0)]]);
  ellipse(ctx, 0.15, 0.9, 0.6, 0.5, [[0, rgba(t, 0.6)], [1, rgba(t, 0)]]);
};

// Sombra fixa por cima das fotos: topo leve, base escura (nome e bolinhas) e cantos
const drawShade = (ctx) => {
  vertical(ctx, [
    [0, 'rgba(0,0,0,0.45)'],
    [0.18, 'rgba(0,0,0,0)'],
    [0.45, 'rgba(0,0,0,0)'],
    [0.7, 'rgba(0,0,0,0.6)'],
    [1, 'rgba(0,0,0,0.92)'],
  ]);
  ellipse(ctx, 0.5, 0.4, 0.95, 0.85, [[0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]);
};

// Degradê das bordas: da cor do fundo da página para transparente, numa curva suave (sem faixas)
const drawEdge = (ctx, canvas) => {
  const value = getComputedStyle(canvas).getPropertyValue('--orbit-edge-color').trim();
  const probe = document.createElement('canvas').getContext('2d');
  probe.fillStyle = value || '#000';
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  const stops = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    stops.push([t, `rgba(${r},${g},${b},${(1 - t) ** 1.6})`]);
  }
  vertical(ctx, stops);
};

// (o fundo desfocado da foto, BlurredPhoto, fica em FitImage.jsx)

// Muda quando o tema do site (claro/escuro) muda, para redesenhar o degradê das bordas
function useThemeKey() {
  const [key, setKey] = useState(() => document.documentElement.getAttribute('data-theme'));
  useEffect(() => {
    const root = document.documentElement;
    const mo = new MutationObserver(() => setKey(root.getAttribute('data-theme')));
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return key;
}

// Medidas do arco conforme a largura do palco: bolinhas pequenas e próximas, como ícones de app
function measure(width) {
  const mobile = width < 640;
  const size = mobile ? 68 : Math.min(Math.max(width * 0.06, 76), 96);
  const step = 0.42; // ângulo entre uma bolinha e a próxima (rad)
  const sideX = size * (mobile ? 1.35 : 1.5); // distância horizontal das laterais
  return { size, step, radius: sideX / Math.sin(step) };
}

function TeamOrbit({ people, label, actions, edgeFade = false, autoplay = 0 }) {
  const n = people.length;
  const themeKey = useThemeKey();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0); // pessoa cujo texto está na tela (troca no meio da animação)

  // Troca automática: o tempo é a própria animação do anel (CSS); quando ela termina, avança.
  // Assim pausar é só congelar a animação, e ela continua de onde parou.
  const [autoOn] = useState(() => autoplay > 0 && !reducedMotion());
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const autoPaused = !inView || !pageVisible || hovering || focused;

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const itemRefs = useRef([]);
  const bgRefs = useRef([]);
  const ringRef = useRef(null);
  const textRef = useRef(null);
  const sideRef = useRef(null);
  const geo = useRef(measure(1200));
  const rot = useRef({ v: 0 }); // posição atual do giro (contínua, anima entre inteiros)
  const target = useRef(0); // para onde o giro está indo
  const textTl = useRef(null);
  const firstRun = useRef(true);

  const zCache = useRef([]);

  // Posiciona cada círculo no arco a partir do giro atual.
  // Roda a cada quadro da animação: só mexe em transform e opacity (feitos pela placa de vídeo,
  // sem recalcular a página). O tamanho fica numa variável CSS, definida só quando a tela muda.
  const layout = useCallback(() => {
    const { step, radius } = geo.current;
    const half = n / 2;
    itemRefs.current.slice(0, n).forEach((el, i) => {
      if (!el) return;
      // distância até o centro, dando a volta: −n/2 … n/2
      let o = mod(i - rot.current.v + half, n) - half;
      if (n === 2 && o === -1) o = 1;
      const a = Math.abs(o);
      const angle = o * step;
      const scale = a <= 1 ? 1 - 0.3 * a : 0.7 - 0.3 * (a - 1);
      const opacity = a <= 1 ? 1 : Math.max(0, 1 - (a - 1) / 0.5);
      gsap.set(el, {
        x: Math.sin(angle) * radius,
        y: (1 - Math.cos(angle)) * radius,
        scale,
        opacity,
      });
      // véu escuro sobre os retratos de fora do centro (opacidade de um filho, barato)
      if (el.firstChild) el.firstChild.style.opacity = Math.min(a, 1) * 0.5;
      const z = a < 0.5 ? 3 : a < 1.2 ? 2 : 1;
      if (zCache.current[i] !== z) {
        zCache.current[i] = z;
        el.style.zIndex = z;
        el.style.pointerEvents = z === 1 ? 'none' : '';
      }
    });
  }, [n]);

  // Recalcula as medidas quando o palco muda de tamanho
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const update = () => {
      geo.current = measure(stage.clientWidth);
      stage.style.setProperty('--orbit-size', `${Math.round(geo.current.size)}px`);
      layout();
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [layout]);

  // Troca automática: só conta enquanto a seção está na tela e a aba está aberta
  useEffect(() => {
    if (!autoOn) return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(rootRef.current);
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [autoOn]);

  // Decodifica as fotos de fundo assim que baixam (e não no primeiro clique),
  // senão a primeira troca engasga enquanto o navegador abre a imagem grande
  useEffect(() => {
    bgRefs.current.slice(0, n).forEach((layer) => {
      const img = layer?.querySelector('img');
      if (!img) return;
      const decode = () => img.decode?.().catch(() => {});
      if (img.complete) decode();
      else img.addEventListener('load', decode, { once: true });
    });
  }, [people, n]);

  // Aquece as camadas de fundo escondidas quando a seção aparece: mostra cada uma quase
  // transparente por alguns quadros para a placa de vídeo prepará-la. Sem isso, o primeiro
  // clique engasga enquanto a camada é montada pela primeira vez.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || n < 2) return undefined;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const hidden = bgRefs.current.slice(0, n).filter((el, i) => el && i !== target.current % n && gsap.getProperty(el, 'opacity') === 0);
        gsap.set(hidden, { autoAlpha: 0.001 });
        timer = setTimeout(() => {
          hidden.forEach((el) => {
            // só esconde de novo se nenhuma troca começou a mostrar a camada nesse meio tempo
            if (!gsap.isTweening(el) && gsap.getProperty(el, 'opacity') <= 0.001) gsap.set(el, { autoAlpha: 0 });
          });
        }, 400);
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [people, n]);

  // Se a lista mudar (ex.: a equipe chegou da API), volta para a primeira pessoa
  useEffect(() => {
    gsap.killTweensOf(rot.current);
    rot.current.v = 0;
    target.current = 0;
    setActive(0);
    setShown(0);
    bgRefs.current.slice(0, n).forEach((el, i) => el && gsap.set(el, { autoAlpha: i === 0 ? 1 : 0, scale: 1 }));
    layout();
  }, [people, n, layout]);

  // Troca de pessoa: gira o arco, cruza os fundos, pulsa o anel e tira o texto antigo
  useEffect(() => {
    const instant = firstRun.current || reducedMotion();
    firstRun.current = false;

    // menor caminho até a pessoa escolhida
    let delta = mod(active - target.current, n);
    if (delta > n / 2) delta -= n;
    target.current += delta;

    // Mesma pessoa (ex.: o React rodou o efeito de novo sem troca): nada a animar.
    // Sem isso o texto saía e não voltava, porque `shown` não muda.
    if (delta === 0 && !instant) return;

    gsap.to(rot.current, {
      v: target.current,
      duration: instant ? 0 : 0.9,
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: layout,
    });

    // Fundo: o novo entra por cima com fade e um zoom bem leve; o anterior só some depois
    bgRefs.current.slice(0, n).forEach((el, i) => {
      if (!el) return;
      const on = i === active;
      if (instant) {
        gsap.set(el, { autoAlpha: on ? 1 : 0, scale: 1, zIndex: on ? 2 : 1 });
        return;
      }
      if (on) {
        gsap.set(el, { zIndex: 2 });
        gsap.fromTo(el, { autoAlpha: 0, scale: 1.04 }, { autoAlpha: 1, scale: 1, duration: 1.1, ease: 'power2.out', overwrite: true });
      } else {
        gsap.set(el, { zIndex: 1 });
        // autoAlpha: ao chegar a 0 vira visibility:hidden e o navegador deixa de pintar a camada
        gsap.to(el, { autoAlpha: 0, duration: 0.4, delay: 0.8, ease: 'none', overwrite: true });
      }
    });

    if (ringRef.current && delta !== 0 && !instant) {
      gsap.fromTo(
        ringRef.current,
        { opacity: 0.25, rotate: -120 * Math.sign(delta) },
        { opacity: 1, rotate: 0, duration: 0.9, ease: 'power2.inOut', overwrite: true },
      );
    }

    // Texto: sai o atual e, ao terminar, entra o novo (no efeito de `shown`)
    textTl.current?.kill();
    if (instant || !textRef.current) {
      setShown(active);
      return;
    }
    const leaving = [...textRef.current.children, ...(sideRef.current?.children || [])];
    textTl.current = gsap.to(leaving, {
      y: -10,
      opacity: 0,
      duration: 0.25,
      ease: 'power1.in',
      onComplete: () => setShown(active),
    });
  }, [active, n, layout]);

  // Entrada do texto novo: letras sobem de dentro de uma máscara, sem desfoque (leve para animar)
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.orbit-char'),
        { yPercent: 105, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.022 },
      );
      gsap.fromTo(
        el.querySelectorAll('.orbit-fade'),
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', stagger: 0.08, delay: 0.15 },
      );
      if (sideRef.current) {
        gsap.fromTo(
          sideRef.current.children,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.1, delay: 0.25 },
        );
      }
    }, el);
    return () => ctx.revert();
  }, [shown, people]);

  const go = useCallback((dir) => setActive((a) => mod(a + dir, n)), [n]);

  // Teclado: setas trocam de pessoa
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else return;
    e.preventDefault();
  };

  // Celular: arrastar para os lados também troca
  const swipe = useRef(null);
  const onPointerDown = (e) => {
    if (e.pointerType === 'touch') swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
  };

  const person = people[shown] || people[0];
  const [first, last] = splitName(person?.name);

  if (!n) return null;

  return (
    <div
      ref={rootRef}
      className="orbit"
      role="region"
      aria-roledescription="carrossel"
      aria-label={label || 'Equipe'}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
    >
      {/* Fundos: um por pessoa, empilhados; só o da pessoa ativa fica visível */}
      <div className="orbit-bg" aria-hidden="true">
        {people.map((p, i) => (
          <div
            key={p.id ?? i}
            ref={(el) => (bgRefs.current[i] = el)}
            className="orbit-bg-layer"
          >
            {p.background ? (
              <img className="orbit-bg-cover" src={p.background} alt="" loading="lazy" decoding="async" draggable="false" />
            ) : (
              <>
                {p.photo ? (
                  <>
                    <BlurredPhoto className="orbit-paint orbit-bg-blur" src={p.photo} />
                    <img className="orbit-bg-portrait" src={p.photo} alt="" loading="lazy" decoding="async" draggable="false" />
                  </>
                ) : (
                  <Paint className="orbit-paint" draw={drawPlaceholder(p.tint)} deps={[p.tint]} />
                )}
              </>
            )}
          </div>
        ))}
        <Paint className="orbit-paint orbit-bg-shade" draw={drawShade} />
        {edgeFade && (
          <>
            <Paint className="orbit-paint orbit-edge orbit-edge--top" draw={drawEdge} deps={[themeKey]} />
            <Paint className="orbit-paint orbit-edge orbit-edge--bottom" draw={drawEdge} deps={[themeKey]} />
          </>
        )}
      </div>

      {(label || actions) && (
        <div className="orbit-head">
          {label && <h3 className="orbit-label">{label}</h3>}
          {actions}
        </div>
      )}

      {/* Nome e descrição da pessoa em destaque */}
      <div ref={textRef} className="orbit-info" aria-live="polite" key={`${shown}-${person?.id}`}>
        {person?.role && <p className="orbit-role orbit-fade">{person.role}</p>}
        <h4 className="orbit-name">
          <Letters text={first} className="orbit-name-first" />
          {last && (
            <>
              {' '}
              <Letters text={last} className="orbit-name-last" />
            </>
          )}
        </h4>
        {person?.description && <p className="orbit-desc orbit-fade">{person.description}</p>}
      </div>

      {/* Textos curtos nas laterais (esquerda e direita) */}
      {(person?.leftText || person?.rightText) && (
        <div ref={sideRef} className="orbit-sides" key={`side-${shown}-${person?.id}`}>
          <p className="orbit-side orbit-side--left">{person.leftText}</p>
          <p className="orbit-side orbit-side--right">{person.rightText}</p>
        </div>
      )}

      {/* Seletores: bolinhas pequenas num arco, como ícones de app */}
      <div
        ref={stageRef}
        className="orbit-stage"
        onKeyDown={onKeyDown}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setFocused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      >
        <div className="orbit-track">
          <div ref={ringRef} className="orbit-ring" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="48.5" className="orbit-ring-base" />
              {autoOn && n > 1 ? (
                // progresso até a próxima pessoa; recomeça a cada troca (key) e, ao terminar, avança
                <circle
                  key={active}
                  cx="50"
                  cy="50"
                  r="48.5"
                  className="orbit-ring-progress"
                  pathLength="100"
                  style={{ animationDuration: `${autoplay}ms`, animationPlayState: autoPaused ? 'paused' : 'running' }}
                  onAnimationEnd={() => go(1)}
                />
              ) : (
                <circle cx="50" cy="50" r="48.5" className="orbit-ring-arc" pathLength="100" />
              )}
            </svg>
          </div>
          {people.map((p, i) => (
            <button
              key={p.id ?? i}
              ref={(el) => (itemRefs.current[i] = el)}
              type="button"
              className={`orbit-item${i === active ? ' is-active' : ''}`}
              onClick={() => setActive(i)}
              aria-label={`${p.name}${p.role ? `, ${p.role}` : ''}`}
              aria-pressed={i === active}
            >
              {/* véu escuro (precisa ser o primeiro filho: o layout() muda a opacidade dele) */}
              <span className="orbit-veil" aria-hidden="true" />
              {p.photo ? (
                <img src={p.photo} alt="" loading="lazy" decoding="async" draggable="false" />
              ) : (
                <span className="orbit-initials" style={{ '--tint': p.tint || '#2a2418' }}>
                  {initials(p.name)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default TeamOrbit;
