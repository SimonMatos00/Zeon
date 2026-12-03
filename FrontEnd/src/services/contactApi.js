// Envio da ideia do cliente (seção "Vamos conversar") para o back end.
// Só pessoas logadas enviam: o token do login vai no cabeçalho Authorization.
//
// Contrato esperado da API:
//   POST /api/contact  { services: ["Design Gráfico", ...], message }
//     cabeçalho: Authorization: Bearer <token>
//     → 201 { id }
//   Erros: { message, fieldErrors?: { campo: "mensagem" } }
//     400 dados inválidos | 401 sessão expirada ou sem login

import { AUTH_KEY } from '../hooks/useIntro.jsx';
import { ApiError } from './authApi.js';

export async function sendIdea({ services, message }) {
  let token = null;
  try {
    token = localStorage.getItem(AUTH_KEY);
  } catch {
    // sem armazenamento: segue sem token (o back end responde 401)
  }

  let response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ services, message }),
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente em instantes.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback =
      response.status === 401
        ? 'Sua sessão expirou. Entre de novo para enviar sua ideia.'
        : response.status >= 500
          ? 'Servidor indisponível no momento. Tente novamente mais tarde.'
          : 'Algo deu errado.';
    throw new ApiError(data?.message || fallback, response.status, data?.fieldErrors);
  }
  return data;
}
