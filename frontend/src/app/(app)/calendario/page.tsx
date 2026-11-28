'use client';

import { Calendario } from '@/components/Calendario';
import {
  Carregando,
  Erro,
  PageHeader,
} from '@/components/ui';
import { useDadosOficinas } from '@/lib/hooks';

export default function PaginaCalendario() {
  const {
    oficinas,
    carregando,
    erro,
    recarregar,
  } = useDadosOficinas();

  return (
    <>
      <PageHeader
        titulo="Calendário"
        descricao="Oficinas por dia. Selecione um dia para ver os detalhes."
      />

      <Erro mensagem={erro} />

      {carregando && <Carregando />}

      {!carregando && erro && (
        <button
          type="button"
          className="btn-primary mt-3"
          onClick={() => void recarregar()}
        >
          Tentar novamente
        </button>
      )}

      {!carregando && !erro && (
        <Calendario oficinas={oficinas ?? []} />
      )}
    </>
  );
}