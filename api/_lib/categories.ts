// Lista de categorias válidas, espelhando os slugs de src/data/collections.ts.
// Duplicado de propósito (em vez de importar collections.ts aqui): aquele arquivo
// importa as imagens estáticas via Vite (`import x from '../assets/joias/x.jpg'`),
// o que não é seguro de trazer para dentro de uma function do Vercel (empacotada
// separadamente, sem o pipeline de assets do Vite). Se uma categoria nova for
// adicionada em collections.ts, adicione o slug aqui também.
export const CATEGORY_SLUGS = ['aliancas', 'aneis', 'solitarios', 'relogios', 'masculino'] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export function isCategorySlug(value: string): value is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}
