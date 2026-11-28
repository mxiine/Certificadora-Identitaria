import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PerfilUsuario } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser } from '../../common/types/auth-user';
import { dataDentroDoPeriodo } from '../../common/utils/periodo.util';
import { VoluntariosRepository } from './voluntarios.repository';
import { CreateVoluntarioDto } from './dto/create-voluntario.dto';
import { UpdateVoluntarioDto } from './dto/update-voluntario.dto';

@Injectable()
export class VoluntariosService {
    constructor(
        private readonly repository: VoluntariosRepository,
        private readonly prisma: PrismaService,
    ) { }

    async create(dto: CreateVoluntarioDto) {
        if (dto.email) {
            const emailExistente = await this.prisma.usuario.findUnique({
                where: { email: dto.email },
            });

            if (emailExistente) {
                throw new ConflictException('Já existe um usuário com esse e-mail');
            }
        }

        return this.prisma.$transaction(async (tx) => {
            const voluntario = await tx.voluntario.create({
                data: {
                    nome: dto.nome,
                    curso: dto.curso,
                    contato: dto.contato,
                    dataEntrada: new Date(dto.dataEntrada),
                },
            });

            if (dto.email && dto.senha) {
                const senhaHash = await bcrypt.hash(dto.senha, 10);

                await tx.usuario.create({
                    data: {
                        email: dto.email,
                        senhaHash,
                        perfil: 'VOLUNTARIO',
                        voluntarioId: voluntario.id,
                    },
                });
            }

            return voluntario;
        });
    }

    findAll(status?: any) {
        return this.repository.findAll(status);
    }

    async findOne(id: string) {
        const voluntario = await this.repository.findById(id);

        if (!voluntario) {
            throw new NotFoundException('Voluntário não encontrado');
        }

        return voluntario;
    }

    async findOneForUser(id: string, user: AuthUser) {
        if (
            user.perfil === PerfilUsuario.VOLUNTARIO &&
            user.voluntarioId !== id
        ) {
            throw new ForbiddenException(
                'Você só pode acessar o seu próprio cadastro',
            );
        }

        return this.findOne(id);
    }

    // Atualiza os dados do voluntário verificando a consistência
    // entre a data de entrada e as oficinas já vinculadas.
    async update(id: string, dto: UpdateVoluntarioDto) {
        const voluntario = await this.findOne(id);

        let novaDataEntrada: Date | undefined;

        if (dto.dataEntrada !== undefined) {
            novaDataEntrada = new Date(dto.dataEntrada);

            if (Number.isNaN(novaDataEntrada.getTime())) {
                throw new BadRequestException('Data de entrada inválida');
            }

            // A entrada não pode ser posterior à data de saída.
            if (
                voluntario.dataSaida &&
                novaDataEntrada.getTime() > voluntario.dataSaida.getTime()
            ) {
                throw new BadRequestException(
                    'A data de entrada não pode ser posterior à data de saída do voluntário',
                );
            }

            // Verifica se a data de entrada realmente mudou.
            const dataAlterada =
                novaDataEntrada.getTime() !== voluntario.dataEntrada.getTime();

            if (dataAlterada) {
                const vinculos =
                    await this.repository.findDatasDasOficinasVinculadas(id);

                // Verifica se alguma oficina ficará fora do período de atuação.
                const oficinaInvalida = vinculos.find(({ oficina }) =>
                    !dataDentroDoPeriodo(
                        oficina.data,
                        novaDataEntrada!,
                        voluntario.dataSaida,
                    ),
                );

                if (oficinaInvalida) {
                    throw new BadRequestException(
                        `A nova data de entrada deixa a oficina "${oficinaInvalida.oficina.tema}" fora do período de atuação do voluntário. Revise o vínculo antes de alterar a data.`,
                    );
                }
            }
        }

        // Converte a data recebida como texto para Date antes de enviar ao Prisma.
        const dadosAtualizacao = {
            ...dto,
            ...(novaDataEntrada !== undefined
                ? { dataEntrada: novaDataEntrada }
                : {}),
        };

        return this.repository.update(id, dadosAtualizacao);
    }

    async desligar(id: string) {
        await this.findOne(id);

        return this.repository.update(id, {
            status: 'INATIVO',
            dataSaida: new Date(),
        });
    }
}