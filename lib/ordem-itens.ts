// Ordem dos itens de um pedido (pedido do Leonardo em 03/11/2026).
// Ele digita o pedido no sistema da Lupo referência por referência, então a mesma referência
// precisa vir toda junta: primeiro pelo CÓDIGO, depois pelo TAMANHO na ordem da grade, depois pela COR.
// Antes vinha na ordem em que o cliente foi colocando no carrinho (71843 G branca, depois G preta,
// e o GG branca lá em cima).

type ItemOrdenavel = { codigo?: string; tamanho?: string; corCod?: string; cor?: string };

// letras de grade em ordem crescente
const GRADE = ["RN", "PP", "P", "M", "G", "GG", "XG", "XGG", "EG", "EGG", "EXG", "G1", "G2", "G3", "G4", "G5"];

/** Peso do tamanho pra ordenar: letras na ordem da grade; numeração ("30 a 36") pelo primeiro número. */
export function pesoTamanho(tamanho?: string): number {
  const t = (tamanho || "").trim().toUpperCase();
  const num = t.match(/^(\d+)/);
  if (num) return 100 + Number(num[1]);
  const token = t.split(/[\s(/•-]/)[0];
  const i = GRADE.indexOf(token);
  if (i >= 0) return i;
  if (/^(U|UN|UNICO|ÚNICO)$/.test(token)) return 90;
  return 500;
}

const comparaTexto = (a = "", b = "") => a.localeCompare(b, "pt-BR", { numeric: true });

/** Cópia dos itens agrupada por referência → tamanho → cor. Não altera o array original. */
export function ordenarItensPedido<T extends ItemOrdenavel>(itens: T[]): T[] {
  return [...(itens || [])].sort(
    (a, b) =>
      comparaTexto(a.codigo, b.codigo) ||
      pesoTamanho(a.tamanho) - pesoTamanho(b.tamanho) ||
      comparaTexto(a.tamanho, b.tamanho) ||
      comparaTexto(a.corCod || a.cor, b.corCod || b.cor)
  );
}
