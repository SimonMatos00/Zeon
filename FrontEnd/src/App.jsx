import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import './App.css';
import IntroAnimation from './components/IntroAnimation.jsx';
import EntryScene from './components/EntryScene.jsx';
import HeroVideo from './components/HeroVideo.jsx';
import AuthModal from './components/AuthModal.jsx';
import ProfileModal, { initials } from './components/ProfileModal.jsx';
import Portfolio from './components/Portfolio.jsx';
import AboutSection from './components/AboutSection.jsx';
import CursorDot from './components/CursorDot.jsx';
import MascotGuide from './components/MascotGuide.jsx';
import ContactSection from './components/ContactSection.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import { getCurrentUser, logout, refreshCurrentUser } from './services/authApi.js';
import { AdminModeContext } from './components/AdminEdit.jsx';
import { isLoggedIn, useIntro } from './hooks/useIntro.jsx';

// Chave do tema salvo do usuário: "dark" ou "light"
// Chave nova: a antiga guardava "claro" para todo mundo (era o padrão), e agora o padrão é escuro
const THEME_KEY = 'zeon_tema';
// Chave na sessionStorage: a pessoa já passou pela cena de entrada nesta sessão
// (ao recarregar a página ela vai direto ao site; numa nova visita a cena aparece de novo)
const ENTERED_KEY = 'zeon_site_entered';

function hasEntered() {
  try {
    return sessionStorage.getItem(ENTERED_KEY) === '1';
  } catch {
    return false;
  }
}

// Itens do menu (id = seção da página)
const navItems = [
  { id: 'inicio', label: 'Início' },
  { id: 'sobre-nos', label: 'Sobre nós' },
  { id: 'servicos', label: 'Serviços' },
  { id: 'contato', label: 'Contato' },
];

function getInitialTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

// Destaca no menu a seção que está no meio da tela
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        // "inicio" é o hero (vídeo); as outras são as seções seguintes
        if (el && el.getBoundingClientRect().top <= middle) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}

const navIds = navItems.map((item) => item.id);

function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const activeSection = useActiveSection(navIds);
  const { playing, runId, finishIntro, playIntro, resetIntro } = useIntro();
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);
  const [user, setUser] = useState(getCurrentUser);
  // null = janela fechada | 'login' | 'register'
  const [authMode, setAuthMode] = useState(null);
  // Janela "Meu perfil" aberta?
  const [profileOpen, setProfileOpen] = useState(false);
  const closeProfile = useCallback(() => setProfileOpen(false), []);
  // Visitante: fundo preto. Logado: segue o tema salvo (o backend ainda não guarda tema)
  const introVariant = loggedIn ? theme : 'visitor';
  // Já passou pela cena de entrada (foto do setup + "Entrar no site")?
  const [inSite, setInSite] = useState(hasEntered);

  // Enquanto a cena de entrada está na tela: sem rolagem (o cabeçalho some via [inert]).
  // Ao terminar: o site começa do topo (no vídeo) e a sessão lembra que já entrou.
  useEffect(() => {
    const root = document.documentElement;
    if (inSite) {
      try {
        sessionStorage.setItem(ENTERED_KEY, '1');
      } catch {
        // sem sessionStorage a cena só aparece de novo ao recarregar — aceitável
      }
      return undefined;
    }
    // Trava a rolagem mas guarda o espaço da barra (scrollbar-gutter): quando ela voltar,
    // a largura da página não muda e nada "pula" no fim da animação.
    // O fundo preto pinta esse espaço vazio igual à cena.
    Object.assign(root.style, { overflow: 'hidden', scrollbarGutter: 'stable', background: '#000' });
    window.scrollTo(0, 0);
    return () => {
      Object.assign(root.style, { overflow: '', scrollbarGutter: '', background: '' });
    };
  }, [inSite]);

  const finishEntry = useCallback(() => setInSite(true), []);

  // A janela de login foi aberta pelo "Fale agora"? Depois de entrar, a pessoa volta para o
  // contato, onde o espaço para contar a ideia já aparece
  const [contactPending, setContactPending] = useState(false);

  const closeAuth = useCallback(() => {
    setAuthMode(null);
    setContactPending(false);
  }, []);

  const requestContactAuth = () => {
    setContactPending(true);
    setAuthMode('login');
  };

  // Quando a intro do login termina, leva a pessoa de volta ao contato e foca o campo da ideia
  useEffect(() => {
    if (!contactPending || !loggedIn || playing || authMode) return;
    setContactPending(false);
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector('#contato .idea') || document.getElementById('contato');
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('contato-ideia')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [contactPending, loggedIn, playing, authMode]);

  // Login ou cadastro deu certo: fecha a janela e toca a intro (com o tema do usuário)
  const handleAuthSuccess = (newUser) => {
    setUser(newUser);
    setLoggedIn(true);
    setAuthMode(null);
    playIntro();
  };

  // Logout: limpa a sessão e libera a intro para tocar no próximo login
  const handleLogout = () => {
    logout();
    resetIntro();
    setUser(null);
    setLoggedIn(false);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#121110' : '#ffffff');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // armazenamento indisponível — o tema só não fica salvo
    }
  }, [theme]);

  // Confere no servidor o papel atual de quem está logado (pode ter virado admin, ou deixado de ser):
  // ao abrir o site e sempre que a pessoa volta para a aba
  useEffect(() => {
    let alive = true;
    const check = () => {
      if (!isLoggedIn()) return;
      refreshCurrentUser().then((fresh) => {
        if (!alive) return;
        if (fresh) setUser(fresh);
        else {
          setUser(null);
          setLoggedIn(false);
        }
      });
    };
    check();
    window.addEventListener('focus', check);
    return () => {
      alive = false;
      window.removeEventListener('focus', check);
    };
  }, []);

  // Admin vê atalhos de edição pelo site e o botão do painel
  const isAdmin = loggedIn && user?.role === 'ADMIN';

  // Troca de tema com efeito de expansão: o tema novo cresce num círculo a partir do botão
  // até cobrir a tela (View Transitions API). Sem suporte ou com "reduzir movimento": troca direto.
  const toggleTheme = (event) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) {
      setTheme(next);
      return;
    }

    // centro do círculo: o meio do botão; raio: até o canto mais distante da tela
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    // sem as transições de cor do site durante a troca (o círculo já faz a passagem)
    root.classList.add('is-theme-switching');
    const transition = document.startViewTransition(() => {
      root.setAttribute('data-theme', next);
      flushSync(() => setTheme(next));
    });
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove('is-theme-switching'));
  };

  return (
    <AdminModeContext.Provider value={isAdmin}>
      {playing && <IntroAnimation key={runId} variant={introVariant} onFinish={finishIntro} />}

      {!inSite && <EntryScene introDone={!playing} onDone={finishEntry} />}

      {/* Bolinha dourada que segue o mouse pelo site todo (depois da cena de entrada) */}
      {inSite && <CursorDot />}

      {/* Mascote que acompanha a rolagem: só depois da cena de entrada e da intro */}
      {inSite && !playing && <MascotGuide />}

      {authMode && (
        <AuthModal
          mode={authMode}
          onModeChange={setAuthMode}
          onClose={closeAuth}
          onSuccess={handleAuthSuccess}
          notice={contactPending ? 'Entre ou crie sua conta para contar sua ideia para a gente.' : undefined}
        />
      )}

      {profileOpen && user && (
        <ProfileModal
          user={user}
          onClose={closeProfile}
          onUserChange={setUser}
          onExpired={() => {
            setProfileOpen(false);
            handleLogout();
            setAuthMode('login');
          }}
          onLogout={() => {
            setProfileOpen(false);
            handleLogout();
          }}
        />
      )}

      {/* inert: enquanto a cena de entrada cobre a tela, nada por baixo recebe foco ou clique */}
      <header className="header" inert={!inSite}>
        <div className="container header-inner">
          <a href="#inicio" className="brand zeon">
            Zeon
          </a>
          <nav className="nav" aria-label="Navegação principal">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeSection === item.id ? 'is-active' : undefined}
                aria-current={activeSection === item.id ? 'true' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? (
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
            {loggedIn ? (
              <>
                {user && (
                  <button
                    type="button"
                    className="profile-trigger"
                    onClick={() => setProfileOpen(true)}
                    aria-label="Abrir meu perfil"
                    title="Meu perfil"
                  >
                    <span className="profile-trigger-avatar" aria-hidden="true">
                      {initials(user.name)}
                    </span>
                    <span className="profile-trigger-name">{user.name?.split(' ')[0]}</span>
                  </button>
                )}
                {isAdmin && (
                  <a href="/admin" className="btn-pill btn-pill--solid header-admin-link">
                    Painel
                  </a>
                )}
                <button type="button" className="btn-pill btn-pill--outline" onClick={handleLogout}>
                  Sair
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn-pill btn-pill--outline" onClick={() => setAuthMode('login')}>
                  Entrar
                </button>
                <button type="button" className="btn-pill btn-pill--solid" onClick={() => setAuthMode('register')}>
                  Cadastrar
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main inert={!inSite}>
        {/* Showreel da Zeon: só começa a tocar (do início) quando a animação de entrada termina.
            Pausa enquanto a janela de login/cadastro está aberta (fica escondido atrás dela) */}
        <HeroVideo active={inSite && !authMode} />

        <AboutSection />

        <Portfolio />

        <ContactSection loggedIn={loggedIn} user={user} onRequestAuth={requestContactAuth} />
      </main>

      <SiteFooter />
    </AdminModeContext.Provider>
  );
}

export default App;
