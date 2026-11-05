"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { supabaseBrowser } from "@/lib/supabase";
import { ordenarItensPedido } from "@/lib/ordem-itens";

type ItemPedido = {
  codigo: string;
  nome: string;
  tamanho: string;
  cor: string;
  corCod?: string;   // código da cor (kits sortidos)
  quantidade: number;
  catalogoTitulo?: string;
  img?: string;      // foto da cor escolhida
};

type Pedido = {
  id: number;
  criado_em: string;
  status: string;
  cliente_nome: string;
  cliente_loja: string | null;
  cliente_whatsapp: string;
  cliente_email: string | null;
  cliente_cidade: string | null;
  catalogo_slug: string;
  itens: ItemPedido[];
  total_pecas: number;
  observacoes: string | null;
  cliente_cnpj?: string | null;
  origem?: string | null;   // 'conta' | 'sem_conta' (pedido sem criar conta)
};

const cnpjFmt = (v?: string | null) => {
  const d = (v || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  return d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : v || "";
};

const STATUS_OPCOES = ["novo", "em_andamento", "concluido"];
const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  em_andamento: "Em andamento",
  concluido: "Concluído",
};

function formatarData(iso: string) {
  try {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export default function AdminPedidos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  // pedidos começam fechados (pedido do Leonardo): só o cliente aparece, clicou abre
  const [abertos, setAbertos] = useState<Set<number>>(new Set());
  const alternar = (id: number) =>
    setAbertos((atual) => {
      const n = new Set(atual);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });

  const carregar = useCallback(async () => {
    if (!supabaseBrowser) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }
    const { data, error } = await supabaseBrowser
      .from("pedidos")
      .select("*")
      .order("criado_em", { ascending: false });
    if (error) {
      setErro(
        "Não consegui carregar os pedidos. Confira se rodou o SUPABASE-pedidos.sql e se a policy " +
          "de leitura pra usuário logado (authenticated) foi criada."
      );
    } else {
      setPedidos((data as Pedido[]) || []);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function mudarStatus(id: number, status: string) {
    setPedidos((atual) => atual.map((p) => (p.id === id ? { ...p, status } : p)));
    if (!supabaseBrowser) return;
    await supabaseBrowser.from("pedidos").update({ status }).eq("id", id);
  }

  return (
    <AdminShell>
      <div className="mb-7 flex items-center justify-between">
        <div>
          <h1 className="font-display text-[26px] font-extrabold tracking-tight text-ink">Pedidos</h1>
          <p className="mt-1 text-[14px] text-mute">
            Pedidos enviados pelo carrinho do site, com tamanho, cor e quantidade escolhidos.
          </p>
        </div>
        <div className="flex gap-2">
          {pedidos.length > 0 && (
            <button
              onClick={() => setAbertos(abertos.size === pedidos.length ? new Set() : new Set(pedidos.map((p) => p.id)))}
              className="mono-label rounded border border-line px-3.5 py-2.5 text-ink/60 transition hover:text-ink"
            >
              {abertos.size === pedidos.length ? "Fechar todos" : "Abrir todos"}
            </button>
          )}
          <button
            onClick={carregar}
            className="mono-label rounded border border-line px-3.5 py-2.5 text-ink/60 transition hover:text-ink"
          >
            Atualizar
          </button>
        </div>
      </div>

      {erro && (
        <p className="mb-5 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{erro}</p>
      )}

      {carregando ? (
        <p className="text-[14px] text-mute">Carregando...</p>
      ) : pedidos.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center shadow-card">
          <p className="font-display text-[15px] font-extrabold text-ink">Nenhum pedido ainda</p>
          <p className="mt-1 text-[13px] text-mute">Assim que alguém fechar um pedido pelo site, ele aparece aqui.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pedidos.map((p) => {
            const aberto = abertos.has(p.id);
            const itens = ordenarItensPedido(p.itens || []);
            return (
            <div key={p.id} className={`rounded-lg border bg-white shadow-card transition ${aberto ? "border-accent/40 p-5" : "border-line p-0"}`}>
              {!aberto ? (
                /* fechado: uma linha com o cliente — toque pra abrir */
                <button
                  type="button"
                  onClick={() => alternar(p.id)}
                  aria-expanded={false}
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3.5 text-left transition hover:bg-bone"
                >
                  <span className="font-display text-[15px] font-extrabold tracking-tight text-ink">
                    Pedido de {p.cliente_loja || p.cliente_nome}
                  </span>
                  {p.cliente_loja && <span className="text-[12.5px] text-mute">{p.cliente_nome}</span>}
                  {p.origem === "sem_conta" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">sem conta</span>
                  )}
                  <span className="ml-auto flex items-center gap-3 text-[12px] text-mute">
                    <span>{formatarData(p.criado_em)}</span>
                    <span>{p.total_pecas} peças</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${p.status === "concluido" ? "bg-emerald-100 text-emerald-800" : p.status === "em_andamento" ? "bg-amber-100 text-amber-800" : "bg-accent/10 text-accent-deep"}`}>
                      {STATUS_LABEL[p.status] ?? p.status}
                    </span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
                  </span>
                </button>
              ) : (
              <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <button type="button" onClick={() => alternar(p.id)} aria-expanded className="text-left" title="Fechar este pedido">
                  <div className="font-display text-[15px] font-extrabold tracking-tight text-ink">
                    {p.cliente_nome} {p.cliente_loja && <span className="text-mute">— {p.cliente_loja}</span>}
                    {p.origem === "sem_conta" && (
                      <span className="ml-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-amber-800" title="Pedido enviado sem criar conta — confira o cliente">
                        sem conta
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[12.5px] text-mute">
                    {formatarData(p.criado_em)} · {p.total_pecas} peças · {p.catalogo_slug}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-[12.5px] text-mute">
                    <span>WhatsApp: {p.cliente_whatsapp}</span>
                    {p.cliente_cnpj && <span>CNPJ: {cnpjFmt(p.cliente_cnpj)}</span>}
                    {p.cliente_email && <span>E-mail: {p.cliente_email}</span>}
                    {p.cliente_cidade && <span>Cidade: {p.cliente_cidade}</span>}
                  </div>
                  <span className="mono-label mt-2 inline-flex items-center gap-1 text-[10.5px] text-ink/45">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 15l6-6 6 6" /></svg>
                    fechar
                  </span>
                </button>
                <select
                  value={p.status}
                  onChange={(e) => mudarStatus(p.id, e.target.value)}
                  className="mono-label rounded border border-line bg-white px-3 py-2 text-[12px] text-ink"
                >
                  {STATUS_OPCOES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s] ?? s}
                    </option>
                  ))}
                </select>
              </div>
              {/* itens agrupados por referência → tamanho → cor (lib/ordem-itens.ts) */}
              <div className="mt-4 divide-y divide-line">
                {itens.map((it, idx) => (
                  <div key={idx} className={`flex flex-wrap items-center gap-3 py-2.5 text-[13px] ${idx > 0 && itens[idx - 1].codigo !== it.codigo ? "border-t-2 !border-t-ink/15" : ""}`}>
                    {it.img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <a href={it.img} target="_blank" rel="noopener" title="Ver a foto da cor escolhida">
                        <img src={it.img} alt={it.cor} className="h-14 w-14 flex-none rounded border border-line bg-bone object-cover transition hover:border-accent" loading="lazy" />
                      </a>
                    )}
                    <span className="min-w-[180px] flex-1 text-ink">
                      {it.nome} <span className="text-mute">(cód. {it.codigo})</span>
                    </span>
                    <span className="text-mute">
                      Tam. {it.tamanho} · Cor{" "}
                      <b className="text-ink">{it.cor}</b>
                      {it.corCod && (
                        <span className="ml-1.5 rounded bg-accent/10 px-1.5 py-0.5 font-mono text-[11.5px] font-bold text-accent-deep" title="Código da cor escolhida">
                          {it.corCod}
                        </span>
                      )}
                      {" · "}{it.quantidade}x
                    </span>
                  </div>
                ))}
              </div>
              {p.observacoes && (
                <p className="mt-3 rounded bg-bone px-3 py-2 text-[12.5px] text-mute">Obs: {p.observacoes}</p>
              )}
              </>
              )}
            </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
