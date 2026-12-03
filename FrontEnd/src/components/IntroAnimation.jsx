import { useEffect, useRef, useState } from 'react';
import './IntroAnimation.css';

const WORD = 'ZEON';
const LOADER_DOTS = 8;
// Se algo travar (aba em segundo plano, animação não dispara etc.), a intro some sozinha.
// A animação dura ~5,7s; o limite fica um pouco acima disso (contado a partir do início real).
const SAFETY_TIMEOUT_MS = 7000;
// Tempo máximo esperando a fonte carregar antes de começar mesmo assim
const FONT_WAIT_MS = 1000;

// Quanto o Z precisa andar para ficar no centro da tela
// (a caixa do Z não tem letter-spacing, então o centro dela é o centro da letra)
function measureZOffset(z) {
  const rect = z.getBoundingClientRect();
  const glyphCenter = rect.left + rect.width / 2;
  // clientWidth desconsidera a barra de rolagem, que deslocaria o centro
  return document.documentElement.clientWidth / 2 - glyphCenter;
}

/**
 * Abertura com a marca Zeon. Fica por cima do site e é desmontada ao terminar.
 * variant: 'visitor' (fundo preto) | 'dark' | 'light' (segue o tema salvo do usuário)
 */
function IntroAnimation({ variant, onFinish }) {
  const zRef = useRef(null);
  const [ready, setReady] = useState(false);

  // Só começa quando a fonte Cinzel (peso 400) carregou e a tela já foi desenhada.
  // Sem isso, as letras ficavam invisíveis enquanto a fonte baixava e a entrada se perdia.
  // Obs.: document.fonts.ready não serve aqui — resolve antes de a fonte começar a baixar.
  useEffect(() => {
    let cancelled = false;
    const fontsReady = document.fonts
      ? document.fonts.load('400 1em Cinzel').catch(() => {})
      : Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS));
    Promise.race([fontsReady, timeout]).then(() => {
      // dois frames: garante que o primeiro quadro já está na tela antes de soltar a animação
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!cancelled) setReady(true);
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(onFinish, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready, onFinish]);

  // Mede o Z quando as letras começam a sumir: a fonte já carregou e o layout é o final.
  // (Medir na montagem falhava: a Cinzel ainda não tinha carregado e as letras mudavam de lugar.)
  const handleAnimationStart = (e) => {
    const z = zRef.current;
    if (z && e.animationName === 'intro-letter-out' && !z.style.getPropertyValue('--zx')) {
      z.style.setProperty('--zx', `${measureZOffset(z)}px`);
      // A bolinha nasce exatamente onde o Z termina de encolher (centro da caixa do Z, depois de
      // deslizar até o meio da tela) e cresce até cobrir a tela a partir dali
      const intro = e.currentTarget;
      const box = intro.getBoundingClientRect();
      const zr = z.getBoundingClientRect();
      const ox = document.documentElement.clientWidth / 2 - box.left;
      const oy = zr.top + zr.height / 2 - box.top;
      const reach = Math.hypot(Math.max(ox, box.width - ox), Math.max(oy, box.height - oy));
      intro.style.setProperty('--ox', `${ox}px`);
      intro.style.setProperty('--oy', `${oy}px`);
      // raio final: até o canto mais distante da tela (+5% de folga)
      intro.style.setProperty('--orb-r', `${Math.ceil(reach * 1.05)}px`);
    }
  };

  // animationend borbulha dos filhos: só encerra quando o fade-out do próprio overlay acabar
  const handleAnimationEnd = (e) => {
    if (e.target === e.currentTarget && e.animationName === 'intro-out') onFinish();
  };

  return (
    <div
      className={`intro intro--${variant}${ready ? ' is-ready' : ''}`}
      aria-hidden="true"
      onAnimationStart={handleAnimationStart}
      onAnimationEnd={handleAnimationEnd}
    >
      {/* Só monta o conteúdo quando estiver pronto: as animações começam do zero, já visíveis */}
      {ready && (
        <>
          <div className="intro-stage">
            <div className="intro-word">
              {WORD.split('').map((letter, i) => (
                <span
                  key={i}
                  ref={i === 0 ? zRef : null}
                  // --i: ordem de entrada (Z→N) | --r: ordem de saída (N→Z)
                  className={`intro-letter${i === 0 ? ' intro-letter--z' : ''}`}
                  style={{ '--i': i, '--r': WORD.length - 1 - i }}
                >
                  {letter}
                </span>
              ))}
              {/* Duas camadas com o mesmo texto, só com o "feixe de luz" visível */}
              <span className="intro-beam intro-beam--1">{WORD}</span>
              <span className="intro-beam intro-beam--2">{WORD}</span>
            </div>

            {/* Círculo de carregamento formado por bolinhas */}
            <div className="intro-loader">
              {Array.from({ length: LOADER_DOTS }, (_, i) => (
                <span key={i} className="intro-dot" style={{ '--d': i }} />
              ))}
            </div>
          </div>

          {/* Bolinha em que o Z se transforma, centralizada na tela */}
          <div className="intro-orb" />
        </>
      )}
    </div>
  );
}

export default IntroAnimation;
