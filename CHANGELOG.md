# CHANGELOG.md

## [1.1.0] — 2026-12-14
- Importação da estrutura modular original para o repositório canônico ediinst/Rancho-3d.
- Reformulação do estado inicial: terreno sem casa e sem plantação pronta, com personagem, armazém, poço e R$ 120.
- Adição do sistema econômico com saldo, inventário, compras, vendas, ganhos e consumo validados.
- Adição do armazém 3D.
- Adição do planejador autônomo local para necessidades, trabalho, alimentação, água, plantio, colheita e abrigo.
- Grade de cultivo passa a iniciar vazia e pode ser criada progressivamente.
- Adição de colheita e retorno de recursos ao inventário.
- Percepção do cérebro atualizada com dinheiro, estoque, armazém, poço e objetivo atual.
- Separação entre diálogo/LLM e controle físico.
- Estado de mundo e memória cerebral isolados em versões v2; posição e necessidades também são persistidas.
- Backup JSON v2 reúne mundo, economia, autonomia e personagem, com validação antes da importação e compatibilidade explícita com backups v1.
- HUD atualizado com saldo e estado autônomo.
- GitHub Actions passa a executar testes automatizados.

## [1.0.0] — 2026-12-14
- Criação inicial do mapa 3D mobile-first.
- Implementação original da casa mobiliada, plantio 5×10, poço, sistema de blocos e casca anatômica.
- Suíte inicial de testes em Node.
