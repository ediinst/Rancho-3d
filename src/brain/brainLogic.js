import { MASTER_BRAIN_PROMPT, parseStrictBrainResponse } from './brainPrompt.js';

export const BRAIN_SECTIONS = [
  'identidade',
  'memorias',
  'conhecimentos_mundo',
  'habilidades',
  'relacoes',
  'crencas_e_regras',
];

export class BrainMemoryStore {
  constructor() {
    this.schemaVersion = 1;
    this.sections = {
      identidade: {},
      memorias: {},
      conhecimentos_mundo: {},
      habilidades: {},
      relacoes: {},
      crencas_e_regras: {},
    };
    this.learningHistory = [];
  }

  applyOperations(operacoes = []) {
    const applied = [];
    for (const op of operacoes) {
      if (!op || !BRAIN_SECTIONS.includes(op.secao) || !op.chave) continue;
      const sec = this.sections[op.secao];
      const key = String(op.chave).trim();
      const action = String(op.acao || 'ADD').toUpperCase();

      if (action === 'DELETE') {
        if (key in sec) {
          delete sec[key];
          applied.push({ ...op, acao: 'DELETE', chave: key });
        }
      } else if (action === 'ADD' || action === 'UPDATE') {
        sec[key] = String(op.novo_valor ?? '');
        applied.push({ ...op, acao: action, chave: key });
      }
    }
    return applied;
  }

  recordLearning(menuAprendizado) {
    if (!menuAprendizado || !menuAprendizado.houve_novo_aprendizado) return;
    this.learningHistory.unshift({
      timestamp: new Date().toISOString(),
      ...menuAprendizado,
    });
    if (this.learningHistory.length > 30) {
      this.learningHistory.length = 30;
    }
  }

  hasKnowledge(secao, chave) {
    return Boolean(this.sections[secao] && this.sections[secao][chave]);
  }

  findRelevantKnowledge(queryText = '') {
    const tokens = String(queryText)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\W+/)
      .filter((t) => t.length >= 3);

    if (tokens.length === 0) return [];
    const matches = [];
    for (const secao of BRAIN_SECTIONS) {
      for (const [chave, valor] of Object.entries(this.sections[secao])) {
        const hay = `${chave} ${valor}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
        if (score > 0) {
          matches.push({ secao, chave, valor, score });
        }
      }
    }
    matches.sort((a, b) => b.score - a.score);
    return matches.slice(0, 5);
  }

  toPromptSummary() {
    return JSON.stringify(this.sections, null, 2);
  }

  exportState() {
    return {
      schemaVersion: this.schemaVersion,
      sections: JSON.parse(JSON.stringify(this.sections)),
      learningHistory: this.learningHistory.slice(0, 30),
    };
  }

  importState(data) {
    if (!data || typeof data !== 'object' || data.schemaVersion !== 1 || !data.sections) {
      throw new Error('Arquivo de cérebro inválido ou incompatível.');
    }
    for (const sec of BRAIN_SECTIONS) {
      const incoming = data.sections[sec];
      this.sections[sec] = incoming && typeof incoming === 'object' ? { ...incoming } : {};
    }
    this.learningHistory = Array.isArray(data.learningHistory) ? data.learningHistory.slice(0, 30) : [];
  }

  reset() {
    for (const sec of BRAIN_SECTIONS) {
      this.sections[sec] = {};
    }
    this.learningHistory = [];
  }
}

export class LocalCognitiveEngine {
  constructor(brainStore) {
    this.brain = brainStore;
  }

  needsApiLearning(sensory, userMessage = '') {
    const msg = String(userMessage || '').trim();
    if (!msg) {
      // Sem fala do usuário: só precisa aprender via API se ainda não conhece o básico do ambiente
      const knownCount =
        Object.keys(this.brain.sections.conhecimentos_mundo).length +
        Object.keys(this.brain.sections.identidade).length;
      return knownCount === 0;
    }
    // Se já tem conhecimento aprendido relevante na memória, NÃO precisa da API!
    const matches = this.brain.findRelevantKnowledge(msg);
    if (matches.length > 0 && matches[0].score >= 1) {
      return false;
    }
    // Pergunta ou ensinamento inédito
    return true;
  }

  thinkLocally(sensory, physicalState, userMessage = '') {
    const msg = String(userMessage || '').trim();
    const msgNorm = msg.toLowerCase();
    const myName = this.brain.sections.identidade?.nome_proprio || null;

    // 1. Se o usuário deu um nome ao personagem
    const nameMatch = msg.match(/(?:seu nome [eé]|te chamar de|chamo você de|você se chama)\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]+)/i);
    if (nameMatch) {
      const chosenName = nameMatch[1];
      return {
        aba_dialogo: {
          fala: `${chosenName}... Esse som me parece certo. Vou guardar isso comigo.`,
          tom_de_voz: 'reflexivo e receptivo',
          expressao_facial: 'olhar atento com leve sorriso',
          acao_fisica_3d: {
            intencao: 'aproximar-se',
            alvo: 'observador',
            descricao_movimento: 'Dá um passo calmo na direção de quem falou.',
          },
        },
        menu_oculto_aprendizado: {
          houve_novo_aprendizado: true,
          resumo_do_que_aprendeu: `Identidade própria: ${chosenName}`,
          categoria: 'identidade',
          por_que_aprendeu: 'Ter um nome ajuda a me situar e responder quando me chamam.',
          como_chegou_nesse_aprendizado: [
            `Passo 1 (Observação): A pessoa próxima se referiu a mim como "${chosenName}".`,
            'Passo 2 (Relação): Eu ainda não tinha nenhum nome registrado na minha mente.',
            `Passo 3 (Conclusão): Aceitei "${chosenName}" como meu nome para usar daqui em diante.`,
          ],
          nivel_de_certeza: '95%',
        },
        edicao_cerebro: {
          alterou_cerebro: true,
          operacoes: [
            {
              acao: myName ? 'UPDATE' : 'ADD',
              secao: 'identidade',
              chave: 'nome_proprio',
              valor_anterior: myName,
              novo_valor: chosenName,
              motivo_da_edicao: 'Passei a me reconhecer por esse nome após ser chamado assim.',
            },
          ],
        },
      };
    }

    // 2. Se já aprendeu algo relevante sobre o assunto falado, responde usando a memória local (sem API!)
    if (msg) {
      const learned = this.brain.findRelevantKnowledge(msg);
      if (learned.length > 0) {
        const top = learned[0];
        return {
          aba_dialogo: {
            fala: `Eu já me lembro disso: ${top.valor}`,
            tom_de_voz: 'confiante e natural',
            expressao_facial: 'olhar firme de reconhecimento',
            acao_fisica_3d: {
              intencao: 'olhar_ao_redor',
              alvo: top.chave,
              descricao_movimento: 'Vira o rosto com naturalidade lembrando do que já vivenciou.',
            },
          },
          menu_oculto_aprendizado: {
            houve_novo_aprendizado: false,
            resumo_do_que_aprendeu: 'Nenhum aprendizado novo — conhecimento recuperado da memória.',
            categoria: 'habilidade',
            por_que_aprendeu: 'Apenas apliquei o que já havia aprendido antes.',
            como_chegou_nesse_aprendizado: [
              `Passo 1 (Observação): Ouvi "${msg}" e busquei na minha memória.`,
              `Passo 2 (Relação): Encontrei o registro "${top.chave}" em ${top.secao}.`,
              'Passo 3 (Conclusão): Respondi com base na experiência já adquirida.',
            ],
            nivel_de_certeza: '92%',
          },
          edicao_cerebro: { alterou_cerebro: false, operacoes: [] },
        };
      }
    }

    // 3. Despertar inicial (primeira observação do mundo 3D)
    if (!this.brain.hasKnowledge('conhecimentos_mundo', 'ambiente_inicial')) {
      return {
        aba_dialogo: {
          fala: 'Onde estou...? Vejo um terreno aberto, um armazém e um poço de pedra. Ainda preciso construir meu próprio abrigo.',
          tom_de_voz: 'cauteloso e curioso',
          expressao_facial: 'sobrancelhas levemente franzidas, olhando ao redor',
          acao_fisica_3d: {
            intencao: 'olhar_ao_redor',
            alvo: 'armazem',
            descricao_movimento: 'Gira o corpo devagar observando o terreno, o armazém e o poço.',
          },
        },
        menu_oculto_aprendizado: {
          houve_novo_aprendizado: true,
          resumo_do_que_aprendeu: 'Reconhecimento do ambiente físico ao redor',
          categoria: 'mundo_fisico',
          por_que_aprendeu: 'Preciso mapear os recursos disponíveis para conseguir água, alimento, renda e construir um abrigo.',
          como_chegou_nesse_aprendizado: [
            'Passo 1 (Observação): Vi um terreno aberto, um armazém e um poço de pedra.',
            'Passo 2 (Relação): O armazém pode fornecer recursos e o poço pode fornecer água.',
            'Passo 3 (Conclusão): Ainda preciso obter alimento, cultivar a terra e construir meu próprio abrigo.',
          ],
          nivel_de_certeza: '88%',
        },
        edicao_cerebro: {
          alterou_cerebro: true,
          operacoes: [
            {
              acao: 'ADD',
              secao: 'conhecimentos_mundo',
              chave: 'ambiente_inicial',
              valor_anterior: null,
              novo_valor: 'Estou em um terreno aberto com um armazém e um poço; ainda não construí casa nem iniciei uma plantação.',
              motivo_da_edicao: 'Primeiro mapeamento mental do lugar onde acordei.',
            },
          ],
        },
      };
    }

    // 4. Instinto de sede -> vai até o poço e aprende/usa o poço
    if (physicalState.sede >= 60) {
      const knowsWell = this.brain.hasKnowledge('conhecimentos_mundo', 'poco_de_agua');
      return {
        aba_dialogo: {
          fala: knowsWell
            ? 'Minha garganta está seca. Sei que aquele poço de pedra tem água fresca, vou até lá.'
            : 'Estou com muita sede... Aquela estrutura de pedra com balde parece um poço. Vou verificar se há água.',
          tom_de_voz: knowsWell ? 'decidido' : 'esperançoso',
          expressao_facial: 'olhar focado no poço',
          acao_fisica_3d: {
            intencao: 'caminhar_para',
            alvo: 'poco',
            descricao_movimento: 'Caminha em direção ao poço de pedra para buscar água.',
          },
        },
        menu_oculto_aprendizado: {
          houve_novo_aprendizado: !knowsWell,
          resumo_do_que_aprendeu: knowsWell
            ? 'Nenhum aprendizado novo — usando conhecimento prévio do poço.'
            : 'O poço de pedra fornece água para matar a sede',
          categoria: 'sobrevivencia',
          por_que_aprendeu: 'A sede intensa exigiu localizar uma fonte de água potável.',
          como_chegou_nesse_aprendizado: [
            'Passo 1 (Observação): Senti a boca seca e notei o poço com sarilho e balde.',
            'Passo 2 (Relação): Ao olhar dentro, há água no fundo acessível pelo balde.',
            'Passo 3 (Conclusão): Sempre que tiver sede, posso ir ao poço puxar água.',
          ],
          nivel_de_certeza: knowsWell ? '98%' : '85%',
        },
        edicao_cerebro: knowsWell
          ? { alterou_cerebro: false, operacoes: [] }
          : {
              alterou_cerebro: true,
              operacoes: [
                {
                  acao: 'ADD',
                  secao: 'conhecimentos_mundo',
                  chave: 'poco_de_agua',
                  valor_anterior: null,
                  novo_valor: 'O poço de pedra no terreno possui um balde e um mecanismo para retirar água.',
                  motivo_da_edicao: 'Descobri uma fonte confiável de água para sobreviver.',
                },
              ],
            },
      };
    }

    // 5. Instinto de cansaço -> vai para a casa / sala
    if (physicalState.energia <= 35) {
      return {
        aba_dialogo: {
          fala: 'Minhas pernas estão pesadas. Ainda não construí um abrigo; preciso recuperar energia antes de continuar.',
          tom_de_voz: 'cansado',
          expressao_facial: 'olhos semicerrados, respiração profunda',
          acao_fisica_3d: {
            intencao: 'caminhar_para',
            alvo: 'terreno',
            descricao_movimento: 'Reduz o ritmo e procura um local seguro para descansar.',
          },
        },
        menu_oculto_aprendizado: {
          houve_novo_aprendizado: !this.brain.hasKnowledge('conhecimentos_mundo', 'abrigo_casa'),
          resumo_do_que_aprendeu: 'Ainda preciso construir um abrigo para descansar protegido',
          categoria: 'sobrevivencia',
          por_que_aprendeu: 'O cansaço físico pediu um local protegido para recuperar energia.',
          como_chegou_nesse_aprendizado: [
            'Passo 1 (Observação): Minha energia caiu e ainda não existe abrigo construído.',
            'Passo 2 (Relação): Um abrigo próprio poderá proteger do clima e permitir descanso.',
            'Passo 3 (Conclusão): Preciso juntar recursos e construir um local seguro.',
          ],
          nivel_de_certeza: '90%',
        },
        edicao_cerebro: this.brain.hasKnowledge('conhecimentos_mundo', 'abrigo_casa')
          ? { alterou_cerebro: false, operacoes: [] }
          : {
              alterou_cerebro: true,
              operacoes: [
                {
                  acao: 'ADD',
                  secao: 'conhecimentos_mundo',
                  chave: 'abrigo_casa',
                  valor_anterior: null,
                  novo_valor: 'Ainda não construí uma casa; preciso reunir materiais e planejar um abrigo.',
                  motivo_da_edicao: 'Identifiquei a casa como lugar seguro para repousar.',
                },
              ],
            },
      };
    }

    // 6. Resposta a fala desconhecida (modo local sem API) ou exploração espontânea do plantio
    if (msg) {
      const key = `fala_${msgNorm.replace(/[^a-z0-9]+/g, '_').slice(0, 24) || 'observacao'}`;
      return {
        aba_dialogo: {
          fala: `Entendi o que você disse sobre "${msg}". Vou prestar atenção nisso aqui por perto.`,
          tom_de_voz: 'atento e pensativo',
          expressao_facial: 'olhar curioso inclinando levemente a cabeça',
          acao_fisica_3d: {
            intencao: 'aproximar-se',
            alvo: 'observador',
            descricao_movimento: 'Gira o tronco para ouvir melhor quem está falando.',
          },
        },
        menu_oculto_aprendizado: {
          houve_novo_aprendizado: true,
          resumo_do_que_aprendeu: `Registro de conversa: ${msg.slice(0, 48)}`,
          categoria: 'social',
          por_que_aprendeu: 'Entender o que a outra pessoa diz me ajuda a conviver e aprender sobre este lugar.',
          como_chegou_nesse_aprendizado: [
            `Passo 1 (Observação): Ouvi a frase "${msg}".`,
            'Passo 2 (Relação): Ainda não tinha essa referência na minha memória.',
            'Passo 3 (Conclusão): Guardei a informação para lembrar na próxima vez.',
          ],
          nivel_de_certeza: '75%',
        },
        edicao_cerebro: {
          alterou_cerebro: true,
          operacoes: [
            {
              acao: 'ADD',
              secao: 'memorias',
              chave: key,
              valor_anterior: null,
              novo_valor: `Alguém próximo mencionou: "${msg}".`,
              motivo_da_edicao: 'Guardar informação nova vinda da conversa para não esquecer.',
            },
          ],
        },
      };
    }

    // Exploração autônoma do plantio
    const knowsFarm = this.brain.hasKnowledge('conhecimentos_mundo', 'area_plantio');
    return {
      aba_dialogo: {
        fala: knowsFarm
          ? `A terra ao lado tem ${sensory.farmPlotsCount} canteiros; ${sensory.plantedCount > 0 ? 'já há vida brotando ali.' : 'está esperando água e sementes.'}`
          : 'Aquela terra escura dividida em fileiras parece preparada para plantar alguma coisa.',
        tom_de_voz: 'observador',
        expressao_facial: 'olhar atento voltado para os canteiros',
        acao_fisica_3d: {
          intencao: 'caminhar_para',
          alvo: 'plantio',
          descricao_movimento: 'Caminha até a borda da área de plantio para observar o solo.',
        },
      },
      menu_oculto_aprendizado: {
        houve_novo_aprendizado: !knowsFarm,
        resumo_do_que_aprendeu: knowsFarm
          ? 'Nenhum aprendizado novo — observando o plantio conhecido.'
          : 'Quando eu preparar o terreno, poderei cultivar alimentos',
        categoria: 'mundo_fisico',
        por_que_aprendeu: 'Saber onde cultivar garante alimento no futuro.',
        como_chegou_nesse_aprendizado: [
          'Passo 1 (Observação): Notei a terra escura e sulcada organizada em fileiras.',
          'Passo 2 (Relação): Terra fofa e delimitada facilita regar e plantar.',
          'Passo 3 (Conclusão): Posso acompanhar e cuidar desse espaço de cultivo.',
        ],
        nivel_de_certeza: '88%',
      },
      edicao_cerebro: knowsFarm
        ? { alterou_cerebro: false, operacoes: [] }
        : {
            alterou_cerebro: true,
            operacoes: [
              {
                acao: 'ADD',
                secao: 'conhecimentos_mundo',
                chave: 'area_plantio',
                valor_anterior: null,
                novo_valor: 'O terreno ainda está vazio; posso preparar lotes e plantar quando conseguir sementes.',
                motivo_da_edicao: 'Mapear onde é possível produzir alimento.',
              },
            ],
          },
    };
  }
}

export async function callLearningApi({
  provider = 'gemini',
  apiKey,
  sensoryText,
  physicalText,
  brainSummary,
  userMessage = '',
  timeoutMs = 20000,
}) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Nenhuma chave de API configurada.');
  }

  const userPayload = [
    `[PERCEPÇÃO SENSORIAL]\n${sensoryText}`,
    `[ESTADO FÍSICO E EMOCIONAL]\n${physicalText}`,
    `[SUA MENTE / CÉREBRO ATUAL]\n${brainSummary}`,
    userMessage ? `[FALA/AÇÃO DA PESSOA PRÓXIMA]\n"${userMessage}"` : '[MOMENTO]\nVocê está observando o ambiente por conta própria.',
  ].join('\n\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: MASTER_BRAIN_PROMPT },
            { role: 'user', content: userPayload },
          ],
        }),
      });
      if (!res.ok) {
        throw new Error(`Erro HTTP ${res.status} na API OpenAI.`);
      }
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      return parseStrictBrainResponse(raw);
    }

    // Padrão: Gemini API
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: MASTER_BRAIN_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPayload }] }],
        generationConfig: {
          temperature: 0.75,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Erro HTTP ${res.status} na API Gemini.`);
    }
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return parseStrictBrainResponse(raw);
  } finally {
    clearTimeout(timer);
  }
}

export class HybridBrainOrchestrator {
  constructor(brainStore) {
    this.brain = brainStore;
    this.localEngine = new LocalCognitiveEngine(brainStore);
    this.config = {
      provider: 'gemini',
      apiKey: '',
      apiOnlyForLearning: true,
    };
    this.lastTurn = null;
    this.lastSource = 'local'; // 'local' | 'api'
    this.isThinking = false;
  }

  setConfig(next) {
    this.config = { ...this.config, ...next };
  }

  async processTurn({ sensory, sensoryText, physicalState, physicalText, userMessage = '', forceApi = false }) {
    if (this.isThinking) return null;
    this.isThinking = true;

    try {
      const hasKey = Boolean(this.config.apiKey && this.config.apiKey.trim());
      const shouldUseApi =
        hasKey &&
        (forceApi || !this.config.apiOnlyForLearning || this.localEngine.needsApiLearning(sensory, userMessage));

      let result = null;
      let usedApi = false;
      let apiError = null;

      if (shouldUseApi) {
        try {
          result = await callLearningApi({
            provider: this.config.provider,
            apiKey: this.config.apiKey,
            sensoryText,
            physicalText,
            brainSummary: this.brain.toPromptSummary(),
            userMessage,
          });
          usedApi = true;
        } catch (err) {
          apiError = err.message;
          result = this.localEngine.thinkLocally(sensory, physicalState, userMessage);
        }
      } else {
        result = this.localEngine.thinkLocally(sensory, physicalState, userMessage);
      }

      if (result.edicao_cerebro?.alterou_cerebro) {
        this.brain.applyOperations(result.edicao_cerebro.operacoes);
      }
      if (result.menu_oculto_aprendizado) {
        this.brain.recordLearning(result.menu_oculto_aprendizado);
      }

      this.lastTurn = result;
      this.lastSource = usedApi ? 'api' : 'local';

      return { result, usedApi, apiError };
    } finally {
      this.isThinking = false;
    }
  }
}
