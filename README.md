# TRAMA — Sistema de Gestão do ELLP

O **TRAMA** é um sistema web desenvolvido para apoiar a organização das atividades do projeto de extensão **ELLP (Ensino Lúdico de Lógica de Programação)**, da UTFPR — Campus Cornélio Procópio.

A aplicação centraliza o cadastro de voluntários, a organização de oficinas, os vínculos entre voluntários e oficinas, os registros de atendimentos e a consulta de indicadores do projeto.

---

## 👥 Integrantes da Equipe
Este projeto foi desenvolvido por:
* **Jad Martins de Lima**
* **Maxine Lourenço da Silva**
* **Nuno Miguel Guerra Junior**

---

## Objetivos

- Organizar os cadastros e as informações dos voluntários.
- Registrar oficinas, seus responsáveis, datas, horários e locais.
- Gerenciar a participação dos voluntários nas oficinas e suas respectivas horas.
- Registrar instituições atendidas e a quantidade de crianças participantes.
- Disponibilizar histórico de participação e emissão de termo em PDF.
- Apresentar indicadores para acompanhamento e prestação de contas do projeto.

## Perfis de acesso

O sistema possui dois perfis:

- **COORDENADOR:** gerencia voluntários, oficinas, vínculos e atendimentos, além de consultar o painel de indicadores.
- **VOLUNTARIO:** consulta o próprio histórico e as oficinas às quais está vinculado.

As permissões são aplicadas pelo backend. A interface também apresenta opções conforme o perfil autenticado, mas a autorização definitiva é validada pela API.

## Funcionalidades

### Coordenação

- Login por e-mail e senha.
- Cadastro de voluntários, com criação opcional de credenciais de acesso.
- Consulta, edição e desligamento de voluntários.
- Cadastro, consulta, edição e exclusão de oficinas.
- Vinculação de voluntários às oficinas, com definição de papel e carga horária.
- Edição e remoção de vínculos.
- Registro e remoção de atendimentos por oficina.
- Painel com voluntários ativos, total de voluntários, horas, oficinas realizadas e crianças atendidas.
- Gráfico de oficinas por mês e ranking de voluntários por horas.
- Filtros do painel: todo o período, últimos 12 meses e últimos 6 meses.

### Voluntário

- Login com credenciais fornecidas pela coordenação.
- Consulta das oficinas em que está vinculado.
- Consulta do próprio histórico e das horas registradas.
- Emissão do termo de voluntariado em PDF.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | Next.js 14, React 18, TypeScript e Tailwind CSS |
| Backend | Node.js 20+, NestJS 10 e TypeScript |
| API | REST, autenticação JWT e Swagger/OpenAPI |
| Persistência | PostgreSQL 16 e Prisma ORM 5 |
| Ambiente local do banco | Docker Compose |
| PDF | `pdf-lib` |
| Testes backend | Jest e ts-jest |

## Arquitetura e organização

O projeto está dividido em duas aplicações independentes:

```text
Certificadora-Identitaria-main/
├── README.md
├── frontend/
│   ├── package.json
│   ├── .env.local.example
│   └── src/
│       ├── app/          # páginas e rotas Next.js
│       ├── components/   # componentes reutilizáveis da interface
│       └── lib/          # API, autenticação, tipos, formatação e regras de apoio
└── backend/
    ├── package.json
    ├── .env.example
    ├── Dockerfile
    ├── docker-compose.yml
    ├── prisma/
    │   ├── schema.prisma
    │   └── migrations/
    └── src/
        ├── common/       # guards, decorators, filtros e utilitários
        ├── config/       # validação das variáveis de ambiente
        ├── modules/      # auth, voluntários, oficinas, vínculos, atendimentos e indicadores
        └── prisma/       # conexão e serviço do Prisma
```

O frontend consome a API por meio de `frontend/src/lib/api.ts`. A camada `frontend/src/lib/oficinas.ts` organiza as operações de oficinas, vínculos e atendimentos, enquanto `frontend/src/lib/hooks.ts` centraliza o carregamento compartilhado desses dados.

No backend, os módulos seguem a separação entre controller, service e repository. O Prisma é utilizado para acessar o PostgreSQL.

## Requisitos para execução local

- Windows 10/11 ou outro sistema compatível com Node.js e Docker.
- Node.js 20 ou superior.
- npm.
- Docker Desktop com Docker Compose disponível e em execução.
- Git (opcional, caso o projeto seja clonado do repositório).

Não é necessário instalar o PostgreSQL diretamente no Windows. O Docker Compose inicia o PostgreSQL 16 utilizado pelo projeto.

## Configuração e execução

O frontend e o backend devem ser executados em terminais separados.

### 1. Backend e banco de dados

Abra um terminal na pasta `backend`:

```bash
cd backend
```

Crie o arquivo local de ambiente a partir do exemplo.

**PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Prompt de Comando (CMD):**

```cmd
copy .env.example .env
```

Se o arquivo `.env` já existir, não o sobrescreva sem conferir as configurações. Abra-o e revise principalmente `DATABASE_URL`, `JWT_SECRET` e `FRONTEND_URL`. Para desenvolvimento local, o `DATABASE_URL` do exemplo aponta para o PostgreSQL criado pelo Docker Compose. Substitua o valor de exemplo de `JWT_SECRET` por um segredo aleatório com pelo menos 16 caracteres.

Instale as dependências:

```bash
npm ci
```

Inicie o banco de dados:

```bash
docker compose up -d
```

Confira o container:

```bash
docker compose ps
```

O serviço `trama-postgres` deve aparecer como `healthy` após a verificação de saúde.

Gere o Prisma Client e aplique as migrations no banco local:

```bash
npm run prisma:generate
npm run prisma:migrate:dev
```

Crie o usuário inicial da coordenação:

```bash
npm run prisma:seed
```

No banco local, se nenhuma variável `SEED_COORDENADOR_EMAIL` ou `SEED_COORDENADOR_SENHA` tiver sido definida, o seed utiliza:

- E-mail: `coordenador@ellp.utfpr.edu.br`
- Senha inicial: `coordenador123`

Essas credenciais são somente para desenvolvimento local. Troque a senha e configure credenciais fortes antes de qualquer uso fora do ambiente local. O seed utiliza `upsert` sem atualizar um usuário já existente; portanto, executá-lo novamente não redefine a senha de uma conta que já foi criada.

Inicie a API:

```bash
npm run start:dev
```

Endereços locais:

- API: `http://localhost:3333/api`
- Swagger: `http://localhost:3333/api/docs`
- Health check: `http://localhost:3333/api/health`

### 2. Frontend

Abra um segundo terminal na pasta `frontend`:

```bash
cd frontend
```

Crie o arquivo `.env.local`.

**PowerShell:**

```powershell
Copy-Item .env.local.example .env.local
```

**CMD:**

```cmd
copy .env.local.example .env.local
```

O exemplo configura `NEXT_PUBLIC_API_URL=http://localhost:3333/api`. Se a API estiver em outro endereço, atualize essa variável e reinicie o Next.js.

Instale as dependências e inicie o frontend:

```bash
npm ci
npm run dev
```

A interface ficará disponível em `http://localhost:3000`.

### 3. Encerrar os serviços

Para parar o frontend e o backend, pressione `Ctrl + C` em cada terminal.

Para parar o container PostgreSQL sem apagar os dados:

```bash
docker compose down
```

**Atenção:** `docker compose down -v` também remove o volume do banco e apaga os dados locais armazenados nele. Use esse comando somente quando realmente desejar reiniciar o banco do zero.

## Indicadores e períodos

O painel consome o endpoint `GET /api/indicadores`.

- Sem parâmetro: considera todo o período disponível até a data atual.
- `?periodo=12`: considera os últimos 12 meses para oficinas, horas, crianças atendidas, série mensal e ranking.
- `?periodo=6`: considera os últimos 6 meses para essas mesmas métricas.

As quantidades de voluntários ativos e de voluntários cadastrados são totais atuais e não variam com o filtro temporal. O endpoint é restrito ao perfil COORDENADOR.

## Testes e verificações

### Backend

Na pasta `backend`:

```bash
npm run build
npm test -- --runInBand
npm run test:cov
```

### Frontend

Na pasta `frontend`:

```bash
npm run build
npm run lint
```

O build do frontend também executa a verificação de tipos do TypeScript.

### Testes funcionais sugeridos

1. Entrar como coordenador e verificar o painel.
2. Cadastrar um voluntário, consultar seu detalhe e editar seus dados.
3. Criar uma oficina e conferir sua exibição na listagem e no calendário.
4. Vincular um voluntário à oficina e conferir papel e horas.
5. Registrar um atendimento e conferir a quantidade de crianças.
6. Atualizar a página e confirmar que os dados continuam persistidos.
7. Entrar com uma conta de voluntário e verificar se o acesso fica restrito ao próprio histórico e às oficinas em que está vinculado.
8. Testar os três períodos do painel.
9. Verificar as operações de edição e exclusão permitidas à coordenação.

## Documentação complementar

- [Frontend: instalação, execução e estrutura](frontend/README.md)
- [Backend: configuração, API, banco de dados e testes](backend/README.md)
- [Contrato dos endpoints e regras de integração](frontend/API-OFICINAS.md)
