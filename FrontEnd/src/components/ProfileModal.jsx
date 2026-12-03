import { useEffect, useRef, useState } from 'react';
import { ApiError, changePassword, updateProfile } from '../services/authApi.js';
import './AuthModal.css';
import './ProfileModal.css';

const MIN_NAME = 2;
const MAX_NAME = 80;
const MIN_PASSWORD = 8;
const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirm: '' };

// Iniciais para o avatar: "Ana Paula Souza" → "AS"
export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function roleLabel(user) {
  if (user.owner) return 'Dono do site';
  if (user.role === 'ADMIN') return 'Administrador';
  return 'Cliente';
}

function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function validatePasswords(values) {
  const errors = {};
  if (!values.currentPassword) errors.currentPassword = 'Informe a senha atual.';
  if (values.newPassword.length < MIN_PASSWORD)
    errors.newPassword = `A nova senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  else if (values.newPassword === values.currentPassword)
    errors.newPassword = 'Escolha uma senha diferente da atual.';
  if (values.confirm !== values.newPassword) errors.confirm = 'As senhas não conferem.';
  return errors;
}

function FieldError({ id, text }) {
  return text ? (
    <span id={id} className="auth-error">
      {text}
    </span>
  ) : null;
}

// ----- Aba "Meus dados": informações da conta + nome de exibição -----
function DetailsTab({ user, onUserChange, onExpired }) {
  const [name, setName] = useState(user.name || '');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const cleaned = name.trim().replace(/\s+/g, ' ');
  const changed = cleaned !== (user.name || '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaved(false);
    if (cleaned.length < MIN_NAME || cleaned.length > MAX_NAME) {
      setError(`Use entre ${MIN_NAME} e ${MAX_NAME} caracteres.`);
      return;
    }
    if (!changed) return;
    setSaving(true);
    try {
      const fresh = await updateProfile(cleaned);
      onUserChange(fresh);
      setName(fresh.name);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onExpired?.();
        return;
      }
      setError(err.fieldErrors?.name || '');
      setFormError(err.fieldErrors?.name ? '' : err.message || 'Algo deu errado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <dl className="profile-info">
        <div>
          <dt>E-mail</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Tipo de conta</dt>
          <dd>{roleLabel(user)}</dd>
        </div>
        <div>
          <dt>Membro desde</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </div>
      </dl>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-field" htmlFor="profile-name">
          <span>Nome de exibição</span>
          <input
            id="profile-name"
            type="text"
            autoComplete="name"
            maxLength={MAX_NAME}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
              setSaved(false);
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'profile-name-error' : 'profile-name-hint'}
          />
          {error ? (
            <FieldError id="profile-name-error" text={error} />
          ) : (
            <small id="profile-name-hint" className="profile-hint">
              É assim que a gente te chama no site.
            </small>
          )}
        </label>

        {formError && (
          <p className="auth-form-error" role="alert">
            {formError}
          </p>
        )}
        {saved && (
          <p className="profile-success" role="status">
            Nome atualizado.
          </p>
        )}

        <button type="submit" className="btn-pill btn-pill--solid auth-submit" disabled={saving || !changed}>
          {saving ? 'Salvando…' : 'Salvar nome'}
        </button>
      </form>
    </>
  );
}

// ----- Aba "Senha": troca de senha -----
function PasswordTab({ onExpired }) {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const setField = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
    setDone(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validatePasswords(values);
    setErrors(found);
    setFormError('');
    setDone(false);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      setValues(EMPTY_PASSWORDS);
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onExpired?.();
        return;
      }
      setErrors(err.fieldErrors || {});
      setFormError(err.message || 'Algo deu errado.');
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name, label, autoComplete, ref) => (
    <label className="auth-field" htmlFor={`pw-${name}`}>
      <span>{label}</span>
      <input
        ref={ref}
        id={`pw-${name}`}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={values[name]}
        onChange={setField(name)}
        aria-invalid={errors[name] ? 'true' : undefined}
        aria-describedby={errors[name] ? `pw-${name}-error` : undefined}
      />
      <FieldError id={`pw-${name}-error`} text={errors[name]} />
    </label>
  );

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {field('currentPassword', 'Senha atual', 'current-password', firstRef)}
      {field('newPassword', 'Nova senha', 'new-password')}
      {field('confirm', 'Confirmar nova senha', 'new-password')}

      <label className="auth-check" htmlFor="pw-show">
        <input id="pw-show" type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        <span>Mostrar senhas</span>
      </label>

      {formError && (
        <p className="auth-form-error" role="alert">
          {formError}
        </p>
      )}
      {done && (
        <p className="profile-success" role="status">
          Senha trocada. Use a nova senha da próxima vez que entrar.
        </p>
      )}

      <button type="submit" className="btn-pill btn-pill--solid auth-submit" disabled={submitting}>
        {submitting ? 'Aguarde…' : 'Salvar nova senha'}
      </button>
    </form>
  );
}

/**
 * Área "Meu perfil" para quem está logado (no site e no painel).
 * user: quem está logado | onUserChange(user): dados novos vieram do servidor
 * onExpired: sessão venceu (401), quem chamou faz o logout | onLogout: botão "Sair da conta"
 */
function ProfileModal({ user, onClose, onUserChange, onExpired, onLogout }) {
  const [tab, setTab] = useState('details');
  const closeRef = useRef(null);

  // Esc fecha, trava o scroll do fundo
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  if (!user) return null;

  return (
    <div className="auth-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="auth-card profile-card" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <button ref={closeRef} type="button" className="auth-close" onClick={onClose} aria-label="Fechar">
          ×
        </button>

        <div className="profile-head">
          <span className="profile-avatar" aria-hidden="true">
            {initials(user.name)}
          </span>
          <div className="profile-id">
            <h2 id="profile-title" className="profile-name">
              {user.name}
            </h2>
            <p className="profile-email">{user.email}</p>
          </div>
          {user.role === 'ADMIN' && <span className="profile-badge">{user.owner ? 'Dono' : 'Admin'}</span>}
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Seções do perfil">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'details'}
            className={tab === 'details' ? 'is-active' : undefined}
            onClick={() => setTab('details')}
          >
            Meus dados
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'password'}
            className={tab === 'password' ? 'is-active' : undefined}
            onClick={() => setTab('password')}
          >
            Senha
          </button>
        </div>

        <div role="tabpanel">
          {tab === 'details' ? (
            <DetailsTab user={user} onUserChange={onUserChange} onExpired={onExpired} />
          ) : (
            <PasswordTab onExpired={onExpired} />
          )}
        </div>

        {onLogout && (
          <button type="button" className="profile-logout" onClick={onLogout}>
            Sair da conta
          </button>
        )}
      </div>
    </div>
  );
}

export default ProfileModal;
