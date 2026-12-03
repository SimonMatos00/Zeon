import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SECTIONS, SOON, findSection } from './schemas.js';
import { AdminContext } from './AdminContext.js';
import ContentEditor from './ContentEditor.jsx';
import ListManager from './ListManager.jsx';
import UsersManager from './UsersManager.jsx';
import AuthModal from '../components/AuthModal.jsx';
import ProfileModal, { initials } from '../components/ProfileModal.jsx';
import { USE_MOCK } from '../services/adminApi.js';
import { resetMock } from './mockServer.js';
import { getCurrentUser, logout, refreshCurrentUser } from '../services/authApi.js';
import './admin.css';

const THEME_KEY = 'zeon_tema'; // o mesmo do site: o painel abre no tema que a pessoa escolheu lá
const LEAVE_MESSAGE = 'Há alterações que ainda não foram salvas. Sair mesmo assim?';

function sectionFromHash() {
  return findSection(window.location.hash.slice(1)).id;
}

/**
 * Painel de ADM da Zeon (endereço /admin).
 * Menu na mesma ordem do site; cada item abre a tela de edição correspondente.
 */
function AdminApp() {
  const [active, setActive] = useState(sectionFromHash);
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
  );
  const [user, setUser] = useState(getCurrentUser);
  const [forbidden, setForbidden] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const closeProfile = useCallback(() => setProfileOpen(false), []);
  const [toast, setToast] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [screenKey, setScreenKey] = useState(0); // muda para recarregar a tela atual
  const dirtyRef = useRef(false);

  // Sem login real no modo simulado: qualquer um entra (o aviso no topo deixa isso claro)
  const isAdmin = USE_MOCK || (user?.role === 'ADMIN' && !forbidden);

  // Ao abrir o painel, confere no servidor o papel atual (pode ter mudado depois do login)
  useEffect(() => {
    if (USE_MOCK) return undefined;
    let alive = true;
    refreshCurrentUser().then((fresh) => alive && setUser(fresh));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    document.title = 'Painel | Zeon';
    // o index.html prepara o fundo preto da intro do site; aqui não há intro
    document.documentElement.removeAttribute('data-intro');
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // sem armazenamento: o tema só não fica salvo
    }
  }, [theme]);

  // Avisa antes de fechar a aba com alterações não salvas
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Voltar/avançar do navegador entre as telas
  useEffect(() => {
    const onHash = () => setActive(sectionFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Aviso rápido no canto da tela
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text, tone = 'ok') => setToast({ text, tone, id: Date.now() }), []);
  const setDirty = useCallback((value) => {
    dirtyRef.current = value;
  }, []);
  const canLeave = useCallback(() => !dirtyRef.current || window.confirm(LEAVE_MESSAGE), []);

  const handleLogout = useCallback(() => {
    logout();
    setUser(null);
    setForbidden(false);
  }, []);

  // 401: sessão vencida → pede login de novo | 403: conta sem acesso
  const reportAuthError = useCallback(
    (err) => {
      if (err?.status === 401) {
        handleLogout();
        return true;
      }
      if (err?.status === 403) {
        setForbidden(true);
        return true;
      }
      return false;
    },
    [handleLogout],
  );

  const ctx = useMemo(
    () => ({ notify, reportAuthError, setDirty, canLeave, me: user }),
    [notify, reportAuthError, setDirty, canLeave, user],
  );

  const go = (id) => {
    if (id === active || !canLeave()) return;
    dirtyRef.current = false;
    window.location.hash = id;
    setActive(id);
    document.querySelector('.adm-main')?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  };

  const screen = findSection(active);
  const groups = [...new Set(SECTIONS.map((s) => s.group))];

  return (
    <AdminContext.Provider value={ctx}>
      <div className="adm">
        <header className="adm-top">
          <a href="/" className="adm-brand">
            <span className="zeon">Zeon</span>
            <span className="adm-brand-sub">Painel</span>
          </a>
          <div className="adm-top-actions">
            <a className="adm-btn adm-btn--text" href="/" target="_blank" rel="noopener noreferrer">
              Ver site ↗
            </a>
            <button
              type="button"
              className="adm-icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
            {!USE_MOCK && user && (
              <>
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
                <button type="button" className="adm-btn adm-btn--ghost" onClick={handleLogout}>
                  Sair
                </button>
              </>
            )}
          </div>
        </header>

        {USE_MOCK && (
          <div className="adm-mock" role="note">
            <p>
              <strong>Modo simulado.</strong> O back end ainda não está ligado: as alterações ficam salvas só neste
              navegador e ainda não mudam o site. Imagens e vídeos enviados somem ao recarregar a página.
            </p>
            {resetting ? (
              <span className="adm-mock-confirm">
                Voltar ao conteúdo atual do site?
                <button
                  type="button"
                  className="adm-btn adm-btn--danger"
                  onClick={() => {
                    resetMock();
                    dirtyRef.current = false;
                    setResetting(false);
                    setScreenKey((k) => k + 1);
                    notify('Dados de exemplo restaurados.');
                  }}
                >
                  Restaurar
                </button>
                <button type="button" className="adm-btn adm-btn--text" onClick={() => setResetting(false)}>
                  Cancelar
                </button>
              </span>
            ) : (
              <button type="button" className="adm-btn adm-btn--text" onClick={() => setResetting(true)}>
                Restaurar dados de exemplo
              </button>
            )}
          </div>
        )}

        {isAdmin ? (
          <div className="adm-body">
            <nav className="adm-nav" aria-label="Seções do painel">
              {groups.map((group) => (
                <div key={group} className="adm-nav-group">
                  <p className="adm-nav-label">{group}</p>
                  <ul>
                    {SECTIONS.filter((s) => s.group === group).map((s) => (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          className={s.id === active ? 'is-active' : undefined}
                          aria-current={s.id === active ? 'page' : undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            go(s.id);
                          }}
                        >
                          {s.label}
                        </a>
                      </li>
                    ))}
                    {SOON.filter((s) => s.group === group).map((s) => (
                      <li key={s.label}>
                        <span className="adm-nav-soon">
                          {s.label} <small>Em breve</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            <main className="adm-main">
              <div className="adm-screen-head">
                <p className="adm-eyebrow">{screen.group}</p>
                <h1>{screen.title}</h1>
                <p className="adm-screen-desc">{screen.description}</p>
              </div>
              {screen.kind === 'users' ? (
                <UsersManager key={`${screen.id}-${screenKey}`} />
              ) : screen.kind === 'content' ? (
                <ContentEditor key={`${screen.id}-${screenKey}`} screen={screen} />
              ) : (
                <ListManager key={`${screen.id}-${screenKey}`} screen={screen} />
              )}
            </main>
          </div>
        ) : (
          <Gate user={user} forbidden={forbidden} onLogin={setUser} onLogout={handleLogout} />
        )}

        {profileOpen && user && (
          <ProfileModal
            user={user}
            onClose={closeProfile}
            onUserChange={setUser}
            onExpired={() => {
              setProfileOpen(false);
              handleLogout();
            }}
            onLogout={() => {
              setProfileOpen(false);
              handleLogout();
            }}
          />
        )}

        {toast && (
          <div key={toast.id} className={`adm-toast adm-toast--${toast.tone}`} role="status">
            {toast.text}
          </div>
        )}
      </div>
    </AdminContext.Provider>
  );
}

// Tela para quem não está logado como administrador
function Gate({ user, forbidden, onLogin, onLogout }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('login');
  const noAccess = user && (forbidden || user.role !== 'ADMIN');

  return (
    <main className="adm-gate">
      <h1>{noAccess ? 'Sem acesso ao painel' : 'Entre para continuar'}</h1>
      <p>
        {noAccess
          ? `A conta ${user.email} não é de administrador. Entre com outra conta ou peça acesso a quem cuida do site.`
          : 'O painel é só para administradores da Zeon. Entre com a sua conta.'}
      </p>
      <div className="adm-gate-actions">
        {noAccess ? (
          <button type="button" className="adm-btn adm-btn--solid" onClick={onLogout}>
            Trocar de conta
          </button>
        ) : (
          <button type="button" className="adm-btn adm-btn--solid" onClick={() => setOpen(true)}>
            Entrar
          </button>
        )}
        <a className="adm-btn adm-btn--text" href="/">
          Voltar ao site
        </a>
      </div>
      {open && (
        <AuthModal
          mode={mode}
          onModeChange={setMode}
          onClose={() => setOpen(false)}
          onSuccess={(newUser) => {
            setOpen(false);
            onLogin(newUser);
          }}
        />
      )}
    </main>
  );
}

export default AdminApp;
