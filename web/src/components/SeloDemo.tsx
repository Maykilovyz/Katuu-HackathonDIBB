/** Selo discreto exibido no topo quando o app roda sem banco (modo demonstração). */
export function SeloDemo() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (url && chave) return null;

  return (
    <div className="mx-auto flex max-w-xl justify-end px-4 pt-2">
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full border border-marinho/15 bg-superficie/90 px-2.5 py-0.5 text-xs font-semibold text-suave shadow-sm"
      >
        <span aria-hidden className="size-1.5 rounded-full bg-turquesa-forte" />
        Demonstração
      </span>
    </div>
  );
}
