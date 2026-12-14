# PROJECT_STATUS.md

## Estado atual

A aplicação foi migrada para o repositório público ediinst/Rancho-3d com a estrutura modular original e a primeira etapa da reformulação autônoma.

## Implementado no repositório

- Importação dos arquivos originais para a raiz do repositório, sem manter uma cópia de publicação separada.
- Mundo inicial sem casa e sem lotes de plantio.
- Armazém 3D e saldo inicial de R$ 120.
- Economia com compras, vendas, ganhos, consumo, inventário e validação de saldo.
- Planejador autônomo determinístico para água, alimentação, descanso, trabalho, compra de sementes, plantio, colheita, venda e construção inicial de abrigo.
- Poço continua usando máquina de estados; o personagem não recebe água gratuitamente por proximidade.
- Cultivo começa vazio e cria lotes somente após aquisição de sementes.
- Percepção atualizada com armazém, poço, dinheiro, inventário e atividade autônoma.
- Diálogo desacoplado do controle físico do personagem.
- Persistência em chave de estado v2; memória cerebral também isolada em chave v2 para não reutilizar conhecimentos incorretos do mundo antigo. Posição e necessidades do personagem são salvas periodicamente, ao ocultar a página e após ações; backup v2 inclui mundo, economia, autonomia e personagem.
- HUD com saldo e estado da autonomia; atalhos antigos de cômodos removidos.
- GitHub Actions executa a suíte automatizada em pushes e pull requests.

## Validação com evidência

- A suíte node tests/run-tests.mjs passou no GitHub Actions, execução #45, commit 9ab684cb97ff97761958d9738a4dac9075744133.
- Foram cobertos: mundo vazio, criação progressiva da grade, crescimento/colheita, reservas do poço e armazém, transações econômicas, persistência e prioridade de sede no planejador.
- O teste anterior da base original também havia passado antes da reformulação.

## Pendente / bloqueios

- **Vercel:** o conector Vercel não tem acesso ao namespace GitHub ediinst; ele lista apenas estreino. A tentativa de criar o projeto retornou repo_no_access. A integração precisa ser autorizada para o proprietário correto antes de criar o vínculo/deploy.
- **Dispositivo real:** ainda não há evidência de validação visual WebGL2, desempenho, gestos, áudio ou PWA em iPhone físico.
- **Simulação prolongada:** ainda precisa de teste contínuo para medir repetição de tarefas, economia, ritmo de necessidades e progressão de construção.
- **Segurança:** chaves de IA ainda são configuradas no cliente na implementação original; não publicar chaves reais nem considerar isso seguro para uso público.
