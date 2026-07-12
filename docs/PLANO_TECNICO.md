# Plano técnico do FormCraft DimmCode

## Objetivo

Criar um construtor de formulários profissional, com autenticação Google, dashboard do criador, builder, página pública de resposta, exportações, analytics e base LGPD.

## Arquitetura

- Frontend: Next.js App Router + React + Tailwind CSS
- Backend: Route Handlers do Next.js
- Banco: Supabase PostgreSQL
- Auth: Supabase Auth com Google OAuth
- Segurança: Supabase RLS + validação server-side
- Analytics: Recharts
- PDF: PDFKit no servidor para exportação de respostas e jsPDF/html2canvas no relatório visual de analytics

## Fluxo principal

1. Usuário entra com Google.
2. Trigger do Supabase cria registro em `public.users`.
3. Usuário cria formulário em `/forms/new`.
4. Usuário edita estrutura em `/forms/[id]/builder`.
5. Usuário publica o formulário.
6. Respondedor acessa `/f/[slug]`.
7. Sistema valida status, login, duplicidade e consentimento.
8. Resposta é salva em `responses` e `answers`.
9. Criador vê dados em respostas, exportações e analytics.

## Regras críticas

- Respostas nunca são públicas.
- Criador só acessa seus próprios formulários.
- Exportações validam autenticação e dono do formulário.
- Resposta única exige login.
- Formulários em rascunho, fechados ou arquivados não recebem respostas.
- Consentimento LGPD é obrigatório no envio.

## Melhorias futuras

- Empresas/organizações
- Planos e limites por assinatura
- Templates prontos
- QR Code
- E-mail automático
- Webhooks
- WhatsApp
- Super Admin
- Política de privacidade personalizada por formulário
