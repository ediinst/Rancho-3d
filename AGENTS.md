# AGENTS.md — Regras Permanentes do Projeto

- **Idioma:** Toda interface, textos visíveis, documentação e respostas devem estar em Português do Brasil (`pt-BR`).
- **Mobile-first:** Manter `100dvh`, `env(safe-area-inset-*)`, alvos de toque `>= 44x44px` e `font-size >= 16px` em controles de formulário.
- **Separação de lógica:** Manter regras puras de negócio (`wellLogic.js`, `gridLogic.js`) desacopladas do Three.js para permitir testes automatizados em Node via `npm test`.
- **Personagem:** `src/entities/characterShell.js` representa a casca anatômica; ao implementar locomoção/IA futuramente, preservar a hierarquia de articulações (`getJoints()`).
- **Persistência:** Qualquer alteração no formato salvo deve incrementar `schemaVersion` e manter migração retroativa em `WorldGridManager.importState()`.
