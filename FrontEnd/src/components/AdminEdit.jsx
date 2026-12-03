import { createContext, useContext } from 'react';
import './AdminEdit.css';

// true quando quem está vendo o site é admin (o App fornece). Só mostra atalhos:
// quem protege de verdade é o servidor, que confere o papel em todo /api/admin/…
export const AdminModeContext = createContext(false);

/**
 * Atalho "Editar" que só aparece para admins. Leva ao painel já na tela certa
 * (section = id da tela em src/admin/schemas.js: inicio, hero, sobre, equipe, design, web, video).
 * floating: fica por cima, no canto (para o vídeo do hero); senão, aparece em linha com o texto.
 */
function AdminEdit({ section, label = 'Editar', floating = false }) {
  const isAdmin = useContext(AdminModeContext);
  if (!isAdmin) return null;
  return (
    <a className={`admin-edit${floating ? ' admin-edit--floating' : ''}`} href={`/admin#${section}`}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
      </svg>
      {label}
    </a>
  );
}

export default AdminEdit;
