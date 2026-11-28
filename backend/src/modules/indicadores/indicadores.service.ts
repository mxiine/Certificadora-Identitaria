import { Injectable } from '@nestjs/common';
import { IndicadoresRepository } from './indicadores.repository';

import {
    IndicadoresResponseDto,
    OficinasPorMesDto,
} from './dto/indicadores-response.dto';

const LIMITE_RANKING = 10;

export type PeriodoIndicadores = 6 | 12;

@Injectable()
export class IndicadoresService {
    constructor(
        private readonly repository: IndicadoresRepository,
    ) { }

    async obter(
        periodo?: PeriodoIndicadores,
        agora: Date = new Date(),
    ): Promise<IndicadoresResponseDto> {

        // As datas das oficinas são armazenadas no banco como @db.Date.
        // Por isso, trabalhamos com datas à meia-noite UTC.
        const hoje = new Date(Date.UTC(
            agora.getUTCFullYear(),
            agora.getUTCMonth(),
            agora.getUTCDate(),
        ));

        const desde = periodo
            ? this.subtrairMesesComLimiteDeDia(hoje, periodo)
            : undefined;

        const [
            voluntariosAtivos,
            voluntariosHistorico,
            horasVoluntariado,
            criancasAtendidas,
            oficinas,
            rankingVoluntarios,
        ] = await Promise.all([

            // Os totais de voluntários representam o cadastro atual.
            this.repository.contarVoluntariosAtivos(),

            this.repository.contarVoluntarios(),

            // Horas de acordo com o período selecionado.
            this.repository.somarHoras(desde, hoje),

            // Crianças atendidas de acordo com o período.
            this.repository.somarCriancas(desde, hoje),

            // Oficinas realizadas dentro do período.
            this.repository.datasDasOficinas(desde, hoje),

            // Ranking limitado aos 10 primeiros.
            this.repository.rankingPorHoras(
                desde,
                hoje,
                LIMITE_RANKING,
            ),
        ]);

        return {
            voluntariosAtivos,
            voluntariosHistorico,
            horasVoluntariado,
            oficinasRealizadas: oficinas.length,
            criancasAtendidas,

            oficinasPorMes: this.agruparPorMes(
                oficinas.map((oficina) => oficina.data),
            ),

            rankingVoluntarios,
        };
    }

    /**
     * Subtrai meses mantendo o dia quando possível.
     * Se o mês de destino possuir menos dias, utiliza seu último dia.
     */
    private subtrairMesesComLimiteDeDia(
        data: Date,
        meses: number,
    ): Date {

        const primeiroDiaDestino = new Date(Date.UTC(
            data.getUTCFullYear(),
            data.getUTCMonth() - meses,
            1,
        ));

        const ultimoDiaDestino = new Date(Date.UTC(
            primeiroDiaDestino.getUTCFullYear(),
            primeiroDiaDestino.getUTCMonth() + 1,
            0,
        )).getUTCDate();

        const dia = Math.min(
            data.getUTCDate(),
            ultimoDiaDestino,
        );

        return new Date(Date.UTC(
            primeiroDiaDestino.getUTCFullYear(),
            primeiroDiaDestino.getUTCMonth(),
            dia,
        ));
    }

    agruparPorMes(datas: Date[]): OficinasPorMesDto[] {
        const contagem = new Map<string, number>();

        for (const data of datas) {
            const mes = data.toISOString().slice(0, 7);

            contagem.set(
                mes,
                (contagem.get(mes) ?? 0) + 1,
            );
        }

        return [...contagem.entries()]
            .map(([mes, total]) => ({
                mes,
                total,
            }))
            .sort((a, b) => a.mes.localeCompare(b.mes));
    }
}