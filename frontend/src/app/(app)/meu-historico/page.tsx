'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import {
  Badge,
  Carregando,
  Erro,
  Metrica,
  PageHeader,
  Vazio,
} from '@/components/ui';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dataBR, horasBR } from '@/lib/format';

import {
  horasDoVoluntario,
  rotuloPapel,
  vinculosApi,
} from '@/lib/oficinas';

import { baixarTermo } from '@/lib/termo';

import type {
  Oficina,
  Vinculo,
  Voluntario,
} from '@/lib/types';

type ItemHistorico = {
  vinculo: Vinculo;
  oficina: Oficina;
};

export default function MeuHistorico() {
  const { usuario } = useAuth();
  const voluntarioId = usuario?.voluntarioId;

  const [v, setV] = useState<Voluntario | null>(null);
  const [itens, setItens] = useState<ItemHistorico[]>([]);

  const [erro, setErro] = useState<string | null>(null);
  const [erroHistorico, setErroHistorico] =
    useState<string | null>(null);

  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    if (!voluntarioId) {
      setCarregando(false);

      return () => {
        ativo = false;
      };
    }

    // Após a verificação, o identificador é uma string válida.
    const idVoluntario: string = voluntarioId;

    setCarregando(true);
    setErro(null);
    setErroHistorico(null);
    setV(null);
    setItens([]);

    async function carregar() {
      const [resultadoVoluntario, resultadoHistorico] =
        await Promise.allSettled([
          api.buscarVoluntario(idVoluntario),
          vinculosApi.doVoluntario(idVoluntario),
        ]);

      if (!ativo) return;

      if (resultadoVoluntario.status === 'fulfilled') {
        setV(resultadoVoluntario.value);
      } else {
        setErro(
          resultadoVoluntario.reason instanceof Error
            ? resultadoVoluntario.reason.message
            : 'Não foi possível carregar seu cadastro.',
        );
      }

      if (resultadoHistorico.status === 'fulfilled') {
        setItens(resultadoHistorico.value);
      } else {
        setErroHistorico(
          resultadoHistorico.reason instanceof Error
            ? resultadoHistorico.reason.message
            : 'Não foi possível carregar seu histórico.',
        );
      }

      setCarregando(false);
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [voluntarioId]);

  if (!voluntarioId) {
    return (
      <>
        <PageHeader titulo="Meu histórico" />

        <Vazio
          titulo="Não encontramos seu cadastro de voluntário"
          texto="O login não informou a qual voluntário ele pertence. Peça à coordenação para conferir seu cadastro."
        />
      </>
    );
  }

  if (carregando) {
    return <Carregando texto="Carregando seu histórico..." />;
  }

  if (!v) {
    return (
      <>
        <PageHeader titulo="Meu histórico" />
        <Erro mensagem={erro ?? 'Não foi possível carregar seu cadastro.'} />
      </>
    );
  }

  const oficinas = itens.map((item) => item.oficina);

  const horas = horasDoVoluntario(
    v,
    itens.map((item) => item.vinculo),
  );

  const historicoDisponivel = erroHistorico === null;

  return (
    <>
      <PageHeader
        titulo={`Olá, ${v.nome.split(' ')[0]}`}
        descricao="Seu histórico no ELLP. Baixe o termo de voluntariado quando precisar."
        acao={
          <button
            type="button"
            className="btn-accent"
            disabled={!historicoDisponivel}
            onClick={() => baixarTermo(v, oficinas, horas)}
          >
            Baixar meu termo (PDF)
          </button>
        }
      />

      <Erro mensagem={erro} />
      <Erro mensagem={erroHistorico} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Metrica
          destaque
          valor={historicoDisponivel ? horasBR(horas) : '—'}
          rotulo="horas de voluntariado"
        />

        <Metrica
          valor={historicoDisponivel ? oficinas.length : '—'}
          rotulo="oficinas em que atuou"
        />

        <div className="card flex flex-col justify-center gap-2">
          <Badge ativo={v.status === 'ATIVO'} />

          <p className="text-sm text-blue-700">
            Desde {dataBR(v.dataEntrada)}
            {v.dataSaida
              ? ` até ${dataBR(v.dataSaida)}`
              : ''}
          </p>
        </div>
      </div>

      <section className="card mt-6">
        <h2 className="mb-3 text-lg font-semibold text-blue-900">
          Oficinas
        </h2>

        {historicoDisponivel && oficinas.length === 0 ? (
          <p className="text-sm text-blue-700">
            Ainda não há oficinas registradas para você.
          </p>
        ) : historicoDisponivel ? (
          <ul className="divide-y divide-blue-100">
            {itens.map(({ oficina, vinculo }) => (
              <li
                key={vinculo.id}
                className="flex justify-between gap-3 py-2.5 text-sm"
              >
                <span>
                  <Link
                    href={`/oficinas/${oficina.id}`}
                    className="font-semibold text-blue-900 underline-offset-2 hover:underline"
                  >
                    {oficina.tema}
                  </Link>

                  <span className="block text-blue-600">
                    {dataBR(oficina.data)}
                    {' · '}
                    {rotuloPapel(vinculo.papel)}
                  </span>
                </span>

                <span className="shrink-0 text-blue-700">
                  {horasBR(vinculo.horas)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-blue-700">
            Não foi possível consultar as oficinas vinculadas. Tente atualizar a página.
          </p>
        )}
      </section>
    </>
  );
}