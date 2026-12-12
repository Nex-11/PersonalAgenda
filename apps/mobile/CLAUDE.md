# apps/mobile (Expo SDK 58, só PWA)

App do motorista. Corre no browser do telemóvel como PWA; **não há builds nativas, EAS, lojas, `ios/` nem `android/`**. Não sugerir nem configurar nada disso.

## Expo muda a cada SDK. Não confiar na memória

1. Confirmar a versão em `package.json` (hoje `expo ~58`).
2. Consultar `https://docs.expo.dev/versions/v58.0.0/` e, para o resto, `https://docs.expo.dev/llms.txt`.
3. Instalar dependências com `npx expo install <pacote>` dentro de `apps/mobile` (nunca `pnpm add`), para ficar com versões compatíveis.

## Arquitetura (ver `docs/arquitetura.md`)

- Rotas em `src/app/` (Expo Router; cada ficheiro é um ecrã). Código que não é rota fica fora dessa pasta.
- **Offline-first**: os dados vivem em Dexie (`src/lib/db.ts`). Toda a escrita local passa por `src/lib/repo.ts`, que marca `_dirty` e pede sincronização. Nunca escrever na BD local diretamente a partir de um ecrã.
- Sincronização silenciosa em `src/lib/sync.ts` (last-write-wins por `updatedAt`, soft delete).
- `web.output = "single"` (SPA). `public/index.html`, manifesto e service worker (Workbox) são personalizados.

## UX (o utilizador tem ~50 anos e usa a app a trabalhar)

- Alvos de toque grandes, texto legível, poucos passos, ações principais sempre à vista.
- Escrever uma vez e depois escolher num dropdown (autocarros, carreiras, colegas).
- Falhas de rede nunca bloqueiam nem assustam: o registo fica local e sincroniza depois.
- Textos sempre em PT-PT.
- Usada num **iPhone**: seguir os padrões do iOS (cartões sem contorno, títulos grandes, área segura, "‹ Voltar").
- Ecrãs novos usam os tokens de `src/components/theme.ts` e os componentes de `ui.tsx`; não escrever cores soltas.
- A barra de tabs é flutuante: cada ecrã das tabs deixa `useTabBar().space` livre no fundo (`src/components/tabbar.ts`).
- Campos de hora passam por `formatTimeInput` (`src/components/time.ts`): o teclado numérico do iOS não tem ":".

## Ferramentas de teste

Ao carregar 7 vezes no título "Configurações" aparece (ou desaparece) um botão flutuante "DEV" que abre `/dev` (`src/app/dev.tsx`): apagar os serviços de um dia, apagar só os dados locais, ou apagar todos os registos (soft delete, sincroniza com o servidor). Funciona também na versão publicada; fica escondido até ser ativado neste telemóvel.

## Verificar

`pnpm --filter @pa/mobile typecheck`. Para ver a app: `pnpm dev:mobile` e carregar `w`. O service worker só é registado fora de `localhost`.
