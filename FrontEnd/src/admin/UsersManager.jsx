import { useCallback, useEffect, useRef, useState } from 'react';
import { LoadError } from './ContentEditor.jsx';
import {
  banUser,
  createUser,
  deleteUser,
  listUsers,
  setUserPermission,
  setUserRole,
  unbanUser,
} from '../services/adminApi.js';
import { useAdmin } from './AdminContext.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_REASON = 200;

// Senha provisória legível (sem 0/O, 1/l/I) para o admin passar à pessoa
function generatePassword(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => chars[n % chars.length]).join('');
}

function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('pt-BR');
}

// ----- Formulário "Adicionar membro" -----
function AddUserForm({ canCreateAdmin, onCreated, onCancel }) {
  const { reportAuthError } = useAdmin();
  const [values, setValues] = useState(() => ({ name: '', email: '', password: generatePassword(), role: 'USER' }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    const name = values.name.trim();
    if (name.length < 2) found.name = 'Informe o nome (pelo menos 2 letras).';
    if (!EMAIL_RE.test(values.email.trim())) found.email = 'Informe um e-mail válido.';
    if (values.password.length < MIN_PASSWORD) found.password = `Use pelo menos ${MIN_PASSWORD} caracteres.`;
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) {
      document.getElementById(`new-user-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const created = await createUser({
        name,
        email: values.email.trim(),
        password: values.password,
        role: canCreateAdmin ? values.role : 'USER',
      });
      onCreated(created, values.password);
    } catch (err) {
      if (err.status === 401) {
        reportAuthError(err);
        return;
      }
      setErrors(err.fieldErrors || {});
      setFormError(err.message || 'Não foi possível criar a conta.');
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, input, hint) => (
    <div className="adm-field">
      <label className="adm-label" htmlFor={`new-user-${name}`}>
        {label}
      </label>
      {input}
      {errors[name] ? (
        <p id={`new-user-${name}-error`} className="adm-error" role="alert">
          {errors[name]}
        </p>
      ) : (
        hint && <p className="adm-hint">{hint}</p>
      )}
    </div>
  );

  const inputProps = (name) => ({
    id: `new-user-${name}`,
    className: 'adm-input',
    value: values[name],
    onChange: set(name),
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `new-user-${name}-error` : undefined,
  });

  return (
    <form className="adm-form adm-new-user" onSubmit={handleSubmit} noValidate>
      <h2 className="adm-new-user-title">Adicionar membro</h2>
      <div className="adm-new-user-grid">
        {field('name', 'Nome', <input ref={firstRef} type="text" maxLength={80} autoComplete="off" {...inputProps('name')} />)}
        {field('email', 'E-mail', <input type="email" maxLength={120} autoComplete="off" {...inputProps('email')} />)}
        {field(
          'password',
          'Senha provisória',
          <div className="adm-inline">
            <input type="text" maxLength={72} autoComplete="off" spellCheck={false} {...inputProps('password')} />
            <button
              type="button"
              className="adm-btn adm-btn--ghost"
              onClick={() => {
                setValues((v) => ({ ...v, password: generatePassword() }));
                setErrors((errs) => ({ ...errs, password: undefined }));
              }}
            >
              Gerar outra
            </button>
          </div>,
          'Passe essa senha para a pessoa. Ela pode trocar depois em "Meu perfil".',
        )}
        {canCreateAdmin &&
          field(
            'role',
            'Tipo de conta',
            <select {...inputProps('role')}>
              <option value="USER">Usuário</option>
              <option value="ADMIN">Admin</option>
            </select>,
          )}
      </div>

      {formError && (
        <p className="adm-error" role="alert">
          {formError}
        </p>
      )}

      <div className="adm-form-buttons">
        <button type="submit" className="adm-btn adm-btn--solid" disabled={saving}>
          {saving ? 'Criando…' : 'Criar conta'}
        </button>
        <button type="button" className="adm-btn adm-btn--text" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

// Aviso depois de criar: mostra os dados de acesso para copiar
function CreatedNotice({ user, password, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = `E-mail: ${user.email}\nSenha: ${password}`;
  return (
    <div className="adm-form-note adm-created" role="status">
      <p>
        <strong>Conta de {user.name} criada.</strong> Passe os dados de acesso para a pessoa:
      </p>
      <pre className="adm-created-credentials">{text}</pre>
      <div className="adm-form-buttons">
        <button
          type="button"
          className="adm-btn adm-btn--ghost"
          onClick={() =>
            navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? 'Copiado!' : 'Copiar'}
        </button>
        <button type="button" className="adm-btn adm-btn--text" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
}

/**
 * Tela "Usuários e admins".
 * - Dono do site: promove/rebaixa admins e libera (ou tira) de um admin a função de promover outros.
 * - Admin liberado pelo dono: promove usuários a admin e rebaixa admins comuns.
 * - Qualquer admin: cria contas de usuário e bane, desbane ou exclui usuários comuns.
 *   Banir ou excluir um admin segue a regra de rebaixar admins.
 * O servidor confere tudo de novo; os botões aqui só escondem o que a pessoa não pode fazer.
 */
function UsersManager() {
  const { notify, reportAuthError, me } = useAdmin();
  const [users, setUsers] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('');
  const [view, setView] = useState('all'); // 'all' | 'admins' | 'banned'
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState(null); // { user, password }
  // Confirmação aberta numa linha: { id, kind: 'ban' | 'delete' }
  const [confirming, setConfirming] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setLoadError(null);
    listUsers()
      .then(setUsers)
      .catch((err) => {
        if (!reportAuthError(err)) setLoadError(err.message);
      });
  }, [reportAuthError]);

  useEffect(load, [load]);

  const run = async (user, action, success, { removed = false } = {}) => {
    setBusyId(user.id);
    try {
      const saved = await action();
      setUsers((list) =>
        removed ? list.filter((u) => u.id !== user.id) : list.map((u) => (u.id === saved.id ? saved : u)),
      );
      setConfirming(null);
      notify(success);
    } catch (err) {
      // 403 aqui é regra de permissão (ex.: tentar mexer no dono), não "conta sem acesso ao painel":
      // só a sessão vencida (401) tira a pessoa do painel
      if (err.status === 401) reportAuthError(err);
      else notify(err.message || 'Não foi possível concluir.', 'error');
      load();
    } finally {
      setBusyId(null);
    }
  };

  const openConfirm = (id, kind) => {
    setConfirming({ id, kind });
    setReason('');
  };

  if (loadError) return <LoadError message={loadError} onRetry={load} />;
  if (!users) return <p className="adm-loading">Carregando…</p>;

  const isOwner = Boolean(me?.owner);
  const canManage = Boolean(me?.canManageAdmins);
  const term = filter.trim().toLowerCase();
  const shown = users.filter((u) => {
    if (view === 'admins' && u.role !== 'ADMIN') return false;
    if (view === 'banned' && !u.banned) return false;
    return !term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term);
  });
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const bannedCount = users.filter((u) => u.banned).length;

  // O que quem está logado pode fazer com cada conta (as mesmas regras do servidor)
  const mayChangeRole = (u) =>
    canManage && !u.owner && !u.banned && u.id !== me?.id && (isOwner || !u.canManageAdmins);
  const mayChangePermission = (u) => isOwner && !u.owner && u.role === 'ADMIN';
  const mayModerate = (u) =>
    !u.owner && u.id !== me?.id && (u.role !== 'ADMIN' || (canManage && (isOwner || !u.canManageAdmins)));

  return (
    <div className="adm-list-screen">
      <div className="adm-list-head">
        <p className="adm-count">
          {users.length} {users.length === 1 ? 'conta' : 'contas'} · {adminCount}{' '}
          {adminCount === 1 ? 'admin' : 'admins'}
          {bannedCount > 0 && ` · ${bannedCount} ${bannedCount === 1 ? 'banida' : 'banidas'}`}
        </p>
        <div className="adm-users-tools">
          <select
            className="adm-input adm-users-view"
            value={view}
            onChange={(e) => setView(e.target.value)}
            aria-label="Mostrar"
          >
            <option value="all">Todas</option>
            <option value="admins">Só admins</option>
            <option value="banned">Só banidas</option>
          </select>
          <input
            type="search"
            className="adm-input adm-users-search"
            placeholder="Buscar por nome ou e-mail"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Buscar usuários"
          />
          {!adding && (
            <button
              type="button"
              className="adm-btn adm-btn--solid"
              onClick={() => {
                setAdding(true);
                setCreated(null);
              }}
            >
              + Adicionar membro
            </button>
          )}
        </div>
      </div>

      {adding && (
        <AddUserForm
          canCreateAdmin={canManage}
          onCancel={() => setAdding(false)}
          onCreated={(user, password) => {
            setUsers((list) => [...list, user]);
            setAdding(false);
            setCreated({ user, password });
            notify(`Conta de ${user.name} criada.`);
          }}
        />
      )}

      {created && <CreatedNotice user={created.user} password={created.password} onClose={() => setCreated(null)} />}

      {!canManage && (
        <p className="adm-form-note">
          Você pode criar contas e banir usuários comuns. Promover, rebaixar ou banir admins é só com o dono do site
          (ou quem ele liberou).
        </p>
      )}

      {shown.length === 0 ? (
        <p className="adm-count">Nenhuma conta encontrada.</p>
      ) : (
        <ol className="adm-list">
          {shown.map((u) => {
            const busy = busyId === u.id;
            const admin = u.role === 'ADMIN';
            const confirmKind = confirming?.id === u.id ? confirming.kind : null;
            return (
              <li
                key={u.id}
                className={`adm-row adm-user-row${u.banned ? ' is-banned' : ''}`}
                aria-busy={busy}
              >
                <div className="adm-row-text">
                  <span className="adm-row-title">
                    {u.name}
                    {u.id === me?.id && <span className="adm-you"> (você)</span>}
                  </span>
                  <span className="adm-row-sub">{u.email}</span>
                  {u.banned && (
                    <span className="adm-row-sub adm-ban-info">
                      Banida{u.bannedAt ? ` em ${formatDate(u.bannedAt)}` : ''}
                      {u.banReason ? ` · ${u.banReason}` : ''}
                    </span>
                  )}
                </div>

                <div className="adm-badges">
                  {u.banned ? (
                    <span className="adm-status is-danger">Banida</span>
                  ) : u.owner ? (
                    <span className="adm-status is-on">Dono</span>
                  ) : (
                    <span className={`adm-status${admin ? ' is-on' : ''}`}>{admin ? 'Admin' : 'Usuário'}</span>
                  )}
                  {!u.owner && u.canManageAdmins && <span className="adm-status">Promove admins</span>}
                </div>

                <div className="adm-row-actions">
                  {mayChangePermission(u) && (
                    <label className="adm-check" title="Liberar para esta pessoa promover e rebaixar admins">
                      <input
                        type="checkbox"
                        checked={u.canManageAdmins}
                        disabled={busy}
                        onChange={(e) =>
                          run(
                            u,
                            () => setUserPermission(u.id, e.target.checked),
                            e.target.checked
                              ? `${u.name} agora pode promover admins.`
                              : `${u.name} não pode mais promover admins.`,
                          )
                        }
                      />
                      Pode promover admins
                    </label>
                  )}
                  {mayChangeRole(u) && (
                    <button
                      type="button"
                      className={`adm-btn ${admin ? 'adm-btn--text adm-btn--danger-text' : 'adm-btn--ghost'}`}
                      disabled={busy}
                      onClick={() =>
                        run(
                          u,
                          () => setUserRole(u.id, admin ? 'USER' : 'ADMIN'),
                          admin ? `${u.name} não é mais admin.` : `${u.name} agora é admin.`,
                        )
                      }
                    >
                      {admin ? 'Tirar admin' : 'Tornar admin'}
                    </button>
                  )}
                  {u.banned && !u.owner && u.id !== me?.id && (
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost"
                      disabled={busy}
                      onClick={() => run(u, () => unbanUser(u.id), `${u.name} foi desbanida e pode entrar de novo.`)}
                    >
                      Desbanir
                    </button>
                  )}
                  {mayModerate(u) && !u.banned && (
                    <button
                      type="button"
                      className="adm-btn adm-btn--text adm-btn--danger-text"
                      disabled={busy}
                      aria-expanded={confirmKind === 'ban'}
                      onClick={() => openConfirm(u.id, 'ban')}
                    >
                      Banir
                    </button>
                  )}
                  {mayModerate(u) && (
                    <button
                      type="button"
                      className="adm-btn adm-btn--text adm-btn--danger-text"
                      disabled={busy}
                      aria-expanded={confirmKind === 'delete'}
                      onClick={() => openConfirm(u.id, 'delete')}
                    >
                      Excluir
                    </button>
                  )}
                </div>

                {confirmKind === 'ban' && (
                  <form
                    className="adm-row-confirm"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(u, () => banUser(u.id, reason.trim()), `${u.name} foi banida.`);
                    }}
                  >
                    <p>
                      <strong>Banir {u.name}?</strong> A pessoa sai do site na hora e não consegue mais entrar
                      {admin ? ', e perde o acesso de admin' : ''}. Dá para desbanir depois.
                    </p>
                    <div className="adm-inline">
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Motivo (opcional, só aparece aqui no painel)"
                        maxLength={MAX_REASON}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        aria-label="Motivo do banimento"
                        autoFocus
                      />
                      <button type="submit" className="adm-btn adm-btn--danger" disabled={busy}>
                        Banir
                      </button>
                      <button type="button" className="adm-btn adm-btn--text" onClick={() => setConfirming(null)}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {confirmKind === 'delete' && (
                  <div className="adm-row-confirm" role="group" aria-label="Confirmar exclusão">
                    <p>
                      <strong>Excluir a conta de {u.name} de vez?</strong> Não dá para desfazer. O e-mail fica livre
                      para um novo cadastro. Se quer só impedir a pessoa de entrar, use <em>Banir</em>.
                    </p>
                    <div className="adm-inline">
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger"
                        disabled={busy}
                        autoFocus
                        onClick={() =>
                          run(u, () => deleteUser(u.id), `Conta de ${u.name} excluída.`, { removed: true })
                        }
                      >
                        Excluir conta
                      </button>
                      <button type="button" className="adm-btn adm-btn--text" onClick={() => setConfirming(null)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default UsersManager;
