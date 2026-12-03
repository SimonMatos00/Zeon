// Comunicação com o back end (Java / Spring Boot).
// Em desenvolvimento, o Vite repassa /api para http://localhost:8080 (ver vite.config.js).
//
// Contrato esperado da API:
//   POST /api/auth/register  { name, email, password }  → 201 { token, user: { id, name, email } }
//   POST /api/auth/login     { email, password }        → 200 { token, user: { id, name, email } }
//   Erros: { message, fieldErrors?: { campo: "mensagem" } }
//     400 dados inválidos (inclui e-mail já cadastrado em fieldErrors.email) | 401 e-mail ou senha incorretos

import { AUTH_KEY } from '../hooks/useIntro.jsx';

const USER_KEY = 'zeon_user';

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function post(path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente em instantes.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // sem JSON = o back end nem respondeu (ex.: servidor Java desligado)
    const fallback =
      response.status >= 500 ? 'Servidor indisponível no momento. Tente novamente mais tarde.' : 'Algo deu errado.';
    throw new ApiError(data?.message || fallback, response.status, data?.fieldErrors);
  }
  return data;
}

function saveSession({ token, user }) {
  try {
    localStorage.setItem(AUTH_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // sem armazenamento: a sessão dura só até recarregar
  }
}

export async function login(email, password) {
  const session = await post('/auth/login', { email, password });
  saveSession(session);
  return session.user;
}

export async function register(name, email, password) {
  const session = await post('/auth/register', { name, email, password });
  saveSession(session);
  return session.user;
}

// PUT com o token de quem está logado. Devolve o JSON da resposta (ou null em 204).
async function putAuthed(path, body) {
  let token = null;
  try {
    token = localStorage.getItem(AUTH_KEY);
  } catch {
    // sem armazenamento: sem sessão
  }
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente em instantes.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.ok) return data;
  const fallback =
    response.status === 401
      ? 'Sua sessão expirou. Entre de novo.'
      : response.status >= 500
        ? 'Servidor indisponível no momento. Tente novamente mais tarde.'
        : 'Algo deu errado.';
  throw new ApiError(data?.message || fallback, response.status, data?.fieldErrors);
}

/**
 * Troca a senha de quem está logado: PUT /api/auth/password { currentPassword, newPassword } → 204.
 * Senha atual errada volta como 400 com fieldErrors.currentPassword.
 */
export async function changePassword(currentPassword, newPassword) {
  await putAuthed('/auth/password', { currentPassword, newPassword });
}

/**
 * Muda o nome de exibição: PUT /api/auth/profile { name } → 200 com o usuário atualizado.
 * Atualiza também o que fica salvo no navegador.
 */
export async function updateProfile(name) {
  const user = await putAuthed('/auth/profile', { name });
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // sem armazenamento: só não fica salvo
  }
  return user;
}

/**
 * Busca de novo os dados de quem está logado (GET /api/auth/me): o papel pode ter mudado
 * depois do login (ex.: alguém promoveu a conta a admin). Atualiza o que fica salvo no navegador.
 * Devolve o usuário atualizado, null se a sessão venceu, ou o salvo se o servidor não respondeu.
 */
export async function refreshCurrentUser() {
  let token;
  try {
    token = localStorage.getItem(AUTH_KEY);
  } catch {
    return getCurrentUser();
  }
  if (!token) return null;
  try {
    const response = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (response.status === 401) {
      logout();
      return null;
    }
    if (!response.ok) return getCurrentUser();
    const user = await response.json();
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  } catch {
    return getCurrentUser();
  }
}

export function logout() {
  try {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // nada a fazer
  }
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}
