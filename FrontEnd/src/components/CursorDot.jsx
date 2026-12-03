import { useEffect, useRef } from 'react';
import './CursorDot.css';

/**
 * Bolinha dourada que segue o mouse pelo site inteiro, com um leve atraso.
 * Só em aparelhos com mouse; some quando o mouse sai da janela. O loop de animação desliga
 * sozinho quando ela alcança o cursor (custo zero com o mouse parado).
 */
function CursorDot() {
  const dotRef = useRef(null);

  useEffect(() => {
    const dot = dotRef.current;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let frame = 0;
    let on = false;

    const tick = () => {
      // aproxima 18% da distância a cada quadro (o "atraso" suave)
      pos.x += (target.x - pos.x) * (reduce ? 1 : 0.18);
      pos.y += (target.y - pos.y) * (reduce ? 1 : 0.18);
      dot.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      const settled = Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!on) {
        // aparece já na posição do mouse, sem "voar" do canto da tela
        on = true;
        pos.x = target.x;
        pos.y = target.y;
        dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        dot.classList.add('is-on');
        return;
      }
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      on = false;
      dot.classList.remove('is-on');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <span ref={dotRef} className="cursor-dot" aria-hidden="true" />;
}

export default CursorDot;
