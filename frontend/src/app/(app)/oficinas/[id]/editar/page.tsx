'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { OficinaForm } from '@/components/OficinaForm';
import {
  Carregando,
  Erro,
  PageHeader,
  SemPermissao,
  Vazio,
} from '@/components/ui';

import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { oficinasApi } from '@/lib/oficinas';

import type { Oficina, NovaOficina } from '@/lib/types';

export default function EditarOficina() {
  const { id } = useParams<{ id: string }>();
  const { usuario, ready } = useAuth();
  const router = useRouter();

  const [o, setO] = useState<Oficina | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [proibido, setProibido] = useState(false);

  // Busca os dados da oficina na API.
  const carregar = useCallback(async () => {
    setErro(null);
    setProibido(false);

    try {
      const oficina = await oficinasApi.buscar(id);
      setO(oficina);

    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setProibido(true);
      } else {
        setErro(
          e instanceof Error
            ? e.message
            : 'Não foi possível carregar a oficina.'
        );
      }
    }
  }, [id]);

  // Aguarda a autenticação antes de carregar a oficina.
  useEffect(() => {
    if (ready && usuario?.perfil === 'COORDENADOR') {
      void carregar();
    }
  }, [ready, usuario?.perfil, carregar]);

  // Aguarda a restauração da sessão.
  if (!ready) {
    return <Carregando />;
  }

  // Somente coordenadores podem editar oficinas.
  if (usuario?.perfil !== 'COORDENADOR') {
    return <SemPermissao />;
  }

  if (proibido) {
    return <SemPermissao />;
  }

  // Exibe carregamento ou erro da API.
  if (o === undefined) {
    if (erro) {
      return (
        <div className="space-y-4">
          <Erro mensagem={erro} />

          <button
            type="button"
            className="btn-primary"
            onClick={() => void carregar()}
          >
            Tentar novamente
          </button>
        </div>
      );
    }

    return <Carregando />;
  }

  // Oficina não encontrada.
  if (o === null) {
    return (
      <Vazio
        titulo="Oficina não encontrada"
        texto="Ela pode ter sido removida."
        acao={
          <button
            className="btn-primary"
            onClick={() => router.push('/oficinas')}
          >
            Voltar às oficinas
          </button>
        }
      />
    );
  }

  // Monta somente os campos aceitos pelo DTO do backend.
  // Os totais de crianças e voluntários são calculados pelo backend.
  const inicial: NovaOficina = {
    tema: o.tema,
    descricao: o.descricao,
    data: o.data,
    horaInicio: o.horaInicio,
    horas: o.horas,
    local: o.local,
    professor: o.professor,
  };

  return (
    <>
      <PageHeader
        titulo="Editar oficina"
        descricao={o.tema}
      />

      <OficinaForm
        inicial={inicial}
        rotuloBotao="Salvar alterações"
        onCancel={() => router.push(`/oficinas/${id}`)}
        onSubmit={async (dto) => {
          await oficinasApi.editar(id, dto);
          router.replace(`/oficinas/${id}`);
        }}
      />
    </>
  );
}