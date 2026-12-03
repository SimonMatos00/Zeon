import { createContext, useContext } from 'react';

// O que as telas do painel recebem do AdminApp:
//   notify(texto)          mostra um aviso rápido ("Salvo.")
//   reportAuthError(erro)  trata 401/403 (sessão vencida ou conta sem acesso); devolve true se tratou
//   setDirty(bool)         avisa que há alterações não salvas (para perguntar antes de trocar de tela)
//   canLeave()             pergunta se pode descartar as alterações não salvas; devolve true se pode
export const AdminContext = createContext(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin precisa estar dentro do AdminApp');
  return ctx;
}
