# FormCraft DimmCode — Supabase + Vercel

Aplicativo full-stack de criação de formulários, semelhante ao Google Forms, convertido novamente para **Supabase + Vercel**. O projeto usa **Next.js**, **TypeScript**, **Tailwind CSS**, **Supabase Auth**, **Supabase PostgreSQL** e regras de segurança com RLS.

O projeto foi estruturado como um MVP profissional para evoluir futuramente para um micro SaaS com planos, empresas, templates, webhooks, WhatsApp e painel administrativo.

---

## Recursos incluídos

- Autenticação com Google via Supabase Auth
- Dashboard do criador
- Criação de formulários
- Builder com sessões/páginas
- Tipos de pergunta:
  - resposta curta
  - parágrafo
  - múltipla escolha
  - checkboxes
  - dropdown
- Tema com texto e imagem
- Status do formulário:
  - rascunho
  - publicado
  - fechado
  - arquivado
- Link público por slug
- Página pública para responder
- Paginação por sessões
- Validação de perguntas obrigatórias
- Controle de uma resposta por usuário
- Consentimento LGPD
- Visualização de respostas
- Exportação CSV, JSON, XML e PDF/HTML
- Dashboard analítico com gráficos
- Exportação de relatório PDF pelo navegador
- RLS no Supabase
- Rotas server-side protegidas
- Service Role usada apenas em rotas de servidor
- Projeto preparado para deploy na Vercel

---

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase RLS
- Recharts
- html2canvas
- jsPDF
- Zod

---

## Conversão aplicada

Esta versão remove a estrutura Neon/NextAuth e volta para:

- Supabase PostgreSQL como banco;
- Supabase Auth com Google OAuth;
- middleware de sessão Supabase SSR;
- schema SQL com RLS em `supabase/schema.sql`;
- variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`;
- deploy direcionado para Vercel.

## Como rodar localmente

### 1. Instale as dependências

```bash
npm install
```

### 2. Configure o Supabase

Crie um projeto no Supabase e execute o arquivo:

```txt
supabase/schema.sql
```

No Supabase:

1. Abra **SQL Editor**
2. Cole o conteúdo de `supabase/schema.sql`
3. Clique em **Run**

---

## Configurar login com Google no Supabase

No Supabase, vá em:

```txt
Authentication > Providers > Google
```

Ative o Google Provider e configure as chaves do Google Cloud.

Depois, em:

```txt
Authentication > URL Configuration
```

Configure:

```txt
Site URL:
http://localhost:3000
```

Redirect URLs:

```txt
http://localhost:3000/auth/callback
https://SEU-DOMINIO.vercel.app/auth/callback
```

Quando subir para domínio próprio, adicione também:

```txt
https://www.seudominio.com.br/auth/callback
https://seudominio.com.br/auth/callback
```

---

## Variáveis de ambiente

Crie um arquivo `.env.local` baseado no `.env.example`:

```bash
cp .env.example .env.local
```

No Windows CMD, use:

```cmd
copy .env.example .env.local
```

Preencha:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLIC
SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY
```

A chave `SUPABASE_SERVICE_ROLE_KEY` fica em:

```txt
Supabase > Project Settings > API > service_role
```

Atenção: **nunca exponha essa chave no frontend**.

---

## Rodar o projeto

```bash
npm install
npm run dev
```

Validação recomendada antes do deploy:

```bash
npm run lint
npm run typecheck
npm run build
```

Acesse:

```txt
http://localhost:3000
```

---

## Fluxo de uso

1. Entre com Google
2. Acesse o Dashboard
3. Crie um formulário
4. Abra o Builder
5. Crie sessões e perguntas
6. Publique o formulário
7. Copie o link público
8. Responda o formulário
9. Veja as respostas no Dashboard
10. Acesse Analytics
11. Exporte CSV, JSON, XML ou PDF

---

## Deploy na Vercel

### 1. Suba o projeto para o GitHub

```bash
git init
git add .
git commit -m "primeira versão do FormCraft"
git branch -M main
git remote add origin URL_DO_REPOSITORIO
git push -u origin main
```

### 2. Importe na Vercel

Na Vercel:

1. Clique em **Add New Project**
2. Escolha o repositório
3. Configure as variáveis de ambiente
4. Faça o deploy

Variáveis na Vercel:

```env
NEXT_PUBLIC_SITE_URL=https://SEU-PROJETO.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLIC
SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY
```

Depois atualize no Supabase:

```txt
Authentication > URL Configuration
```

Adicione:

```txt
https://SEU-PROJETO.vercel.app/auth/callback
```

---

## Estrutura de pastas

```txt
app/
  api/
    exports/
    forms/
    public/
  auth/
  dashboard/
  f/
  forms/
components/
  forms/
lib/
  supabase/
supabase/
  schema.sql
```

---

## Pontos importantes de segurança

- As respostas não são públicas.
- Apenas o criador pode acessar respostas, exportações e analytics.
- O backend valida permissões antes de exportar dados.
- A service role key só é usada no servidor.
- O banco possui RLS ativo.
- O sistema registra consentimento LGPD.
- O trigger do banco bloqueia resposta duplicada quando o formulário permite apenas uma resposta por usuário.

---

## Observações

A exportação em PDF das respostas é gerada no servidor com `pdfkit`. O Analytics possui botão de PDF usando `html2canvas` + `jsPDF` no navegador.

Em uma versão comercial futura, você pode evoluir o PDF do Analytics para geração server-side com Playwright ou serviço dedicado, melhorando paginação e fidelidade visual.

---

## Próximas melhorias recomendadas

- Cadastro de empresas/organizações
- Planos Free, Pro e Premium
- Limite de formulários por plano
- Limite de respostas por plano
- QR Code por formulário
- Templates prontos
- Webhooks
- Integração com WhatsApp
- Envio de e-mail ao receber resposta
- Página comercial pública do produto
- Painel Super Admin
- Exclusão/exportação de dados do usuário
- Política de privacidade personalizada por formulário

---

## Desenvolvido para

**DimmCode Sistemas e Assessoria em TI**

Projeto base preparado para evolução como micro SaaS.

## Correção de build /_not-found

Esta versão foi ajustada para evitar erro de build em `/_not-found/page`:

- o cliente Supabase do navegador não é mais criado durante o prerender;
- `middleware.ts` foi removido para evitar incompatibilidade de Supabase SSR no Edge Runtime em alguns builds;
- as páginas privadas continuam protegidas por Server Components e APIs;
- a rota `/forms/new` agora valida sessão no servidor antes de renderizar.

Antes do deploy, rode:

```bash
npm run lint
npm run typecheck
npm run build
```

Na Vercel, confirme se as variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `NEXT_PUBLIC_SITE_URL` estão cadastradas.
