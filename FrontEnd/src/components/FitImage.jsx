import { useEffect, useRef } from 'react';
import './FitImage.css';

/**
 * Fundo desfocado de uma imagem, quase de graça: a foto é desenhada num canvas de 20×12
 * e o CSS estica o canvas, o que já desfoca (sem filter: blur, que pesa).
 */
export function BlurredPhoto({ src, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !src) return undefined;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      const { width: w, height: h } = canvas;
      // recorte "cover": preenche o canvas sem distorcer
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    };
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src]);
  return <canvas ref={ref} width={20} height={12} className={className} aria-hidden="true" />;
}

/**
 * Imagem que se adapta a qualquer formato sem cortar: a imagem inteira fica por cima
 * (object-fit: contain) e as sobras do quadro são preenchidas com ela mesma, desfocada.
 * Ocupa 100% do quadro onde for colocada; passe `className` para os estilos do lugar.
 */
export default function FitImage({ src, alt = '', className = '', ...imgProps }) {
  return (
    <span className={`fit-img ${className}`.trim()}>
      <BlurredPhoto src={src} className="fit-img-bg" />
      <img className="fit-img-main" src={src} alt={alt} draggable="false" {...imgProps} />
    </span>
  );
}
