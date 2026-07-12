# Checklist de deploy

## Supabase

- [ ] Criar projeto no Supabase
- [ ] Rodar `supabase/schema.sql`
- [ ] Ativar Google Provider
- [ ] Configurar Site URL
- [ ] Configurar Redirect URLs
- [ ] Copiar URL do projeto
- [ ] Copiar anon key
- [ ] Copiar service role key

## Local

- [ ] Criar `.env.local`
- [ ] Preencher variáveis
- [ ] Rodar `npm install`
- [ ] Rodar `npm run dev`
- [ ] Testar login
- [ ] Criar formulário
- [ ] Publicar formulário
- [ ] Responder formulário
- [ ] Ver respostas
- [ ] Testar analytics
- [ ] Testar exportações

## Vercel

- [ ] Subir projeto no GitHub
- [ ] Importar na Vercel
- [ ] Configurar variáveis de ambiente
- [ ] Deploy
- [ ] Atualizar URL do Supabase Auth
- [ ] Testar `/auth/callback`
- [ ] Testar formulário público


## Validação técnica

- [ ] Rodar `npm run lint`
- [ ] Rodar `npm run typecheck`
- [ ] Rodar `npm run build` com as variáveis reais configuradas
- [ ] Conferir se o Google OAuth redireciona para `/auth/callback`
- [ ] Conferir se a `SUPABASE_SERVICE_ROLE_KEY` está somente nas variáveis de servidor da Vercel
