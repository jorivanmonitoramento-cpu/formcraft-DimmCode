import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export function createLazyClient() {
  return new Proxy({}, {
    get(_target, prop) {
      if (typeof window === "undefined") {
        throw new Error("O cliente Supabase do navegador só pode ser usado no client-side.");
      }

      const client = createClient();
      const value = client[prop as keyof typeof client];
      return typeof value === "function" ? value.bind(client) : value;
    }
  }) as ReturnType<typeof createClient>;
}
