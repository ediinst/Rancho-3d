# AGENTS.md — Regras Permanentes do Projeto

- **Idioma:** Interface, textos visíveis, documentação e mensagens do projeto em Português do Brasil (pt-BR).
- **Mobile-first:** preservar 100dvh, env(safe-area-inset-*), alvos de toque de pelo menos 44×44px e formulários com fonte mínima de 16px.
- **Fonte única:** ediinst/Rancho-3d, branch main, é a fonte canônica. Não criar cópias paralelas de index.html, projetos alternativos ou deploys desconectados.
- **Arquivos em conjunto:** alterações que mudem comportamento devem atualizar código, testes e documentação no mesmo fluxo de trabalho. Manter README.md, AGENTS.md, PROJECT_STATUS.md, ARCHITECTURE.md, CHANGELOG.md e NEXT_STEPS.md coerentes.
- **Separação de lógica:** regras puras de negócio (economy.js, wellLogic.js, gridLogic.js) não devem depender do Three.js; devem permanecer testáveis em Node.
- **Autonomia:** o planejador decide ações de alto nível, mas os sistemas determinísticos validam saldo, inventário, água, materiais, posição e pré-condições. Nunca conceder recursos ou resultados sem transação válida.
- **Necessidades:** fome, sede e energia só podem ser recuperadas por ações explícitas e validadas. Não criar recuperação gratuita por proximidade de objetos.
- **Cérebro e corpo:** diálogo/LLM não deve sobrescrever diretamente o controlador físico. O planejador autônomo controla deslocamento e execução; o cérebro mantém diálogo, memória e aprendizagem.
- **Mundo inicial:** iniciar sem casa e sem plantação. O habitante deve adquirir recursos, criar lotes e construir o próprio abrigo.
- **Persistência:** mudanças de formato devem incrementar a versão do estado e preservar dados antigos sem carregá-los silenciosamente em um mundo incompatível. Validar dados importados antes de aplicá-los.
- **Segredos:** nunca armazenar chaves de API no repositório. Não expor credenciais em localStorage em implantação pública; qualquer integração futura deve passar por backend seguro.
- **Testes:** executar node tests/run-tests.mjs e manter GitHub Actions verde. Não declarar validação visual ou em iPhone sem teste real no dispositivo.
- **Three.js/WebGL:** preservar o carregamento por ES Modules, o importmap e a compatibilidade com Safari/WebKit. Não introduzir dependências sem justificar impacto de tamanho, desempenho e licença.
