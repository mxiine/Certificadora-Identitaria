'use client';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  atendimentosApi,
  oficinasApi,
  vinculosApi,
} from './oficinas';

import type {
  Atendimento,
  Oficina,
  Vinculo,
} from './types';

interface DadosOficinas {
  oficinas: Oficina[];
  vinculos: Vinculo[];
  atendimentos: Atendimento[];
}

export function useDadosOficinas() {

  const [dados, setDados] =
    useState<DadosOficinas | null>(null);

  const [erro, setErro] =
    useState<string | null>(null);

  const recarregar = useCallback(async () => {

    setErro(null);

    try {

      const oficinas = await oficinasApi.listar();

      const [
        gruposVinculos,
        gruposAtendimentos,
      ] = await Promise.all([

        Promise.all(
          oficinas.map((oficina) =>
            vinculosApi.daOficina(oficina.id),
          ),
        ),

        Promise.all(
          oficinas.map((oficina) =>
            atendimentosApi.daOficina(oficina.id),
          ),
        ),

      ]);

      setDados({
        oficinas,
        vinculos: gruposVinculos.flat(),
        atendimentos: gruposAtendimentos.flat(),
      });

    } catch (error) {

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar os dados das oficinas.',
      );

    }

  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return {
    oficinas: dados?.oficinas,
    vinculos: dados?.vinculos,
    atendimentos: dados?.atendimentos,
    carregando: dados === null && erro === null,
    erro,
    recarregar,
  };
}