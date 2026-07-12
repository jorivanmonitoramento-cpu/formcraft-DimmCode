export default function Loading() {
  return (
    <main className="container-page py-10">
      <div className="grid gap-5">
        <div className="h-20 animate-pulse rounded-3xl bg-slate-200" />
        <div className="h-80 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    </main>
  );
}
