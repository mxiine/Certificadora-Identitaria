import { IndicadoresService } from './indicadores.service';

describe('IndicadoresService', () => {
    let repository: {
        contarVoluntariosAtivos: jest.Mock;
        contarVoluntarios: jest.Mock;
        somarHoras: jest.Mock;
        somarCriancas: jest.Mock;
        datasDasOficinas: jest.Mock;
        rankingPorHoras: jest.Mock;
    };

    let service: IndicadoresService;

    beforeEach(() => {
        repository = {
            contarVoluntariosAtivos: jest.fn().mockResolvedValue(2),

            contarVoluntarios: jest.fn().mockResolvedValue(5),

            somarHoras: jest.fn().mockResolvedValue(12),

            somarCriancas: jest.fn().mockResolvedValue(30),

            datasDasOficinas: jest.fn().mockResolvedValue([
                { data: new Date('2026-10-14T00:00:00.000Z') },
                { data: new Date('2026-10-21T00:00:00.000Z') },
                { data: new Date('2026-11-04T00:00:00.000Z') },
            ]),

            rankingPorHoras: jest.fn().mockResolvedValue([
                {
                    voluntarioId: 'v1',
                    nome: 'Ana Lima',
                    horas: 8,
                },
            ]),
        };

        service = new IndicadoresService(repository as never);
    });

    it('monta o painel considerando todo o período até hoje', async () => {
        const hoje = new Date('2026-11-23T00:00:00.000Z');

        const resultado = await service.obter(
            undefined,
            new Date('2026-11-23T15:00:00.000Z'),
        );

        expect(resultado).toEqual({
            voluntariosAtivos: 2,
            voluntariosHistorico: 5,
            horasVoluntariado: 12,
            oficinasRealizadas: 3,
            criancasAtendidas: 30,

            oficinasPorMes: [
                { mes: '2026-10', total: 2 },
                { mes: '2026-11', total: 1 },
            ],

            rankingVoluntarios: [
                {
                    voluntarioId: 'v1',
                    nome: 'Ana Lima',
                    horas: 8,
                },
            ],
        });

        expect(repository.somarHoras).toHaveBeenCalledWith(
            undefined,
            hoje,
        );

        expect(repository.somarCriancas).toHaveBeenCalledWith(
            undefined,
            hoje,
        );

        expect(repository.datasDasOficinas).toHaveBeenCalledWith(
            undefined,
            hoje,
        );

        expect(repository.rankingPorHoras).toHaveBeenCalledWith(
            undefined,
            hoje,
            10,
        );
    });

    it('aplica o limite inferior quando o período é de 6 meses', async () => {
        await service.obter(
            6,
            new Date('2026-11-23T15:00:00.000Z'),
        );

        const desde = new Date('2026-05-23T00:00:00.000Z');
        const ate = new Date('2026-11-23T00:00:00.000Z');

        expect(repository.somarHoras).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.somarCriancas).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.datasDasOficinas).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.rankingPorHoras).toHaveBeenCalledWith(
            desde,
            ate,
            10,
        );
    });

    it('aplica o limite inferior quando o período é de 12 meses', async () => {
        await service.obter(
            12,
            new Date('2026-11-23T15:00:00.000Z'),
        );

        const desde = new Date('2025-11-23T00:00:00.000Z');
        const ate = new Date('2026-11-23T00:00:00.000Z');

        expect(repository.somarHoras).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.somarCriancas).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.datasDasOficinas).toHaveBeenCalledWith(
            desde,
            ate,
        );

        expect(repository.rankingPorHoras).toHaveBeenCalledWith(
            desde,
            ate,
            10,
        );
    });

    it('limita o dia ao último dia do mês quando o mês de destino é menor', async () => {
        await service.obter(
            6,
            new Date('2026-08-31T15:00:00.000Z'),
        );

        expect(repository.somarHoras).toHaveBeenCalledWith(
            new Date('2026-02-28T00:00:00.000Z'),
            new Date('2026-08-31T00:00:00.000Z'),
        );
    });

    it('com o banco vazio devolve os indicadores zerados', async () => {
        repository.contarVoluntariosAtivos.mockResolvedValue(0);
        repository.contarVoluntarios.mockResolvedValue(0);
        repository.somarHoras.mockResolvedValue(0);
        repository.somarCriancas.mockResolvedValue(0);
        repository.datasDasOficinas.mockResolvedValue([]);
        repository.rankingPorHoras.mockResolvedValue([]);

        const resultado = await service.obter();

        expect(resultado.voluntariosAtivos).toBe(0);
        expect(resultado.voluntariosHistorico).toBe(0);
        expect(resultado.horasVoluntariado).toBe(0);
        expect(resultado.oficinasRealizadas).toBe(0);
        expect(resultado.criancasAtendidas).toBe(0);
        expect(resultado.oficinasPorMes).toEqual([]);
        expect(resultado.rankingVoluntarios).toEqual([]);
    });

    describe('agruparPorMes', () => {
        it('agrupa por AAAA-MM e ordena do mais antigo para o mais novo', () => {
            const resultado = service.agruparPorMes([
                new Date('2026-11-04T00:00:00.000Z'),
                new Date('2026-10-14T00:00:00.000Z'),
                new Date('2026-11-18T00:00:00.000Z'),
            ]);

            expect(resultado).toEqual([
                { mes: '2026-10', total: 1 },
                { mes: '2026-11', total: 2 },
            ]);
        });
    });
});