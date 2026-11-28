import { Injectable } from '@nestjs/common';
import { StatusVoluntario } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class IndicadoresRepository {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    contarVoluntariosAtivos() {
        return this.prisma.voluntario.count({
            where: {
                status: StatusVoluntario.ATIVO,
            },
        });
    }

    contarVoluntarios() {
        return this.prisma.voluntario.count();
    }

    /**
     * Cria o filtro de datas utilizado nas consultas.
     * Quando desde não é informado, considera todo o histórico
     * até a data final.
     */
    private filtroDeData(
        desde: Date | undefined,
        ate: Date,
    ) {
        return {
            lte: ate,
            ...(desde ? { gte: desde } : {}),
        };
    }

    async somarHoras(
        desde: Date | undefined,
        ate: Date,
    ) {
        const { _sum } = await this.prisma.vinculo.aggregate({
            where: {
                oficina: {
                    data: this.filtroDeData(desde, ate),
                },
            },
            _sum: {
                horas: true,
            },
        });

        return _sum.horas ?? 0;
    }

    async somarCriancas(
        desde: Date | undefined,
        ate: Date,
    ) {
        const { _sum } = await this.prisma.atendimento.aggregate({
            where: {
                oficina: {
                    data: this.filtroDeData(desde, ate),
                },
            },
            _sum: {
                quantidade: true,
            },
        });

        return _sum.quantidade ?? 0;
    }

    datasDasOficinas(
        desde: Date | undefined,
        ate: Date,
    ) {
        return this.prisma.oficina.findMany({
            where: {
                data: this.filtroDeData(desde, ate),
            },
            select: {
                data: true,
            },
            orderBy: {
                data: 'asc',
            },
        });
    }

    async rankingPorHoras(
        desde: Date | undefined,
        ate: Date,
        limite: number,
    ) {
        const grupos = await this.prisma.vinculo.groupBy({
            by: ['voluntarioId'],

            where: {
                oficina: {
                    data: this.filtroDeData(desde, ate),
                },
            },

            _sum: {
                horas: true,
            },

            orderBy: {
                _sum: {
                    horas: 'desc',
                },
            },

            take: limite,
        });

        const voluntarios = await this.prisma.voluntario.findMany({
            where: {
                id: {
                    in: grupos.map((grupo) => grupo.voluntarioId),
                },
            },

            select: {
                id: true,
                nome: true,
            },
        });

        const nomes = new Map(
            voluntarios.map((voluntario) => [
                voluntario.id,
                voluntario.nome,
            ]),
        );

        return grupos.map((grupo) => ({
            voluntarioId: grupo.voluntarioId,
            nome: nomes.get(grupo.voluntarioId) ?? '',
            horas: grupo._sum.horas ?? 0,
        }));
    }
}