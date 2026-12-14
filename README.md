# Rancho 3D — Simulação de Vida Autônoma

Aplicação web 3D mobile-first, baseada em Three.js/WebGL2, na qual um habitante inicia em um terreno rural vazio e precisa desenvolver a própria vida. O projeto mantém uma única base modular: interface, mundo, economia, autonomia, testes e documentação são versionados juntos neste repositório.

## Estado inicial do mundo

- Terreno aberto, sem casa e sem plantação pronta.
- Um personagem anatômico 3D.
- Um armazém físico para comprar suprimentos.
- Um poço com balde e máquina de estados para retirar água.
- Saldo inicial de **R$ 120**.
- Inventário inicial vazio.

## Sistemas ativos

- **Economia** — saldo, inventário, compras, vendas, ganhos e histórico limitado de transações (src/world/economy.js).
- **Autonomia** — decisões por necessidades, deslocamento, trabalho, alimentação, água, plantio, colheita e construção progressiva de abrigo (src/world/autonomy.js).
- **Sobrevivência** — fome, sede e energia evoluem com o tempo; os valores só são recuperados por ações validadas.
- **Agricultura** — a grade começa vazia. Os primeiros lotes são criados quando o habitante adquire sementes e decide plantar (src/world/gridLogic.js).
- **Construção** — materiais são comprados e consumidos antes de colocar blocos; o primeiro abrigo é montado progressivamente.
- **Poço** — retirada de água por máquina de estados (src/world/wellLogic.js).
- **Percepção** — o cérebro recebe posição do armazém, poço, dinheiro, inventário, cultivo e objetivo atual (src/world/sensorySystem.js).
- **Diálogo e aprendizagem** — o cérebro local/híbrido conversa e registra conhecimento. O diálogo não comanda diretamente o corpo; a execução física pertence ao planejador autônomo.
- **Cena 3D** — Three.js, WebGL2, texturas PBR procedurais e shaders GLSL.

O planejador atual é determinístico e baseado em regras explícitas. A IA externa não é necessária para o ciclo normal de sobrevivência e economia. O simulador valida dinheiro, estoque, água, materiais e ações antes de aplicar consequências. O estado v2 persiste posição e necessidades do personagem, economia, autonomia, grade e água; há autosave periódico, ao ocultar a página e após ações. O backup JSON v2 transporta o estado completo e aceita migração explícita de backups antigos.

## Executar localmente

O projeto usa ES Modules e importa Three.js pelo importmap/CDN. Execute por HTTP, não por file://:

```bash
python3 -m http.server 8080
```

Abra http://localhost:8080 no navegador.

## Testes

```bash
node tests/run-tests.mjs
```

A suíte é executada também pelo GitHub Actions em cada push e pull request para main.

## Estrutura principal

- index.html e styles/main.css — interface mobile.
- src/main.js — composição da aplicação e ciclo de atualização.
- src/world/ — terreno, poço, armazém, economia, autonomia, cultivo e construção.
- src/entities/ — personagem e controlador.
- src/brain/ — memória, prompt e cognição local/híbrida.
- src/graphics/ — texturas e shaders.
- src/ui/ — HUD, diálogo e controles.
- tests/run-tests.mjs — testes de lógica, economia, autonomia e integridade de IDs.
- README.md, AGENTS.md, PROJECT_STATUS.md, ARCHITECTURE.md, CHANGELOG.md, NEXT_STEPS.md — documentação operacional.

## Fonte única de verdade

O repositório público ediinst/Rancho-3d é a fonte canônica do projeto. Alterações devem manter módulos, interface, testes e documentação sincronizados no mesmo commit/branch. Não criar cópias paralelas da aplicação para publicação.
