// Comunicação do painel de ADM com o back end.
// Os endereços seguem o "Contrato da API do ADM".
//
// Por padrão o painel conversa com o back end (Spring Boot, porta 8080, via proxy do Vite).
// Para testar o painel sem o back end, crie um arquivo .env na raiz com a linha:
//   VITE_ADMIN_MOCK=true
// e reinicie o "npm run dev". Os dados simulados ficam salvos neste navegador.

import { AUTH_KEY } from '../hooks/useIntro.jsx';
import { ApiError } from './authApi.js';
import { mockRequest } from '../admin/mockServer.js';

export const USE_MOCK = import.meta.env.VITE_ADMIN_MOCK === 'true';

function getToken() {
  try {
    return localStorage.getItem(AUTH_KEY);
  } catch {
    return null;
  }
}

async function request(method, path, body) {
  if (USE_MOCK) return mockRequest(method, path, body);

  const isForm = body instanceof FormData;
  const token = getToken();
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        // no envio de arquivo o navegador monta o Content-Type sozinho (com o "boundary")
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente em instantes.', 0);
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback =
      {
        401: 'Sua sessão expirou. Entre de novo.',
        403: 'Esta conta não tem acesso ao painel.',
        // endereço que o servidor não conhece: quase sempre é o servidor rodando uma versão antiga
        404: 'O servidor não reconheceu esta ação. Reinicie o servidor Java e tente de novo.',
        405: 'O servidor não reconheceu esta ação. Reinicie o servidor Java e tente de novo.',
        413: 'Arquivo grande demais.',
        415: 'Formato de arquivo não aceito.',
      }[response.status] ||
      (response.status >= 500 ? 'Servidor indisponível no momento. Tente novamente mais tarde.' : 'Algo deu errado.');
    throw new ApiError(data?.message || fallback, response.status, data?.fieldErrors);
  }
  return data;
}

// ----- Textos e vídeo do site -----
// section: 'entry' (Início) | 'hero' | 'about' (Sobre nós)
export const getContent = () => request('GET', '/content');
export const saveContent = (section, data) => request('PUT', `/admin/content/${section}`, data);

// ----- Listas (equipe e portfólio) -----
// collection: 'team' | 'portfolio/design' | 'portfolio/web' | 'portfolio/video'
export const listItems = (collection) => request('GET', `/admin/${collection}`);
export const createItem = (collection, data) => request('POST', `/admin/${collection}`, data);
export const updateItem = (collection, id, data) => request('PUT', `/admin/${collection}/${id}`, data);
export const deleteItem = (collection, id) => request('DELETE', `/admin/${collection}/${id}`);
export const reorderItems = (collection, ids) => request('PUT', `/admin/${collection}/order`, { ids });

// ----- Usuários e admins (fora do contrato v2: endereços extras do back end) -----
// GET lista todos | PUT role { role: 'ADMIN' | 'USER' } | PUT permissions { canManageAdmins }
export const listUsers = () => request('GET', '/admin/users');
export const setUserRole = (id, role) => request('PUT', `/admin/users/${id}/role`, { role });
export const setUserPermission = (id, canManageAdmins) =>
  request('PUT', `/admin/users/${id}/permissions`, { canManageAdmins });
// POST { name, email, password, role } → 201 com a conta | PUT ban { reason? } | DELETE ban (desbane)
// DELETE /admin/users/{id} → 204 (exclui de vez)
export const createUser = (data) => request('POST', '/admin/users', data);
export const banUser = (id, reason) => request('PUT', `/admin/users/${id}/ban`, { reason });
export const unbanUser = (id) => request('DELETE', `/admin/users/${id}/ban`);
export const deleteUser = (id) => request('DELETE', `/admin/users/${id}`);

// ----- Arquivos -----
// Devolve { url, kind, contentType, size, width?, height? }
export function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return request('POST', '/admin/uploads', form);
}
