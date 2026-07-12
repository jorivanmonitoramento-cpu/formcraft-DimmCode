export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente ausente: ${name}`);
  }
  return value;
}

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
