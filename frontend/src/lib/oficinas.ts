import { ApiError, api } from './api';

import type {
  Atendimento,
  NovaOficina,
  Oficina,
  PapelVinculo,
  Vinculo,
  Voluntario,
} from './types';

export const PAPEIS: { valor: PapelVinculo; rotulo: string }[] = [
  { valor: 'TUTOR', rotulo: 'Tutor(a)' },
  { valor: 'MONITOR', rotulo: 'Monitor(a)' },
  { valor: 'APOIO', rotulo: 'Apoio' },
];

export const rotuloPapel = (p: PapelVinculo) =>
  PAPEIS.find((x) => x.valor === p)?.rotulo ?? p;

function normalizarOficina(oficina: Oficina): Oficina {
  return {
    ...oficina,
    descricao: oficina.descricao ?? '',
    data: oficina.data.slice(0, 10),
  };
}

function normalizarAtendimento(atendimento: Atendimento): Atendimento {
  return {
    ...atendimento,
    observacao: atendimento.observacao ?? '',
  };
}

export function validarVinculo(
  oficina: Oficina,
  voluntario: Voluntario,
  existentes: Vinculo[],
  horas: number,
): string | null {

  if (
    existentes.some(
      (v) =>
        v.oficinaId === oficina.id &&
        v.voluntarioId === voluntario.id,
    )
  ) {
    return `${voluntario.nome} já está vinculado(a) a esta oficina.`;
  }

  if (voluntario.status !== 'ATIVO') {
    return `${voluntario.nome} está inativo(a) e não pode ser vinculado(a) a novas oficinas.`;
  }

  if (oficina.data < voluntario.dataEntrada.slice(0, 10)) {
    return 'A oficina é anterior à data de entrada do voluntário.';
  }

  if (
    voluntario.dataSaida &&
    oficina.data > voluntario.dataSaida.slice(0, 10)
  ) {
    return 'A oficina é posterior à data de saída do voluntário.';
  }

  if (!(horas > 0) || horas > oficina.horas) {
    return `As horas devem ser maiores que 0 e no máximo ${oficina.horas} (duração da oficina).`;
  }

  return null;
}

export const oficinasApi = {

  async listar(): Promise<Oficina[]> {
    const oficinas = await api.listarOficinas();

    return oficinas
      .map(normalizarOficina)
      .sort((a, b) => b.data.localeCompare(a.data));
  },

  async buscar(id: string): Promise<Oficina | null> {
    try {
      return normalizarOficina(
        await api.buscarOficina(id),
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return null;
      }

      throw error;
    }
  },

  async criar(dto: NovaOficina): Promise<Oficina> {
    return normalizarOficina(
      await api.criarOficina(dto),
    );
  },

  async editar(
    id: string,
    dto: NovaOficina,
  ): Promise<Oficina> {
    return normalizarOficina(
      await api.editarOficina(id, dto),
    );
  },

  async excluir(id: string): Promise<void> {
    await api.excluirOficina(id);
  },
};

export const vinculosApi = {

  async listar(): Promise<Vinculo[]> {
    const oficinas = await oficinasApi.listar();

    const grupos = await Promise.all(
      oficinas.map((oficina) =>
        this.daOficina(oficina.id),
      ),
    );

    return grupos.flat();
  },

  async daOficina(oficinaId: string): Promise<Vinculo[]> {
    return api.listarVinculosDaOficina(oficinaId);
  },

  async doVoluntario(
    voluntarioId: string,
  ): Promise<{ vinculo: Vinculo; oficina: Oficina }[]> {

    const itens =
      await api.listarVinculosDoVoluntario(voluntarioId);

    return itens.map(({ oficina, ...vinculo }) => ({
      vinculo,
      oficina: normalizarOficina(oficina),
    }));
  },

  async criar(
    oficina: Oficina,
    voluntario: Voluntario,
    papel: PapelVinculo,
    horas: number,
  ): Promise<Vinculo> {

    const existentes = await this.daOficina(oficina.id);

    const erro = validarVinculo(
      oficina,
      voluntario,
      existentes,
      horas,
    );

    if (erro) {
      throw new Error(erro);
    }

    return api.criarVinculo(oficina.id, {
      voluntarioId: voluntario.id,
      papel,
      horas,
    });
  },

  async editar(
    id: string,
    papel: PapelVinculo,
    horas: number,
  ): Promise<Vinculo> {

    return api.editarVinculo(id, {
      papel,
      horas,
    });
  },

  async remover(id: string): Promise<void> {
    await api.removerVinculo(id);
  },
};

export const atendimentosApi = {

  async listar(): Promise<Atendimento[]> {
    const oficinas = await oficinasApi.listar();

    const grupos = await Promise.all(
      oficinas.map((oficina) =>
        this.daOficina(oficina.id),
      ),
    );

    return grupos.flat();
  },

  async daOficina(
    oficinaId: string,
  ): Promise<Atendimento[]> {

    const atendimentos =
      await api.listarAtendimentosDaOficina(oficinaId);

    return atendimentos.map(normalizarAtendimento);
  },

  async registrar(
    dto: Omit<Atendimento, 'id'>,
  ): Promise<Atendimento> {

    if (!dto.instituicao.trim()) {
      throw new Error('Informe a instituição atendida.');
    }

    if (
      !Number.isInteger(dto.quantidade) ||
      dto.quantidade < 1
    ) {
      throw new Error(
        'A quantidade deve ser um número inteiro maior que 0.',
      );
    }

    const { oficinaId, ...dados } = dto;

    const atendimento = await api.criarAtendimento(
      oficinaId,
      {
        ...dados,
        observacao: dados.observacao ?? '',
        instituicao: dados.instituicao.trim(),
      },
    );

    return normalizarAtendimento(atendimento);
  },

  async remover(id: string): Promise<void> {
    await api.removerAtendimento(id);
  },
};

export const somaHoras = (
  vinculos: Vinculo[],
  voluntarioId: string,
) =>
  vinculos
    .filter((v) => v.voluntarioId === voluntarioId)
    .reduce((s, v) => s + v.horas, 0);

export const horasDoVoluntario = (
  v: Voluntario,
  vinculos: Vinculo[],
) =>
  Math.max(
    somaHoras(vinculos, v.id),
    v.cargaHorariaTotal ?? 0,
  );

export const criancasDaOficina = (
  atendimentos: Atendimento[],
  oficinaId: string,
) =>
  atendimentos
    .filter((a) => a.oficinaId === oficinaId)
    .reduce((s, a) => s + a.quantidade, 0);
