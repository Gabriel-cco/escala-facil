"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type MesVisibilidade = {
  chave: string; // "2024-12"
  rotulo: string; // "Dezembro 2024"
  todosVisiveis: boolean;
  grupoId: string;
};

export default function VisibilidadeEscalaButton({
  meses: inicial,
}: {
  meses: MesVisibilidade[];
}) {
  const [aberto, setAberto] = useState(false);
  const [meses, setMeses] = useState(inicial);
  const [salvando, setSalvando] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function toggleMes(chave: string, grupoId: string, novoValor: boolean) {
    if (salvando) return;
    setSalvando(chave);
    const [ano, mes] = chave.split("-").map(Number);
    const primeiroDia = `${ano}-${String(mes).padStart(2, "0")}-01`;
    const diasNoMes = new Date(ano, mes, 0).getDate();
    const ultimoDia = `${ano}-${String(mes).padStart(2, "0")}-${String(diasNoMes).padStart(2, "0")}`;
    const supabase = createClient();
    await Promise.all([
      supabase
        .from("events")
        .update({ visible: novoValor })
        .eq("group_id", grupoId)
        .gte("date", primeiroDia)
        .lte("date", ultimoDia),
      supabase
        .from("generated_months")
        .update({ published: novoValor })
        .eq("group_id", grupoId)
        .eq("year", ano)
        .eq("month", mes),
    ]);
    setMeses((prev) =>
      prev.map((m) => (m.chave === chave ? { ...m, todosVisiveis: novoValor } : m))
    );
    setSalvando(null);
    router.refresh();
  }

  if (meses.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
          aberto
            ? "border-primary bg-primary/5 text-primary"
            : "border-black/10 bg-transparent text-ink-soft hover:bg-black/[0.04]"
        }`}
      >
        Visibilidade
        <span className="text-[10px]">{aberto ? "▴" : "▾"}</span>
      </button>

      {aberto && (
        <div className="absolute left-0 top-full z-20 mt-1.5 min-w-[230px] rounded-[14px] border border-black/[0.08] bg-paper shadow-lg">
          <div className="border-b border-black/[0.06] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Visível para membros
          </div>
          <div className="flex flex-col py-1">
            {meses.map((m) => (
              <label
                key={m.chave}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 hover:bg-black/[0.03] ${
                  salvando === m.chave ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <span className="text-[13.5px] text-ink">{m.rotulo}</span>
                <input
                  type="checkbox"
                  checked={m.todosVisiveis}
                  disabled={!!salvando}
                  onChange={(e) => toggleMes(m.chave, m.grupoId, e.target.checked)}
                  className="h-4 w-4 flex-none rounded accent-primary"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
