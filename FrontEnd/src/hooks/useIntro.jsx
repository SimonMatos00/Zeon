import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Chave na sessionStorage: indica que a intro já tocou nesta sessão do navegador.
// Some sozinha ao fechar a aba/navegador, então a próxima visita toca de novo.
export const INTRO_KEY = 'zeon_intro_played';

// Chave que indica usuário logado. Ainda não existe login no projeto:
// quando ele for criado, grave o token nesta chave (ou troque esta função).
export const AUTH_KEY = 'zeon_token';

function safeGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function isLoggedIn() {
  return Boolean(safeGet(localStorage, AUTH_KEY));
}

// Decidido ANTES da primeira renderização, para o site não "piscar" antes da intro.
function shouldPlayOnLoad() {
  return safeGet(sessionStorage, INTRO_KEY) === null;
}

const IntroContext = createContext(null);

export function IntroProvider({ children }) {
  const [playing, setPlaying] = useState(shouldPlayOnLoad);
  // Muda a cada disparo para remontar a animação do zero (ex.: login logo após a entrada)
  const [runId, setRunId] = useState(0);

  // O overlay da intro já cobre a tela: remove o fundo preto provisório do index.html,
  // para o site por baixo já estar com a cor do tema quando a intro sumir
  useEffect(() => {
    document.documentElement.removeAttribute('data-intro');
  }, []);

  // Chamado pelo IntroAnimation ao terminar (ou pelo limite de segurança)
  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      // sem sessionStorage a intro só pode tocar de novo no F5 — aceitável
    }
    setPlaying(false);
  }, []);

  // Chamar logo após login ou cadastro bem-sucedido
  const playIntro = useCallback(() => {
    setRunId((id) => id + 1);
    setPlaying(true);
  }, []);

  // Chamar no logout, para o próximo login tocar a intro
  const resetIntro = useCallback(() => {
    try {
      sessionStorage.removeItem(INTRO_KEY);
    } catch {
      // nada a fazer
    }
  }, []);

  return (
    <IntroContext.Provider value={{ playing, runId, playIntro, finishIntro, resetIntro }}>
      {children}
    </IntroContext.Provider>
  );
}

export function useIntro() {
  const ctx = useContext(IntroContext);
  if (!ctx) throw new Error('useIntro precisa estar dentro de <IntroProvider>');
  return ctx;
}
