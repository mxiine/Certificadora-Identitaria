'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { Erro, Field, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { hoje } from '@/lib/format';

export default function NovoVoluntario() {
  const router = useRouter();

  const [f, setF] = useState({
    nome: '',
    curso: '',
    contato: '',
    dataEntrada: hoje(),
    email: '',
    senha: '',
  });

  const [comAcesso, setComAcesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Atualiza o campo preenchido sem perder os demais valores.
  const set =
    (k: keyof typeof f) =>
    (e: ChangeEvent<HTMLInputElement>) => {
      setF((atual) => ({
        ...atual,
        [k]: e.target.value,
      }));
    };

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    // Normaliza os dados antes de enviar.
    const base = {
      nome: f.nome.trim(),
      curso: f.curso.trim(),
      contato: f.contato.trim(),
      dataEntrada: f.dataEntrada,
    };

    // Valida os campos obrigatórios.
    if (base.nome.length < 3) {
      setErro('O nome deve possuir pelo menos 3 caracteres.');
      return;
    }

    if (!base.curso) {
      setErro('Informe o curso do voluntário.');
      return;
    }

    if (!base.contato) {
      setErro('Informe o contato do voluntário.');
      return;
    }

    if (!base.dataEntrada) {
      setErro('Informe a data de entrada.');
      return;
    }

    // Valida as credenciais quando o acesso é solicitado.
    if (comAcesso) {
      if (!f.email.trim()) {
        setErro('Informe o e-mail de acesso.');
        return;
      }

      if (f.senha.length < 6) {
        setErro('A senha deve possuir pelo menos 6 caracteres.');
        return;
      }
    }

    setEnviando(true);

    try {
      const dto = comAcesso
        ? {
            ...base,
            email: f.email.trim(),
            senha: f.senha,
          }
        : base;

      const voluntario = await api.criarVoluntario(dto);

      router.replace(`/voluntarios/${voluntario.id}`);

    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o voluntário.',
      );

    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <PageHeader
        titulo="Cadastrar voluntário"
        descricao="O acesso ao sistema é opcional e pode ser combinado depois com o voluntário."
      />

      <form
        onSubmit={salvar}
        className="card max-w-2xl space-y-5"
      >
        <div className="grid gap-5 sm:grid-cols-2">

          <div className="sm:col-span-2">
            <Field label="Nome completo">
              <input
                className="input"
                required
                minLength={3}
                value={f.nome}
                onChange={set('nome')}
              />
            </Field>
          </div>

          <Field label="Curso">
            <input
              className="input"
              required
              value={f.curso}
              onChange={set('curso')}
              placeholder="Ex.: Análise e Desenvolvimento de Sistemas"
            />
          </Field>

          <Field label="Contato">
            <input
              className="input"
              required
              value={f.contato}
              onChange={set('contato')}
              placeholder="Telefone ou e-mail"
            />
          </Field>

          <Field label="Data de entrada">
            <input
              className="input"
              type="date"
              required
              value={f.dataEntrada}
              onChange={set('dataEntrada')}
            />
          </Field>

        </div>

        {/* Criação opcional de acesso ao sistema */}
        <fieldset className="rounded-xl bg-blue-50 p-4">

          <label className="flex items-center gap-2 text-sm font-semibold text-blue-900">
            <input
              type="checkbox"
              className="h-4 w-4 accent-blue-700"
              checked={comAcesso}
              onChange={(e) => setComAcesso(e.target.checked)}
            />

            Criar login para este voluntário
          </label>

          {comAcesso && (
            <div className="mt-4 grid gap-5 sm:grid-cols-2">

              <Field label="E-mail de acesso">
                <input
                  className="input"
                  type="email"
                  required
                  value={f.email}
                  onChange={set('email')}
                />
              </Field>

              <Field
                label="Senha inicial"
                hint="Mínimo de 6 caracteres."
              >
                <input
                  className="input"
                  type="password"
                  required
                  minLength={6}
                  value={f.senha}
                  onChange={set('senha')}
                />
              </Field>

            </div>
          )}

        </fieldset>

        <Erro mensagem={erro} />

        <div className="flex gap-3">

          <button
            type="submit"
            className="btn-primary"
            disabled={enviando}
          >
            {enviando ? 'Salvando…' : 'Salvar voluntário'}
          </button>

          <Link
            href="/voluntarios"
            className="btn-ghost"
          >
            Cancelar
          </Link>

        </div>
      </form>
    </>
  );
}