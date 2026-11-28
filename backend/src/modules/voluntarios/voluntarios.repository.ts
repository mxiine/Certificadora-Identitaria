import { Injectable } from '@nestjs/common';
import { Prisma, StatusVoluntario } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VoluntariosRepository {
    constructor(private readonly prisma: PrismaService) { }

    create(data: Prisma.VoluntarioCreateInput) {
        return this.prisma.voluntario.create({ data });
    }

    findAll(status?: StatusVoluntario) {
        return this.prisma.voluntario.findMany({
            where: status ? { status } : undefined,
            orderBy: { nome: 'asc' },
        });
    }

    findById(id: string) {
        return this.prisma.voluntario.findUnique({ where: { id } });
    }

    // Busca as datas das oficinas vinculadas ao voluntário.
    findDatasDasOficinasVinculadas(voluntarioId: string) {
        return this.prisma.vinculo.findMany({
            where: { voluntarioId },
            select: {
                oficina: {
                    select: {
                        tema: true,
                        data: true,
                    },
                },
            },
        });
    }

    update(id: string, data: Prisma.VoluntarioUpdateInput) {
        return this.prisma.voluntario.update({ where: { id }, data });
    }

    async recalcularCargaHoraria(
        voluntarioId: string,
        client: Prisma.TransactionClient = this.prisma,
    ) {
        const { _sum } = await client.vinculo.aggregate({
            where: { voluntarioId },
            _sum: { horas: true },
        });

        return client.voluntario.update({
            where: { id: voluntarioId },
            data: { cargaHorariaTotal: _sum.horas ?? 0 },
        });
    }
}