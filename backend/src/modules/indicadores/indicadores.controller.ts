import {
    BadRequestException,
    Controller,
    Get,
    Query,
    UseGuards,
} from '@nestjs/common';

import {
    ApiBearerAuth,
    ApiOkResponse,
    ApiQuery,
    ApiTags,
} from '@nestjs/swagger';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

import {
    IndicadoresService,
    PeriodoIndicadores,
} from './indicadores.service';

import { IndicadoresResponseDto } from './dto/indicadores-response.dto';

@ApiTags('Indicadores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('indicadores')
export class IndicadoresController {
    constructor(private readonly service: IndicadoresService) { }

    @Get()
    @Roles('COORDENADOR')
    @ApiQuery({
        name: 'periodo',
        required: false,
        enum: ['6', '12'],
        description: 'Quantidade de meses a considerar. Sem parâmetro, considera todo o período.',
    })
    @ApiOkResponse({ type: IndicadoresResponseDto })
    obter(@Query('periodo') periodo?: string) {
        let periodoMeses: PeriodoIndicadores | undefined;

        if (periodo !== undefined) {
            if (periodo !== '6' && periodo !== '12') {
                throw new BadRequestException(
                    'O período deve ser 6 ou 12 meses.',
                );
            }

            periodoMeses = Number(periodo) as PeriodoIndicadores;
        }

        return this.service.obter(periodoMeses);
    }
}