import { useEffect, useRef, useState } from 'react';

/**
 * Avisa quando o elemento aparece na tela pela primeira vez (para animações de entrada).
 * Uso: const [ref, revealed] = useReveal(); <div ref={ref} className={revealed ? 'is-revealed' : ''}>
 * threshold: fração do elemento que precisa estar visível.
 */
export function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, revealed];
}
