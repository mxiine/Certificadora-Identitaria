# TRAMA — Frontend

Interface web do TRAMA, sistema de gestão de voluntários, oficinas e atendimentos do projeto de extensão ELLP (UTFPR — Campus Cornélio Procópio).

## Tecnologias

- Next.js 14.2
- React 18
- TypeScript
- Tailwind CSS
- `pdf-lib` para geração do termo em PDF

O frontend consome a API REST NestJS que fica no diretório `../backend`.

## Estrutura

```text
frontend/
├── public/                  # arquivos estáticos
├── src/
│   ├── app/
│   │   ├── (app)/           # páginas protegidas por autenticação
│   │   │   ├── calendario/
│   │   │   ├── meu-historico/
│   │   │   ├── oficinas/
│   │   │   ├── painel/
│   │   │   └── voluntarios/
│   │   ├── login/            # tela de autenticação
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/           # formulários, calendário, gráficos e UI reutilizável
│   └── lib/
│       ├── api.ts            # cliente HTTP e tratamento de respostas
│       ├── auth.tsx          # sessão e contexto de autenticação
│       ├── config.ts         # nome do app e URL base da API
│       ├── format.ts         # formatação de datas e horas
│       ├── hooks.ts          # carregamento compartilhado de oficinas e relações
│       ├── oficinas.ts       # operações e regras de oficinas, vínculos e atendimentos
│       ├── termo.ts          # geração do termo em PDF
│       └── types.ts          # tipos compartilhados no frontend
├── .env.local.example
└── package.json
```

## Páginas disponíveis

| Rota | Perfil | Função |
|---|---|---|
| `/login` | Público | Autenticação |
| `/painel` | COORDENADOR | Indicadores, gráficos e ranking |
| `/voluntarios` | COORDENADOR | Listagem e consulta de voluntários |
| `/voluntarios/novo` | COORDENADOR | Cadastro de voluntário e acesso opcional |
| `/voluntarios/:id` | COORDENADOR | Detalhes, edição, desligamento e termo |
| `/oficinas` | COORDENADOR e VOLUNTARIO | Oficinas permitidas para o perfil |
| `/oficinas/nova` | COORDENADOR | Cadastro de oficina |
| `/oficinas/:id` | COORDENADOR e VOLUNTARIO autorizado | Detalhes, equipe e atendimentos |
| `/oficinas/:id/editar` | COORDENADOR | Edição de oficina |
| `/calendario` | COORDENADOR e VOLUNTARIO | Calendário de oficinas permitidas |
| `/meu-historico` | VOLUNTARIO | Histórico e termo do próprio voluntário |

## Configuração local

### 1. Pré-requisitos

- Node.js 20 ou superior e npm.
- Backend TRAMA em execução em `http://localhost:3333/api` ou em outro endereço configurado.

### 2. Configurar URL da API

Nesta pasta (`frontend`), crie `.env.local` a partir do exemplo.

**PowerShell:**

```powershell
Copy-Item .env.local.example .env.local
```

**CMD:**

```cmd
copy .env.local.example .env.local
```

O conteúdo padrão é:

```env
NEXT_PUBLIC_API_URL=http://localhost:3333/api
```

A variável `NEXT_PUBLIC_API_URL` é utilizada pelo navegador; portanto, deve conter uma URL acessível pelo computador que abre a interface. Depois de alterar `.env.local`, reinicie o servidor Next.js.

### 3. Instalar dependências

```bash
npm install
```

### 4. Iniciar o frontend

```bash
npm run dev
```

Acesse `http://localhost:3000`.

O backend precisa estar em execução antes de realizar login e utilizar as páginas que consultam dados.

## Comunicação com o backend

As requisições estão centralizadas em `src/lib/api.ts`.

- A URL base vem de `NEXT_PUBLIC_API_URL`.
- O login chama `POST /auth/login`.
- O token JWT retornado é mantido na sessão do navegador e enviado às rotas protegidas no cabeçalho `Authorization: Bearer <token>`.
- Erros HTTP são convertidos em `ApiError`, e respostas `401` podem disparar o evento de encerramento da sessão.
- `src/lib/oficinas.ts` adapta as rotas de oficinas, vínculos e atendimentos para as funções utilizadas pelas páginas.
- `src/lib/hooks.ts` carrega oficinas, vínculos e atendimentos para as telas que precisam desses dados.

Os registros de negócio são persistidos no PostgreSQL pelo backend. O `localStorage` é utilizado pelo frontend para manter a sessão; ele não é a fonte de dados de oficinas, vínculos ou atendimentos.

## Autenticação e permissões

A interface utiliza dois perfis: `COORDENADOR` e `VOLUNTARIO`.

- O coordenador acessa o painel, gerencia voluntários e mantém oficinas, vínculos e atendimentos.
- O voluntário acessa o próprio histórico e as oficinas às quais está vinculado.
- As restrições de autorização são verificadas novamente no backend. Ocultar um botão na interface não substitui a validação da API.

O cadastro de voluntário pode ser feito sem credenciais. Para permitir que o voluntário entre no sistema, a coordenação deve criar o acesso com e-mail e senha durante o cadastro, conforme as regras do backend.

## Scripts disponíveis

| Comando | Finalidade |
|---|---|
| `npm run dev` | Inicia Next.js em modo desenvolvimento na porta 3000 |
| `npm run build` | Verifica tipos/lint do build e gera a versão de produção |
| `npm run start` | Inicia a versão de produção na porta 3000 |
| `npm run lint` | Executa o lint do Next.js |

Para validar antes da entrega:

```bash
npm run build
npm run lint
```

Para executar a versão de produção localmente:

```bash
npm run build
npm run start
```

## Teste funcional recomendado

1. Acesse `/login` e entre com uma conta de coordenação.
2. Abra `/painel` e confira os indicadores.
3. Teste os filtros de todo o período, 12 meses e 6 meses.
4. Cadastre um voluntário e, se necessário, crie credenciais de acesso.
5. Cadastre uma oficina.
6. Na página da oficina, vincule o voluntário e registre um atendimento.
7. Atualize a página e confirme que os registros continuam disponíveis.
8. Entre com a conta de voluntário e confira `/oficinas` e `/meu-historico`.
9. Confira se o voluntário não consegue acessar dados de outro voluntário ou oficinas às quais não está vinculado.

## Documentação relacionada

- [README principal](../README.md)
- [Backend](../backend/README.md)
- [Contrato de integração da API](API-OFICINAS.md)
