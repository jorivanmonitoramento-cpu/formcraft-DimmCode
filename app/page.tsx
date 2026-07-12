import Link from "next/link";
import { ArrowRight, BarChart3, DatabaseZap, FileDown, LockKeyhole, ShieldCheck, Workflow } from "lucide-react";

const features = [
  { icon: Workflow, title: "Construtor por sessões", text: "Crie páginas, perguntas, opções e fluxos de resposta com organização profissional." },
  { icon: LockKeyhole, title: "Login Google e permissões", text: "Rotas privadas, proteção no backend e controle de acesso por criador." },
  { icon: BarChart3, title: "Analytics visual", text: "Gráficos de pizza, barras, métricas e respostas textuais em uma visão clara." },
  { icon: FileDown, title: "Exportações", text: "Exporte respostas em CSV, JSON, XML e relatórios em PDF." },
  { icon: ShieldCheck, title: "Base LGPD", text: "Consentimento, data do aceite e estrutura preparada para privacidade." },
  { icon: DatabaseZap, title: "SaaS-ready", text: "Arquitetura preparada para planos, empresas, templates, webhooks e WhatsApp." }
];

export default function HomePage() {
  return (
    <main>
      <section className="container-page grid min-h-[calc(100vh-80px)] items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <div className="mb-6 inline-flex rounded-full border border-brand-100 bg-brand-50 px-4 py-2 text-sm font-black text-brand-700">
            Form Builder profissional para micro SaaS
          </div>
          <h1 className="max-w-4xl text-4xl font-black tracking-tight text-slate-950 sm:text-6xl">
            Crie formulários, colete respostas e gere relatórios com uma base segura.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Projeto completo em Next.js + Supabase, com autenticação Google, dashboard, builder, página pública, respostas, exportações, analytics e estrutura de LGPD.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="btn-primary">
              Abrir Dashboard <ArrowRight size={18} />
            </Link>
            <a href="#recursos" className="btn-secondary">Ver recursos</a>
          </div>
        </div>
        <div className="card overflow-hidden p-4">
          <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-slate-950 p-6 text-white">
            <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <p className="text-sm font-bold text-brand-100">Pesquisa de satisfação</p>
              <h2 className="mt-2 text-3xl font-black">Como foi sua experiência?</h2>
              <div className="mt-6 space-y-4">
                {["Atendimento", "Qualidade", "Entrega", "Suporte"].map((item, index) => (
                  <div key={item} className="rounded-2xl bg-white p-4 text-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{item}</span>
                      <span className="text-sm text-slate-500">{80 + index * 4}%</span>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-brand-600" style={{ width: `${80 + index * 4}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="recursos" className="container-page py-16">
        <div className="max-w-2xl">
          <p className="font-black uppercase tracking-widest text-brand-600">Recursos</p>
          <h2 className="mt-3 text-3xl font-black text-slate-950">Tudo que um MVP SaaS precisa para começar bem.</h2>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="card p-6">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <feature.icon size={24} />
              </div>
              <h3 className="text-lg font-black text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="lgpd" className="container-page pb-20">
        <div className="card grid gap-8 p-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="font-black uppercase tracking-widest text-brand-600">Privacidade</p>
            <h2 className="mt-3 text-3xl font-black text-slate-950">Base preparada para LGPD.</h2>
          </div>
          <p className="text-base leading-8 text-slate-600">
            O projeto registra consentimento, data do aceite, bloqueia acesso público às respostas e prepara a estrutura para exclusão/exportação de dados futuramente. A responsabilidade pela finalidade da coleta é informada ao respondedor no momento do envio.
          </p>
        </div>
      </section>
    </main>
  );
}
