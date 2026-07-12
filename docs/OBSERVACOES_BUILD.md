# Observações de build

Esta versão não usa `middleware.ts` para proteger rotas, porque o middleware com Supabase pode forçar execução no Edge Runtime e causar erro de build/prerender em algumas versões do Next.js/Vercel.

As rotas privadas continuam protegidas nos Server Components e nas APIs:

- `/dashboard`
- `/forms/new`
- `/forms/[id]/builder`
- `/forms/[id]/responses`
- `/forms/[id]/analytics`
- APIs de respostas, analytics e exportações

O botão de autenticação também foi ajustado para criar o cliente Supabase apenas no navegador, evitando erro de prerender na página `/_not-found`.
