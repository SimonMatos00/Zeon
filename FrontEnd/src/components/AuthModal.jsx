import { useEffect, useRef, useState } from 'react';
import { ApiError, login, register } from '../services/authApi.js';
import './AuthModal.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

// Validação no navegador (o back end valida de novo — nunca confie só nesta)
function validate(mode, values) {
  const errors = {};
  if (mode === 'register' && values.name.trim().length < 2) errors.name = 'Informe seu nome.';
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Informe um e-mail válido.';
  if (mode === 'login' && !values.password) errors.password = 'Informe sua senha.';
  if (mode === 'register') {
    if (values.password.length < MIN_PASSWORD) errors.password = `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
    if (values.confirm !== values.password) errors.confirm = 'As senhas não conferem.';
    if (!values.terms) errors.terms = 'Você precisa aceitar os termos.';
  }
  return errors;
}

const EMPTY = { name: '', email: '', password: '', confirm: '', terms: false };

/**
 * Janela de login/cadastro (esboço). mode: 'login' | 'register'.
 * onSuccess(user) é chamado após entrar ou se cadastrar com sucesso.
 * notice (opcional): frase curta embaixo do título explicando por que pedimos o login.
 */
function AuthModal({ mode, onModeChange, onClose, onSuccess, notice }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const firstFieldRef = useRef(null);
  const isRegister = mode === 'register';

  // Fecha com Esc, trava o scroll do site e foca o primeiro campo
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  // Ao trocar de aba: limpa erros e foca o primeiro campo
  useEffect(() => {
    setErrors({});
    setFormError('');
    firstFieldRef.current?.focus();
  }, [mode]);

  const setField = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(mode, values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const email = values.email.trim();
      const user = isRegister
        ? await register(values.name.trim(), email, values.password)
        : await login(email, values.password);
      onSuccess(user);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors || {});
        setFormError(err.message);
      } else {
        setFormError('Algo deu errado. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (field) => ({
    id: `auth-${field}`,
    value: values[field],
    onChange: setField(field),
    'aria-invalid': errors[field] ? 'true' : undefined,
    'aria-describedby': errors[field] ? `auth-${field}-error` : undefined,
  });

  const fieldError = (field) =>
    errors[field] && (
      <span id={`auth-${field}-error`} className="auth-error">
        {errors[field]}
      </span>
    );

  return (
    <div className="auth-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="auth-close" onClick={onClose} aria-label="Fechar">
          ×
        </button>

        <span className="zeon auth-brand">Zeon</span>
        <h2 id="auth-title" className={`auth-title${notice ? ' auth-title--with-notice' : ''}`}>
          {isRegister ? 'Crie sua conta' : 'Bem-vindo de volta'}
        </h2>
        {/* Por que a janela abriu (ex.: veio do "Fale agora") */}
        {notice && <p className="auth-notice">{notice}</p>}

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={!isRegister ? 'is-active' : undefined}
            onClick={() => onModeChange('login')}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={isRegister ? 'is-active' : undefined}
            onClick={() => onModeChange('register')}
          >
            Cadastrar
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <label className="auth-field" htmlFor="auth-name">
              <span>Nome</span>
              <input ref={firstFieldRef} type="text" autoComplete="name" {...fieldProps('name')} />
              {fieldError('name')}
            </label>
          )}

          <label className="auth-field" htmlFor="auth-email">
            <span>E-mail</span>
            <input
              ref={isRegister ? null : firstFieldRef}
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              {...fieldProps('email')}
            />
            {fieldError('email')}
          </label>

          <label className="auth-field" htmlFor="auth-password">
            <span>Senha</span>
            <div className="auth-password">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                {...fieldProps('password')}
              />
              <button
                type="button"
                className="auth-show"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {fieldError('password')}
          </label>

          {isRegister && (
            <>
              <label className="auth-field" htmlFor="auth-confirm">
                <span>Confirmar senha</span>
                <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...fieldProps('confirm')} />
                {fieldError('confirm')}
              </label>

              <label className="auth-check" htmlFor="auth-terms">
                <input id="auth-terms" type="checkbox" checked={values.terms} onChange={setField('terms')} />
                <span>Li e aceito os termos de uso e a política de privacidade</span>
              </label>
              {fieldError('terms')}
            </>
          )}

          {formError && (
            <p className="auth-form-error" role="alert">
              {formError}
            </p>
          )}

          <button type="submit" className="btn-pill btn-pill--solid auth-submit" disabled={submitting}>
            {submitting ? 'Aguarde…' : isRegister ? 'Criar conta' : 'Entrar'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Já tem uma conta?' : 'Ainda não tem conta?'}{' '}
          <button type="button" onClick={() => onModeChange(isRegister ? 'login' : 'register')}>
            {isRegister ? 'Entrar' : 'Cadastre-se'}
          </button>
        </p>
      </div>
    </div>
  );
}

export default AuthModal;
