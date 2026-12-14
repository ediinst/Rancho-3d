# CHANGELOG.md

## 1.3.0 — 2026-12-14
- Three.js 0.170.0 e OrbitControls incorporados em `vendor/three/`.
- Import map aponta para arquivos locais, eliminando dependência de CDN na inicialização.
- Licença da biblioteca incluída no pacote.

## 1.2.0 — 2026-12-14
- Câmera inicial passa a enquadrar o habitante.
- Personagem fica explicitamente visível e a inicialização valida sua presença na cena.
- Diálogo recolhido por padrão e HUD minimalista com ícones SVG.
- Adicionados ícone SVG, manifesto e tratamento de falha de módulo.

## 1.1.0 — 2026-12-14
- Mundo inicial aberto com personagem, armazém, poço e saldo inicial.
- Economia e autonomia locais, agricultura progressiva, colheita, construção inicial e persistência.
- Separação entre diálogo/LLM e controle físico.
- Testes automatizados e CI.
