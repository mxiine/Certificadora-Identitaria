import { API_URL } from './config';
import type {
  Atendimento,
  EditarVoluntario,
  Indicadores,
  LoginResponse,
  NovaOficina,
  NovoVoluntario,
  Oficina,
  PapelVinculo,
  StatusVoluntario,
  Voluntario,
  Vinculo,
} from './types';

export const SESSION_KEY = 'trama.session';
export const UNAUTHORIZED_EVENT = 'trama:unauthorized';

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw).token as string) : null;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  let res: Response;

  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está no ar.',
      0,
    );
  }

  if (!res.ok) {
    let message = 'Algo deu errado. Tente novamente.';

    try {
      const body = await res.json();
      message = Array.isArray(body.message)
        ? body.message.join(' · ')
        : body.message ?? message;
    } catch {
      // Algumas respostas de erro podem não conter JSON.
    }

    if (res.status === 401 && token && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    if (res.status === 403) {
      message = 'Você não tem permissão para fazer isso.';
    }

    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export const api = {
  // Autenticação
  login: (email: string, senha: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha }),
    }),

  // Indicadores do painel
  indicadores: (periodo?: 6 | 12) =>
    request<Indicadores>(
      `/indicadores${periodo !== undefined ? `?periodo=${periodo}` : ''}`,
    ),

  // Voluntários
  listarVoluntarios: (status?: StatusVoluntario) =>
    request<Voluntario[]>(
      `/voluntarios${status ? `?status=${status}` : ''}`,
    ),

  buscarVoluntario: (id: string) =>
    request<Voluntario>(`/voluntarios/${id}`),

  criarVoluntario: (dto: NovoVoluntario) =>
    request<Voluntario>('/voluntarios', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  editarVoluntario: (id: string, dto: EditarVoluntario) =>
    request<Voluntario>(`/voluntarios/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  desligarVoluntario: (id: string) =>
    request<Voluntario>(`/voluntarios/${id}/desligar`, {
      method: 'PATCH',
    }),

  // Oficinas
  listarOficinas: () =>
    request<Oficina[]>('/oficinas'),

  buscarOficina: (id: string) =>
    request<Oficina>(`/oficinas/${id}`),

  criarOficina: (dto: NovaOficina) =>
    request<Oficina>('/oficinas', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  editarOficina: (id: string, dto: Partial<NovaOficina>) =>
    request<Oficina>(`/oficinas/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  excluirOficina: (id: string) =>
    request<Oficina>(`/oficinas/${id}`, {
      method: 'DELETE',
    }),

  // Vínculos entre voluntários e oficinas
  listarVinculosDaOficina: (oficinaId: string) =>
    request<Vinculo[]>(`/oficinas/${oficinaId}/vinculos`),

  listarVinculosDoVoluntario: (voluntarioId: string) =>
    request<Array<Vinculo & { oficina: Oficina }>>(
      `/voluntarios/${voluntarioId}/vinculos`,
    ),

  criarVinculo: (
    oficinaId: string,
    dto: {
      voluntarioId: string;
      papel: PapelVinculo;
      horas: number;
    },
  ) =>
    request<Vinculo>(`/oficinas/${oficinaId}/vinculos`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  editarVinculo: (
    id: string,
    dto: { papel: PapelVinculo; horas: number },
  ) =>
    request<Vinculo>(`/vinculos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  removerVinculo: (id: string) =>
    request<Vinculo>(`/vinculos/${id}`, {
      method: 'DELETE',
    }),

  // Atendimentos
  listarAtendimentosDaOficina: (oficinaId: string) =>
    request<Atendimento[]>(`/oficinas/${oficinaId}/atendimentos`),

  criarAtendimento: (
    oficinaId: string,
    dto: Omit<Atendimento, 'id' | 'oficinaId'>,
  ) =>
    request<Atendimento>(`/oficinas/${oficinaId}/atendimentos`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  removerAtendimento: (id: string) =>
    request<Atendimento>(`/atendimentos/${id}`, {
      method: 'DELETE',
    }),
};
