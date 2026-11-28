'use client';

import { useEffect, useMemo, useState } from 'react';
import { GraficoBarras, Ranking } from '@/components/charts';
import {
  Carregando,
  Erro,
  Metrica,
  PageHeader,
  Vazio,
} from '@/components/ui';
import { api } from '@/lib/api';
import { horasBR } from '@/lib/format';
import type { Indicadores } from '@/lib/types';

const MESES = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
];

const PERIODOS = [
  { valor: 'tudo', rotulo: 'Todo o período' },
  { valor: '12', rotulo: 'Últimos 12 meses' },
  { valor: '6', rotulo: 'Últimos 6 meses' },
];

function formatarMes(mes: string): string {
  const [ano, numeroMes] = mes.split('-');
  const indice = Number(numeroMes) - 1;

  if (!ano || indice < 0 || indice > 11) {
    return mes;
  }

  return `${MESES[indice]}/${ano.slice(2)}`;
}

export default function Painel() {
  const [indicadores, setIndicadores] =
    useState<Indicadores | null>(null);

  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [periodo, setPeriodo] = useState('tudo');

  useEffect(() => {
    let ativo = true;

    async function carregarIndicadores() {
      setCarregando(true);
      setErro(null);
      setIndicadores(null);

      const periodoApi: 6 | 12 | undefined =
        periodo === '6' ? 6 :
        periodo === '12' ? 12 :
        undefined;

      try {
        const resposta = await api.indicadores(periodoApi);

        if (ativo) {
          setIndicadores(resposta);
        }
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os indicadores.',
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregarIndicadores();

    return () => {
      ativo = false;
    };
  }, [periodo]);

  const dados = useMemo(() => {
    if (!indicadores) return null;

    const meses = indicadores.oficinasPorMes
      .slice(-8)
      .map((item) => ({
        rotulo: formatarMes(item.mes),
        valor: item.total,
      }));

    const ranking = indicadores.rankingVoluntarios
      .slice(0, 8)
      .map((item) => ({
        nome: item.nome,
        horas: item.horas,
      }));

    return {
      ativos: indicadores.voluntariosAtivos,
      total: indicadores.voluntariosHistorico,
      horas: indicadores.horasVoluntariado,
      oficinas: indicadores.oficinasRealizadas,
      criancas: indicadores.criancasAtendidas,
      meses,
      ranking,
    };
  }, [indicadores]);

  return (
    <>
      <PageHeader
        titulo="Painel de impacto"
        descricao="Os números do ELLP prontos para prestação de contas e divulgação."
        acao={
          <label className="text-sm text-blue-800">
            <span className="mr-2">Período</span>

            <select
              className="input !w-auto"
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value)}
              disabled={carregando}
            >
              {PERIODOS.map((item) => (
                <option key={item.valor} value={item.valor}>
                  {item.rotulo}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <Erro mensagem={erro} />

      {carregando && (
        <Carregando texto="Carregando indicadores..." />
      )}

      {!carregando && !erro && dados && (
        <div aria-live="polite">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Metrica
              destaque
              valor={dados.ativos}
              rotulo="voluntários ativos"
            />

            <Metrica
              valor={dados.total}
              rotulo="voluntários no histórico"
            />

            <Metrica
              valor={horasBR(dados.horas)}
              rotulo="horas de voluntariado"
            />

            <Metrica
              valor={dados.oficinas}
              rotulo="oficinas realizadas"
            />

            <Metrica
              valor={dados.criancas}
              rotulo="crianças atendidas"
            />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <section
              className="card"
              aria-labelledby="g-oficinas"
            >
              <h2
                id="g-oficinas"
                className="mb-2 text-lg font-semibold text-blue-900"
              >
                Oficinas por mês
              </h2>

              {dados.meses.length === 0 ? (
                <Vazio
                  titulo="Sem oficinas no período"
                  texto="Registre oficinas ou mude o período para ver o gráfico."
                />
              ) : (
                <GraficoBarras
                  titulo="Oficinas por mês"
                  itens={dados.meses}
                />
              )}
            </section>

            <section
              className="card"
              aria-labelledby="g-ranking"
            >
              <h2
                id="g-ranking"
                className="mb-4 text-lg font-semibold text-blue-900"
              >
                Ranking de voluntários por carga horária
              </h2>

              {dados.ranking.length === 0 ? (
                <Vazio
                  titulo="Sem horas registradas"
                  texto="As horas aparecem quando voluntários são vinculados a oficinas."
                />
              ) : (
                <Ranking itens={dados.ranking} />
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}