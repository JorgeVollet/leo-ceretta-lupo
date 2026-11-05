// Abas da página de catálogos (pedido do Leonardo em 03/11/2026: "menos abas").
//
// ATENÇÃO: a aba é só ONDE o catálogo aparece pro cliente. A regra de grade do carrinho
// (múltiplo de 3 ou de 6, ver lib/politica.ts) continua vindo do campo `segmento` do
// catálogo — por isso a aba fica aqui no código e não troca o segmento no banco.
// Ex.: Underwear Kids aparece na aba Infantil, mas segue com a grade de 3 do segmento
// "Internacional"; Meias Licenciadas aparece em Infantil e segue com a grade de 6 de "Meias".
//
// Catálogo novo que não estiver aqui cai numa aba com o nome do próprio segmento, no fim.

import type { Catalogo } from "@/lib/data";

export const ABAS: { nome: string; slugs: string[] }[] = [
  { nome: "Íntimo Masculino", slugs: ["cuecas"] },
  { nome: "Íntimo Feminino", slugs: ["lingerie", "loba"] },
  { nome: "Meias", slugs: ["meias-sport", "meias-femininas", "meias-masculinas"] },
  // meias infantis + Disney (licenciadas) + cuecas e calcinhas infantis (Underwear Kids)
  { nome: "Infantil", slugs: ["meias-kids", "meias-baby", "meias-licenciadas", "uk"] },
  // Lobinha Kids e Lobinha Baby juntos
  { nome: "Meia-calça", slugs: ["lobinha-kids", "lobinha-baby"] },
  { nome: "Praia", slugs: ["beachwear"] },
  { nome: "Lupo Sport", slugs: ["lsport", "lsport-atacado", "conjuntos"] },
  { nome: "Pijamas", slugs: ["pijamas"] },
];

const POSICAO = new Map<string, { aba: string; i: number; j: number }>();
ABAS.forEach((a, i) => a.slugs.forEach((s, j) => POSICAO.set(s, { aba: a.nome, i, j })));

/** Nome da aba em que o catálogo aparece. */
export function abaDoCatalogo(c: Pick<Catalogo, "slug" | "segmento">): string {
  return POSICAO.get(c.slug)?.aba ?? c.segmento;
}

/** Catálogos na ordem das abas (e, dentro da aba, na ordem da lista acima). */
export function ordenarPorAba<T extends Pick<Catalogo, "slug" | "segmento">>(catalogos: T[]): T[] {
  return catalogos
    .map((c, k) => ({ c, k, p: POSICAO.get(c.slug) }))
    .sort((a, b) => {
      const ia = a.p ? a.p.i : ABAS.length, ib = b.p ? b.p.i : ABAS.length;
      if (ia !== ib) return ia - ib;
      const ja = a.p ? a.p.j : a.k, jb = b.p ? b.p.j : b.k;
      return ja - jb;
    })
    .map((x) => x.c);
}
