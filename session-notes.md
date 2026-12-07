## Última sessão — 22 de Setembro de 2026
**Contexto:** Painel de admin para o dono da loja subir fotos das coleções sozinho, sem
git/código/rebuild (pedido do usuário, planejado em plan mode — ver
`.claude/plans/merry-greeting-rossum.md` na home do usuário para o plano completo).
**Feito:**
- Projeto deixou de ser 100% estático: adicionada pasta `api/` (Vercel Serverless
  Functions) + `@vercel/blob` como dependência.
- `api/_lib/session.ts`: login por senha única (`ADMIN_PASSWORD`) + cookie de sessão
  assinado via HMAC (`ADMIN_SESSION_SECRET`), sem lib de auth nova.
- `api/_lib/manifest.ts`: catálogo dinâmico (categoria → fotos) guardado como um JSON
  único no Vercel Blob (`catalog/manifest.json`), com escrita protegida contra corrida
  (`ifMatch` no ETag + retry).
- `api/_lib/categories.ts`: lista de slugs válidos duplicada de propósito (não importa
  `collections.ts` dentro de `api/`, porque aquele arquivo puxa imagens via import do
  Vite, que não é seguro trazer pra dentro de uma function).
- Rotas: `api/admin/login.ts`, `logout.ts`, `session.ts`, `upload.ts` (gera token de
  upload direto do navegador pro Blob, sem passar pela function — necessário porque
  functions do Vercel têm limite de tamanho de corpo pequeno demais pra foto de
  celular), `confirm.ts` (navegador chama depois que o upload termina, pra registrar no
  manifest — decisão consciente de não depender do webhook `onUploadCompleted`, que
  exige URL pública e não funciona em `localhost`), `delete.ts`, `list.ts`; e
  `api/manifest.ts` (público, sem auth, é o que o site consome, cache de 15s).
- `src/lib/catalog.ts` + `src/hooks/useCatalog.ts`: no site público, fotos "seed" (fixas
  em `collections.ts`, como sempre foi) são somadas com as fotos dinâmicas do manifest.
  Se a busca do manifest falhar, cai pro catálogo só-estático em vez de quebrar o site.
- `src/lib/compressImage.ts`: comprime/redimensiona a foto no navegador antes do upload
  (canvas, sem lib nova), respeitando rotação EXIF (senão foto de celular sai deitada).
- `src/pages/AdminPage.tsx` (rota `/admin`, fora do `Layout` — sem header/footer/
  WhatsApp/banner de cookies do site): login → escolher categoria → enviar fotos →
  grade de fotos já enviadas com botão de excluir.
- `src/pages/CategoryPage.tsx`, `ItemPage.tsx`, `src/components/Collections.tsx`: agora
  usam `useCatalog()` + `mergeCategoryPhotos`/`countCategoryPhotos` em vez de só
  `category.photos` — inclui a contagem "Ver N fotos" da home, que senão ficaria errada
  assim que o dono subisse fotos novas.
- `vercel.json`: rewrite catch-all da SPA ajustado (`"/((?!api/).*)"`) pra não engolir
  `/api/*`.
- `tsconfig.api.json` (novo, mesmo padrão de `tsconfig.node.json`) + referência
  adicionada em `tsconfig.json`, pra `pnpm build` (`tsc -b`) também type-checar a pasta
  `api/`. Todos os imports relativos dentro de `api/` precisaram do sufixo `.js`
  explícito (exigência do `moduleResolution: nodenext`, já usado em `tsconfig.node.json`
  — sem isso, `tsc -b` falha com TS2835).
- `.env.example`: adicionadas `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`,
  `BLOB_READ_WRITE_TOKEN` (comentado, só documentação — a última é criada automaticamente
  pelo Vercel).
- `pnpm build` e `pnpm lint` rodando limpos (incluindo type-check da pasta `api/`).
- Verifiquei os tipos exatos do `@vercel/blob` (v2.8.0, instalado) direto nos `.d.ts` do
  pacote em vez de confiar de olhos fechados na documentação — `put`/`del` aceitam
  `ifMatch`, `head` retorna `etag`, `handleUpload` aceita `Request` (Web standard) sem
  problema.
**Decisões:**
- Fotos "seed" existentes (`src/assets/joias/`) não foram migradas pro Blob — ficam como
  estão, fotos novas do painel são somadas por cima. Zero risco pro catálogo atual, único
  custo é ter duas fontes de dado (mitigado: só `mergeCategoryPhotos` precisa saber disso).
- Senha única compartilhada (não múltiplos usuários) — adequado pro risco real (ferramenta
  interna, sem dado de pagamento/pessoal de terceiro).
- Fora do escopo desta v1, de propósito: reordenar fotos, editar categorias pelo painel,
  múltiplos usuários, pipeline de otimização de imagem além da compressão client-side,
  limpeza automática de blob órfão (upload que termina mas a confirmação falha).
**Pendências (só o usuário consegue fazer — acesso à conta Vercel):**
1. Painel do Vercel → Storage → Create Database → Blob, conectar ao projeto `saffir`.
2. Cadastrar env vars do projeto no Vercel: `ADMIN_PASSWORD` (senha de acesso ao
   `/admin`) e `ADMIN_SESSION_SECRET` (string aleatória qualquer).
3. Confirmar que `BLOB_READ_WRITE_TOKEN` foi criado automaticamente ao linkar o Blob
   store.
4. Push (feito nesta sessão) já dispara redeploy; depois de configurar as env vars,
   pode precisar de um redeploy manual pra elas serem aplicadas.
**Próximos passos:**
- Depois do setup no Vercel: testar o ciclo completo (login → upload de uma foto real do
  celular → conferir que aparece na página pública da categoria sem nenhum redeploy →
  excluir) — ver seção "Como testar" do plano salvo em
  `.claude/plans/merry-greeting-rossum.md`.

## Última sessão — 21 de Setembro de 2026
**Contexto:** SEO para ranquear no Google para "joalheria" e "joalheria Campos dos Goytacazes".
**Feito:**
- `index.html`: meta description e OG/Twitter tags reforçadas com "joalheria"; adicionado `<link rel="canonical">`; JSON-LD `JewelryStore` enriquecido (`url`, `description`, `priceRange`, `areaServed`, `@id`); `meta name="keywords"`, `robots`, `geo.region`/`geo.placename`.
- `public/robots.txt`: adicionada linha `Sitemap:`.
- `public/sitemap.xml` (novo): home + 5 páginas de coleção.
- `src/hooks/useDocumentMeta.ts` (novo): hook que define `<title>`/meta description por rota (sem SSR, mas dá título único a cada `CategoryPage`).
- `src/pages/CategoryPage.tsx`: usa `useDocumentMeta` com título/descrição por coleção.
- `src/components/Hero.tsx`: eyebrow "Joalheria em Campos dos Goytacazes" acima do H1 (reaproveitando classe `.eyebrow-rating`, que estava sem uso).
- `src/components/About.tsx`: "atelier de joias" → "joalheria" no primeiro parágrafo.
- `pnpm build` e `pnpm lint` rodados sem erros; confirmado que `sitemap.xml`/`robots.txt` vão para `dist/`.
- Transições de página: `src/components/PageTransition.tsx` (novo) + `Layout.tsx`, fade/subida ao trocar de rota via CSS (`@keyframes page-fade-in`, respeitando `prefers-reduced-motion`).
- `useScrollReveal` aplicado também em `CategoryPage.tsx` e `ItemPage.tsx` (antes só a Home tinha o efeito de revelar ao rolar).
- Commit `ebaef4a` (build+push pedido pelo usuário): inclui o acima + o carrossel do topo (`Carousel.tsx`) já estava pronto de sessão anterior usando fotos reais de campanha (`src/assets/joias/campanha-*.jpg`) em vez dos placeholders — revisado e incluído no mesmo push.
- Avaliações reais do Google: tentativa de automatizar via `scripts/fetch-google-reviews.mjs` + Google Places API falhou — todas as 19 execuções do workflow `.github/workflows/update-google-reviews.yml` no GitHub Actions retornavam erro (confirmado via API do GitHub), porque as secrets nunca foram cadastradas. Ao configurar a chave (projeto Google Cloud "Saffir-Joias", `verdant-bulwark-507511-u8`) e testar localmente, a API retornou `REQUEST_DENIED: faturamento não ativado` — usuário decidiu não pagar o pré-pagamento de R$150 pedido pelo Google. Commit `0b2b707`: desativado o `schedule:` do workflow (mantido `workflow_dispatch` pra rodar manual se um dia ativarem faturamento).
- `src/data/google-reviews.json` atualizado à mão com 6 avaliações reais copiadas pelo usuário direto do Google Maps (nota geral 4,8 · 14 avaliações confirmada pelo usuário, todas 5 estrelas). Uma avaliação negativa (Fabiana Avellar, reclamação de entrega/conserto) e 3 sem texto foram deixadas de fora, mesmo critério que o script automático usaria (`rating >= 4` e com texto).
- Bug reportado pelo usuário: carrossel de fotos não passava de slide no mobile. Causa: `.gallery-arrow{display:none}` abaixo de 640px e nenhum suporte a swipe por toque. Corrigido com `src/hooks/useSwipe.ts` (novo, hook genérico de detecção de swipe horizontal) aplicado em `Carousel.tsx` (galeria do topo) e `Reviews.tsx` (carrossel de avaliações), + `touch-action:pan-y` no CSS dos dois pra não brigar com o scroll vertical da página.
**Decisões:**
- URLs absolutas (canonical, OG, sitemap, JSON-LD) usam placeholder `https://www.saffirjoias.com.br` — domínio final ainda não definido pelo usuário. Todas marcadas com comentário `TODO(dominio)` para find-and-replace depois.
- Não implementado SSR/prerender (mudança de arquitetura maior que o pedido) nem geo coordinates no JSON-LD (sem dado confiável disponível).
- Reforço de "joalheria" no conteúdo visível feito com o mínimo de mudança visual possível (reuso de classe CSS já existente).
- Avaliações do Google: usuário escolheu manter atualização manual (em vez de widget de terceiro tipo Elfsight, ou da Google Business Profile API oficial) — sem custo, sem dependência externa, sem marca de terceiro no site. Trade-off: precisa voltar a colar avaliações nesse arquivo de tempos em tempos.
- Recusei implementar scraping automatizado do Google Maps (viola Termos de Serviço do Google e é frágil a mudanças de layout).
**Pendências:**
- Definir domínio final e substituir todas as ocorrências de `https://www.saffirjoias.com.br` (index.html, robots.txt, sitemap.xml).
- Reivindicar/otimizar o perfil da empresa no Google (Google Business Profile) — é o fator com mais peso para aparecer no "pacote local" do Google para buscas como "joalheria Campos dos Goytacazes"; isso fica fora do código do site.
- Considerar registrar o site no Google Search Console e submeter o `sitemap.xml` assim que o domínio estiver no ar.
- Voltar a `src/data/google-reviews.json` periodicamente (a cada 2-3 meses, sugestão) para colar avaliações novas do Google Maps manualmente.
- Arquivo `.env` local criado (fora do git) com a chave da Places API e o Place ID, caso decidam ativar o faturamento no futuro e reativar a automação.
**Próximos passos:**
- Assim que o domínio for escolhido: atualizar as URLs e fazer o deploy; depois enviar o site ao Search Console.

## Última sessão — 02 de Setembro de 2026
**Contexto:** Logo, carrossel de galeria + aviso de cookies, e auditoria de conformidade com CLAUDE.md.
**Feito:**
- Logo Saffir aplicada no Header e Footer (`src/assets/saffir-logo.png`, fundo removido via chroma-key para ficar transparente).
- Carrossel de galeria (`Carousel.tsx`) abaixo do Header, com placeholders SVG (Anéis, Alianças, Colares, Brincos, Relógios) — autoplay, setas, dots.
- Banner de aviso de cookies (`CookieConsent.tsx`), persistido em `localStorage`.
- Fix de CSS: `.btn` sem reset de `background`/`font-family` fazia `<button>` (ex.: "Recusar") renderizar com fundo branco ilegível.
- Auditoria de conformidade com CLAUDE.md: removida referência quebrada `@RTK.md` (arquivo nunca existiu em nenhum projeto), removida pasta duplicada `sistema-novo/` (já existe em `~/Downloads/sistema-novo/`, era cópia perdida), removido `saffir_backup.html` (HTML estático pré-migração, não usado), renomeado `package.json` de `"temp-app"` para `"saffir"`.
**Decisões:**
- CSS Modules / Vanilla CSS mantido para garantir flexibilidade e visual premium original.
- React hooks (`useState`) utilizados para o menu e o carrossel.
- Mantido no diretório atual a pedido do usuário (ao invés de C:\Mod\Scripts\).
- Imagens do carrossel são placeholders ilustrativos (sem fotos reais de joias disponíveis) até o usuário fornecer fotos do catálogo.
**Pendências:**
- Adicionar as fotos reais das coleções no grid (`Collections.tsx`).
- Trocar os placeholders SVG do carrossel por fotos reais das peças quando fornecidas.
**Próximos passos:**
- Subir as fotos do catálogo na pasta de assets assim que fornecidas e atualizar `Collections.tsx` e `Carousel.tsx`.
