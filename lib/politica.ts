// Regras de grade da política comercial, por segmento do catálogo.
// Fonte: COPY-SITE-LEONARDO.md / PoliticaComercial.tsx (política já publicada no site).
//
// "Grade em múltiplo de N" = a soma de peças pedidas daquele segmento (somando todos os
// tamanhos e cores escolhidos) precisa fechar em um múltiplo de N. Não validamos valor em
// R$ (não há preço extraído dos catálogos ainda) — só a contagem de peças por grade.

export type RegraGrade = {
  multiplo: number;   // passo do + / − e múltiplo que o grupo tem que fechar (1 = grade aberta)
  descricao: string;
  minimo?: number;    // mínimo de peças no grupo (pijama: 3 por referência)
  grupo?: string;     // o que soma junto no carrinho. Sem isso, soma pelo segmento
  rotulo?: string;    // nome do grupo no aviso do carrinho. Sem isso, o segmento
};

// Mapeamento pelo campo "segmento" da tabela/arquivo de catálogos.
const REGRAS_POR_SEGMENTO: Record<string, RegraGrade> = {
  "Íntimo Masculino": { multiplo: 3, descricao: "Grade em múltiplo de 3 (tamanho e cor)" }, // Cuecas
  "Íntimo Feminino": { multiplo: 3, descricao: "Grade em múltiplo de 3 (tamanho e cor)" }, // Lingerie, Loba
  Meias: { multiplo: 6, descricao: "Grade em múltiplo de 6" },
  Infantil: { multiplo: 6, descricao: "Grade em múltiplo de 6" }, // Meias Kids/Baby
  "Lupo Sport": { multiplo: 3, descricao: "Sortida, mínimo de 3 peças" },
  Praia: { multiplo: 3, descricao: "Sortida, mínimo de 3 peças" }, // Beachwear
  Internacional: { multiplo: 3, descricao: "Grade em múltiplo de 3 (tamanho e cor)" }, // UK
};

const REGRA_PADRAO: RegraGrade = { multiplo: 3, descricao: "Grade em múltiplo de 3" };

export function regraDoSegmento(segmento: string): RegraGrade {
  return REGRAS_POR_SEGMENTO[segmento] ?? REGRA_PADRAO;
}

// ---------------------------------------------------------------------------
// Regras por PRODUTO (pedido do Leonardo em 27/11/2026). Ganham da regra do segmento.
//
// 1. Meia-calça é múltiplo de 6, não de 3 — a política publicada já dizia isso
//    ("Meias e meia-calça: múltiplo de 6"), mas a Loba está no segmento Íntimo Feminino
//    (3) e os Lobinha nos segmentos Kids/Baby (caíam no padrão 3).
//    Vale pra Lobinha Kids, Lobinha Baby e, na Loba, as linhas Opaca, Fina, 3/4,
//    Segunda Pele, Atributos (shorts/bermudas) e Leggings (2º áudio do Leonardo, 27/11).
//    Calças da Loba: de 1 em 1, mínimo 3 por referência (igual pijama).
//    Linha Terapêutica ele não falou: segue no 3 do segmento.
// 2. Soquete Fina 05530 vai SEMPRE em múltiplo de 12.
// 3. Pijama: grade aberta, de 1 em 1, mas no mínimo 3 peças por referência
//    (pode misturar tamanho e cor dentro da referência).
// 4. LSport / fitness (05/12/2026, áudio do Leonardo): igual ao pijama — de 1 em 1,
//    mínimo 3 por referência. Vale pros 3 catálogos do segmento "Lupo Sport"
//    (lsport, lsport-atacado e conjuntos).
//
// A regra vai gravada junto do item no carrinho (ItemCarrinho.regra), porque a "linha"
// do produto só existe na hora de escolher.
// ---------------------------------------------------------------------------

const MEIA_CALCA: RegraGrade = {
  multiplo: 6,
  descricao: "Grade em múltiplo de 6",
  grupo: "meia-calca",
  rotulo: "Loba / Meia-calça",
};
const CATALOGOS_MEIA_CALCA = new Set(["lobinha-kids", "lobinha-baby"]);
const LINHAS_SEIS_LOBA = new Set([
  "Linha Opaca",
  "Linha Fina",
  "Linha 3/4",
  "Linha Segunda Pele",
  "Linha Atributos", // shorts, bermudas, corsário
  "Leggings Sem Costura",
]);
const LINHAS_ABERTAS_LOBA = new Set(["Calças Comfy"]);
const CATALOGOS_LSPORT = new Set(["lsport", "lsport-atacado", "conjuntos"]);

// grade aberta (de 1 em 1) com mínimo de 3 peças na referência
function abertaMinimo3(codigo: string, rotulo: string): RegraGrade {
  return {
    multiplo: 1,
    minimo: 3,
    descricao: "Grade aberta, de 1 em 1 — mínimo de 3 peças por referência (pode misturar tamanho e cor)",
    grupo: `ref:${codigo}`,
    rotulo: `${rotulo} ${codigo}`,
  };
}
// referência (sem o sufixo -001) → múltiplo fixo
const MULTIPLO_POR_REFERENCIA: Record<string, number> = { "05530": 12 };

export function regraDoProduto(p: {
  catalogoSlug: string;
  segmento: string;
  codigo: string;
  linha?: string;
}): RegraGrade {
  const referencia = (p.codigo || "").split("-")[0];
  const fixo = MULTIPLO_POR_REFERENCIA[referencia];
  if (fixo) {
    return {
      multiplo: fixo,
      descricao: `Esta referência vai sempre em múltiplo de ${fixo}`,
      grupo: `ref:${referencia}`,
      rotulo: `Ref. ${p.codigo}`,
    };
  }
  if (p.catalogoSlug === "pijamas" || p.segmento === "Pijamas") return abertaMinimo3(p.codigo, "Pijama");
  if (CATALOGOS_LSPORT.has(p.catalogoSlug) || p.segmento === "Lupo Sport") return abertaMinimo3(p.codigo, "LSport");
  if (CATALOGOS_MEIA_CALCA.has(p.catalogoSlug)) return MEIA_CALCA;
  if (p.catalogoSlug === "loba" && p.linha) {
    if (LINHAS_SEIS_LOBA.has(p.linha)) return MEIA_CALCA;
    if (LINHAS_ABERTAS_LOBA.has(p.linha)) return abertaMinimo3(p.codigo, "Calça");
  }
  return regraDoSegmento(p.segmento);
}

export type ValidacaoGrade = {
  chave: string;
  segmento: string; // rótulo mostrado no carrinho (segmento ou nome do grupo)
  totalPecas: number;
  multiplo: number;
  descricao: string;
  ok: boolean;
  faltam: number; // peças que faltam pra fechar o próximo múltiplo (0 se já ok)
};

/**
 * Recebe os itens do carrinho e devolve, por grupo de grade, se fecha a política.
 * Item com `regra` (gravada ao escolher o produto) usa ela; item antigo sem `regra`
 * cai na regra do segmento, como era antes.
 */
export function validarGrades(
  itens: { segmento: string; quantidade: number; regra?: RegraGrade }[]
): ValidacaoGrade[] {
  const grupos = new Map<string, { regra: RegraGrade; rotulo: string; total: number }>();
  for (const item of itens) {
    const regra = item.regra ?? regraDoSegmento(item.segmento);
    const chave = regra.grupo ?? `seg:${item.segmento}`;
    const g = grupos.get(chave) ?? { regra, rotulo: regra.rotulo ?? item.segmento, total: 0 };
    g.total += item.quantidade;
    grupos.set(chave, g);
  }

  return Array.from(grupos.entries()).map(([chave, { regra, rotulo, total }]) => {
    const multiplo = Math.max(1, regra.multiplo);
    const resto = total % multiplo;
    const faltaMultiplo = resto === 0 ? 0 : multiplo - resto;
    const faltaMinimo = Math.max(0, (regra.minimo ?? 0) - total);
    const faltam = Math.max(faltaMultiplo, faltaMinimo);
    return {
      chave,
      segmento: rotulo,
      totalPecas: total,
      multiplo,
      descricao: regra.descricao,
      ok: total > 0 && faltam === 0,
      faltam,
    };
  });
}
