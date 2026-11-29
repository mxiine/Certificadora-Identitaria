# Contrato de integração — API do TRAMA

Este documento descreve os endpoints NestJS consumidos pelo frontend para autenticação, voluntários, oficinas, vínculos, atendimentos e indicadores.

A URL base local é:

```text
http://localhost:3333/api
```

As rotas protegidas exigem o cabeçalho:

```http
Authorization: Bearer <token>
```

O token é obtido em `POST /auth/login`. O backend aplica as permissões por perfil; a tabela abaixo resume as permissões implementadas nos controllers e serviços.

## Perfis

- **COORDENADOR:** gerencia os cadastros e consulta os indicadores.
- **VOLUNTARIO:** consulta o próprio cadastro, histórico, as oficinas às quais está vinculado e os atendimentos dessas oficinas.

## 1. Autenticação

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| POST | `/auth/login` | Público | Autentica e retorna JWT e dados do usuário |

Corpo:

```json
{
  "email": "coordenador@ellp.utfpr.edu.br",
  "senha": "sua-senha"
}
```

Resposta de sucesso contém `accessToken` e `usuario`, com `id`, `email`, `perfil` e `voluntarioId` quando aplicável.

## 2. Voluntários

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| POST | `/voluntarios` | COORDENADOR | Cria cadastro; e-mail e senha são opcionais para criar acesso |
| GET | `/voluntarios` | COORDENADOR | Lista voluntários; aceita filtro `?status=ATIVO` ou `?status=INATIVO` |
| GET | `/voluntarios/:id` | COORDENADOR ou o próprio VOLUNTARIO | Consulta cadastro individual |
| PATCH | `/voluntarios/:id` | COORDENADOR | Atualiza dados cadastrais permitidos |
| PATCH | `/voluntarios/:id/desligar` | COORDENADOR | Desliga voluntário e registra data de saída |

Exemplo de cadastro sem credenciais:

```json
{
  "nome": "Ana da Silva",
  "curso": "Análise e Desenvolvimento de Sistemas",
  "contato": "(43) 99999-0000",
  "dataEntrada": "2026-03-01"
}
```

Exemplo de cadastro com acesso:

```json
{
  "nome": "Ana da Silva",
  "curso": "Análise e Desenvolvimento de Sistemas",
  "contato": "(43) 99999-0000",
  "dataEntrada": "2026-03-01",
  "email": "ana@example.com",
  "senha": "senha-inicial"
}
```

Quando o acesso for criado, e-mail e senha devem ser enviados juntos. A senha precisa ter pelo menos 6 caracteres.

## 3. Oficinas

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/oficinas` | COORDENADOR e VOLUNTARIO | Coordenação vê todas; voluntário vê somente as vinculadas a ele |
| GET | `/oficinas/:id` | COORDENADOR e VOLUNTARIO vinculado | Consulta detalhes |
| POST | `/oficinas` | COORDENADOR | Cria oficina |
| PATCH | `/oficinas/:id` | COORDENADOR | Atualiza campos permitidos |
| DELETE | `/oficinas/:id` | COORDENADOR | Exclui oficina e seus vínculos/atendimentos relacionados |

Corpo de criação:

```json
{
  "tema": "Introdução à Robótica",
  "descricao": "Atividade introdutória com programação e montagem.",
  "data": "2026-10-15",
  "horaInicio": "09:00",
  "horas": 4,
  "local": "UTFPR - Cornélio Procópio",
  "professor": "Nome do professor"
}
```

Regras dos campos:

- `tema`: texto obrigatório.
- `descricao`: texto opcional.
- `data`: data válida.
- `horaInicio`: formato `HH:mm`.
- `horas`: número positivo, correspondente à duração da oficina.
- `local`: texto.
- `professor`: texto obrigatório.

As respostas de oficina incluem os totais calculados pelo backend, como `totalCriancas` e `totalVoluntarios`.

## 4. Vínculos entre voluntários e oficinas

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/oficinas/:oficinaId/vinculos` | COORDENADOR e VOLUNTARIO vinculado | Lista vínculos; voluntário recebe somente o próprio vínculo |
| POST | `/oficinas/:oficinaId/vinculos` | COORDENADOR | Cria vínculo |
| PATCH | `/vinculos/:id` | COORDENADOR | Atualiza papel e/ou horas |
| DELETE | `/vinculos/:id` | COORDENADOR | Remove vínculo |
| GET | `/voluntarios/:voluntarioId/vinculos` | COORDENADOR ou o próprio VOLUNTARIO | Consulta histórico do voluntário, incluindo a oficina relacionada |

Corpo de criação:

```json
{
  "voluntarioId": "UUID-DO-VOLUNTARIO",
  "papel": "TUTOR",
  "horas": 4
}
```

`papel` aceita `TUTOR`, `MONITOR` ou `APOIO`. `horas` deve ser um número positivo.

Regras aplicadas pelo backend:

1. A mesma pessoa não pode ter dois vínculos para a mesma oficina.
2. Apenas voluntários com status `ATIVO` podem receber novos vínculos.
3. A data da oficina deve estar dentro do período de atuação do voluntário, considerando entrada e saída.
4. As horas do vínculo devem ser maiores que zero e não podem ultrapassar a duração da oficina.
5. Ao criar, editar ou remover vínculo, o backend recalcula `cargaHorariaTotal` do voluntário.
6. Ao reduzir a duração de uma oficina, os vínculos que ultrapassarem o novo limite são ajustados pelo backend.

**Não existe endpoint geral `GET /vinculos`.** Para montar uma visão agregada, o frontend lista as oficinas permitidas e consulta os vínculos de cada oficina. Para o histórico individual, utiliza `GET /voluntarios/:voluntarioId/vinculos`.

## 5. Atendimentos

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/oficinas/:oficinaId/atendimentos` | COORDENADOR e VOLUNTARIO vinculado | Lista atendimentos da oficina |
| POST | `/oficinas/:oficinaId/atendimentos` | COORDENADOR | Registra atendimento |
| DELETE | `/atendimentos/:id` | COORDENADOR | Remove atendimento |

Corpo de criação:

```json
{
  "instituicao": "Escola Municipal Exemplo",
  "quantidade": 25,
  "observacao": "Turma do período da manhã."
}
```

- `instituicao` é obrigatória.
- `quantidade` deve ser um número inteiro maior ou igual a 1.
- `observacao` é opcional.
- O identificador da oficina vai na URL (`/oficinas/:oficinaId/atendimentos`), não no corpo.

**Não existe endpoint geral `GET /atendimentos`.** Para uma visão agregada, o frontend consulta os atendimentos de cada oficina.

## 6. Indicadores

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/indicadores` | COORDENADOR | Retorna métricas do painel |

Na versão integrada do painel, o endpoint aceita estes filtros:

```text
GET /indicadores
GET /indicadores?periodo=12
GET /indicadores?periodo=6
```

- Sem `periodo`: considera todo o período disponível até hoje.
- `periodo=12`: últimos 12 meses.
- `periodo=6`: últimos 6 meses.
- Outros valores devem ser rejeitados com HTTP 400.

O retorno contém:

```json
{
  "voluntariosAtivos": 0,
  "voluntariosHistorico": 0,
  "horasVoluntariado": 0,
  "oficinasRealizadas": 0,
  "criancasAtendidas": 0,
  "oficinasPorMes": [
    { "mes": "2026-10", "total": 2 }
  ],
  "rankingVoluntarios": [
    {
      "voluntarioId": "UUID-DO-VOLUNTARIO",
      "nome": "Ana da Silva",
      "horas": 8
    }
  ]
}
```

As contagens de voluntários representam o cadastro atual e não mudam com o filtro de período. O filtro temporal é aplicado às oficinas realizadas, horas, crianças atendidas, agrupamento mensal e ranking. Oficinas futuras não são contabilizadas como realizadas.

## 7. Health check

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| GET | `/health` | Público | Confirma que a API consegue consultar o PostgreSQL |

URL local completa: `http://localhost:3333/api/health`.

Resposta esperada quando API e banco estão disponíveis:

```json
{
  "status": "ok",
  "uptime": 123
}
```

## 8. Tratamento de respostas

O frontend centraliza as requisições em `src/lib/api.ts`.

- `200`/`201`: operação concluída, conforme o endpoint.
- `204`: resposta sem conteúdo, quando aplicável.
- `400`: dados inválidos ou regra de negócio não atendida.
- `401`: token ausente, inválido ou expirado; a sessão do frontend é encerrada quando aplicável.
- `403`: perfil sem permissão para a operação ou acesso ao recurso não autorizado.
- `404`: recurso não encontrado.
- `409`: conflito, por exemplo, tentativa de duplicar vínculo ou e-mail de usuário.

A API usa validação global de DTOs, rejeitando campos não permitidos. O frontend deve enviar somente os campos definidos nos contratos acima.
