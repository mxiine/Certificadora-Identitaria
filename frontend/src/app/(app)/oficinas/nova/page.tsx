'use client';

import { useRouter } from 'next/navigation';

import { OficinaForm } from '@/components/OficinaForm';
import {
  Carregando,
  PageHeader,
  SemPermissao,
} from '@/components/ui';

import { useAuth } from '@/lib/auth';
import { oficinasApi } from '@/lib/oficinas';

export default function NovaOficina() {
  const { usuario, ready } = useAuth();
  const router = useRouter();

  // Aguarda a restauração da sessão.
  if (!ready) {
    return <Carregando />;
  }

  // Somente coordenadores podem cadastrar oficinas.
  if (usuario?.perfil !== 'COORDENADOR') {
    return <SemPermissao />;
  }

  return (
    <>
      <PageHeader
        titulo="Nova oficina"
        descricao="Depois de salvar, você vincula os voluntários e registra os atendimentos."
      />

      <OficinaForm
        rotuloBotao="Salvar oficina"
        onCancel={() => router.push('/oficinas')}
        onSubmit={async (dto) => {
          const oficina = await oficinasApi.criar(dto);

          router.replace(`/oficinas/${oficina.id}`);
        }}
      />
    </>
  );
}