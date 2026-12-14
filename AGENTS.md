# AGENTS.md — Regras permanentes

- Idioma da interface e documentação: Português do Brasil.
- Mobile-first: respeitar 100dvh, safe areas, WebKit/Safari e alvos de toque de pelo menos 44px.
- Fonte canônica: `ediinst/Rancho-3d`, branch `main`. Não criar repositórios ou deploys paralelos.
- Atualizar código, testes e documentação juntos: README, AGENTS, PROJECT_STATUS, ARCHITECTURE, CHANGELOG e NEXT_STEPS.
- Regras de negócio devem permanecer testáveis sem depender da cena Three.js.
- Economia e autonomia validam saldo, estoque, água, inventário e pré-condições antes de aplicar efeitos.
- Diálogo/LLM não controla diretamente o corpo. O planejador autônomo local controla movimento e execução.
- O mundo inicia sem casa e sem plantação; personagem, loja e poço devem estar presentes.
- Nunca ocultar o personagem no primeiro carregamento. A câmera inicial deve enquadrá-lo.
- O diálogo começa recolhido. Manter o mundo visível e evitar painéis permanentes.
- Preservar chaves de persistência e validar migrações/backups.
- Nunca versionar chaves de API ou executar código arbitrário retornado por IA.
- Three.js deve permanecer vendorizado em `vendor/three/` com a licença correspondente; não trocar o import map por CDN sem justificativa e validação.
- Executar `node tests/run-tests.mjs` antes de entregar. Não alegar validação iPhone/WebGL sem evidência real.
