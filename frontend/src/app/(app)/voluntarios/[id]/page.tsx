'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import {
  Badge,
  Carregando,
  Erro,
  Field,
  PageHeader,
  SemPermissao,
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

export default function DetalheVoluntario() {
  const { id } = useParams<{ id: string }>();
  const { usuario } = useAuth();

  const coordenador = usuario?.perfil === 'COORDENADOR';

  const [v, setV] = useState<Voluntario | null>(null);

  const [itens, setItens] = useState<
    { vinculo: Vinculo; oficina: Oficina }[]
  >([]);

  const [erro, setErro] = useState<string | null>(null);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [editando, setEditando] = useState(false);

  const [form, setForm] = useState({
    nome: '',
    curso: '',
    contato: '',
    dataEntrada: '',
  });

  const [salvando, setSalvando] = useState(false);
  const [desligando, setDesligando] = useState(false);

  // Carrega os dados do voluntário e seu histórico pela API.
  useEffect(() => {
    let ativo = true;

    setCarregando(true);
    setErro(null);
    setErroHistorico(null);
    setV(null);
    setItens([]);

    async function carregar() {
      const buscarVoluntario = api
        .buscarVoluntario(id)
        .then((dados) => {
          if (ativo) {
            setV(dados);
          }
        })
        .catch((e: unknown) => {
          if (ativo) {
            setErro(
              e instanceof Error
                ? e.message
                : 'Não foi possível carregar o voluntário.'
            );
          }
        });

      const buscarHistorico = vinculosApi
        .doVoluntario(id)
        .then((dados) => {
          if (ativo) {
            setItens(dados);
          }
        })
        .catch((e: unknown) => {
          if (ativo) {
            setErroHistorico(
              e instanceof Error
                ? e.message
                : 'Não foi possível carregar o histórico de oficinas.'
            );
          }
        });

      await Promise.all([
        buscarVoluntario,
        buscarHistorico,
      ]);

      if (ativo) {
        setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [id]);

  // Abre o formulário preenchido com os dados atuais.
  function abrirEdicao() {
    if (!v || !coordenador) return;

    setErro(null);

    setForm({
      nome: v.nome,
      curso: v.curso,
      contato: v.contato,
      dataEntrada: v.dataEntrada.slice(0, 10),
    });

    setEditando(true);
  }

  // Atualiza os campos do formulário.
  const set = (k: keyof typeof form) =>
    (e: ChangeEvent<HTMLInputElement>) => {
      setForm((atual) => ({
        ...atual,
        [k]: e.target.value,
      }));
    };

  // Salva as alterações no PostgreSQL através da API.
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErro(null);

    if (!coordenador) {
      setErro('Você não tem permissão para editar este voluntário.');
      return;
    }

    const dto = {
      nome: form.nome.trim(),
      curso: form.curso.trim(),
      contato: form.contato.trim(),
      dataEntrada: form.dataEntrada,
    };

    if (dto.nome.length < 3) {
      setErro('O nome deve possuir pelo menos 3 caracteres.');
      return;
    }

    if (!dto.curso) {
      setErro('Informe o curso do voluntário.');
      return;
    }

    if (!dto.contato) {
      setErro('Informe o contato do voluntário.');
      return;
    }

    if (!dto.dataEntrada) {
      setErro('Informe a data de entrada.');
      return;
    }

    setSalvando(true);

    try {
      const atualizado = await api.editarVoluntario(id, dto);

      setV(atualizado);
      setEditando(false);

    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as alterações.'
      );

    } finally {
      setSalvando(false);
    }
  }

  // Desliga o voluntário e registra a data de saída.
  async function desligar() {
    if (!v || !coordenador || desligando) return;

    if (
      !confirm(
        `Desligar ${v.nome}? A data de saída será registrada como hoje.`
      )
    ) {
      return;
    }

    setErro(null);
    setDesligando(true);

    try {
      const atualizado = await api.desligarVoluntario(id);

      setV(atualizado);

    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível desligar o voluntário.'
      );

    } finally {
      setDesligando(false);
    }
  }

  // Aguarda o carregamento das informações.
  if (carregando) {
    return <Carregando />;
  }

  // Se o cadastro não foi encontrado ou a API falhou.
  if (!v) {
    return (
      <div className="space-y-4">
        <Erro mensagem={erro ?? 'Não foi possível encontrar o voluntário.'} />

        <Link href="/voluntarios" className="btn-primary inline-block">
          Voltar aos voluntários
        </Link>
      </div>
    );
  }

  const oficinas = itens.map((i) => i.oficina);

  const horas = horasDoVoluntario(
    v,
    itens.map((i) => i.vinculo)
  );

  return (
    <>
      <Link
        href="/voluntarios"
        className="mb-3 inline-block text-sm text-blue-700 underline-offset-2 hover:underline"
      >
        ← Voluntários
      </Link>

      <PageHeader
        titulo={v.nome}
        descricao={v.curso}
        acao={
          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              className="btn-accent"
              onClick={() => void baixarTermo(v, oficinas, horas)}
            >
              Baixar termo (PDF)
            </button>

            {coordenador && !editando && (
              <button
                type="button"
                className="btn-ghost"
                onClick={abrirEdicao}
              >
                Editar dados
              </button>
            )}

            {coordenador && v.status === 'ATIVO' && (
              <button
                type="button"
                className="btn-danger"
                onClick={desligar}
                disabled={desligando}
              >
                {desligando ? 'Desligando…' : 'Desligar'}
              </button>
            )}

          </div>
        }
      />

      <Erro mensagem={erro} />

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_1.2fr]">

        {/* Dados e edição do voluntário */}
        <section className="card">

          {editando && coordenador ? (

            <form onSubmit={salvar} className="space-y-4">

              <Field label="Nome completo">
                <input
                  className="input"
                  required
                  minLength={3}
                  value={form.nome}
                  onChange={set('nome')}
                />
              </Field>

              <Field label="Curso">
                <input
                  className="input"
                  required
                  value={form.curso}
                  onChange={set('curso')}
                />
              </Field>

              <Field label="Contato">
                <input
                  className="input"
                  required
                  value={form.contato}
                  onChange={set('contato')}
                />
              </Field>

              <Field label="Data de entrada">
                <input
                  className="input"
                  type="date"
                  required
                  value={form.dataEntrada}
                  onChange={set('dataEntrada')}
                />
              </Field>

              <div className="flex gap-3">

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={salvando}
                >
                  {salvando ? 'Salvando…' : 'Salvar alterações'}
                </button>

                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setEditando(false);
                    setErro(null);
                  }}
                  disabled={salvando}
                >
                  Cancelar
                </button>

              </div>

            </form>

          ) : (

            <dl className="space-y-4 text-sm">

              <div className="flex items-center justify-between">
                <dt className="text-blue-700">Situação</dt>
                <dd>
                  <Badge ativo={v.status === 'ATIVO'} />
                </dd>
              </div>

              <div className="flex justify-between">
                <dt className="text-blue-700">Contato</dt>
                <dd className="font-medium">{v.contato}</dd>
              </div>

              <div className="flex justify-between">
                <dt className="text-blue-700">Entrada</dt>
                <dd className="font-medium">{dataBR(v.dataEntrada)}</dd>
              </div>

              <div className="flex justify-between">
                <dt className="text-blue-700">Saída</dt>
                <dd className="font-medium">{dataBR(v.dataSaida)}</dd>
              </div>

              <div className="flex justify-between border-t border-blue-100 pt-4">
                <dt className="text-blue-700">
                  Carga horária total
                </dt>

                <dd className="font-display text-2xl font-bold text-blue-800">
                  {horasBR(horas)}
                </dd>
              </div>

            </dl>

          )}

        </section>

        {/* Histórico de oficinas */}
        <section className="card">

          <h2 className="mb-3 text-lg font-semibold text-blue-900">
            Oficinas em que atuou
          </h2>

          {erroHistorico ? (

            <Erro mensagem={erroHistorico} />

          ) : oficinas.length === 0 ? (

            <p className="text-sm text-blue-700">
              Nenhuma oficina vinculada ainda. Vincule este voluntário ao registrar uma oficina.
            </p>

          ) : (

            <ul className="divide-y divide-blue-100">

              {itens.map(({ oficina: o, vinculo }) => (

                <li
                  key={vinculo.id}
                  className="flex justify-between gap-3 py-2.5 text-sm"
                >

                  <span>

                    <Link
                      href={`/oficinas/${o.id}`}
                      className="font-semibold text-blue-900 underline-offset-2 hover:underline"
                    >
                      {o.tema}
                    </Link>

                    <span className="block text-blue-600">
                      {dataBR(o.data)} · {rotuloPapel(vinculo.papel)}
                    </span>

                  </span>

                  <span className="shrink-0 text-blue-700">
                    {horasBR(vinculo.horas)}
                  </span>

                </li>

              ))}

            </ul>

          )}

        </section>

      </div>
    </>
  );
}