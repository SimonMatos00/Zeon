import socialLinks from '../data/socialLinks.js';
import './SiteFooter.css';

// Ícones desenhados em linha, herdando a cor do texto (currentColor)
const icons = {
  instagram: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.83v1.5h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.66 4.8 6.13v5.43h-4v-4.82c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.9h-4v-11Z"
      />
    </svg>
  ),
  workana: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M6.8 8.6 9.2 16l2.8-6.4 2.8 6.4 2.4-7.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

const labels = { instagram: 'Instagram', linkedin: 'LinkedIn', workana: 'Workana' };

/** Rodapé: suporte à esquerda, marca ZEON no centro, redes sociais à direita. */
export default function SiteFooter() {
  const year = new Date().getFullYear();
  const socials = Object.entries(socialLinks).filter(([key, url]) => url && icons[key]);

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-support">
          <span className="footer-eyebrow">Suporte</span>
          <a href="mailto:zeonsuporte@gmail.com">zeonsuporte@gmail.com</a>
        </div>

        <div className="footer-brand">
          <span className="zeon footer-logo">Zeon</span>
          <small>
            © {year} <span className="zeon">Zeon</span>. Todos os direitos reservados.
          </small>
        </div>

        <nav className="footer-social" aria-label="Redes sociais">
          {socials.map(([key, url]) => (
            <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={labels[key]} title={labels[key]}>
              {icons[key]}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
