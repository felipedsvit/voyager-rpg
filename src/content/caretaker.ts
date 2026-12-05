import type { Position } from '../application/state'
import { gameStateSchema } from '../application/state'
import { fighterAtLevel, MEDICAL_KIT } from '../application/session'
import type { Combo, Encounter, Fighter } from '../domain/battle'
import type { Line, MapDefinition } from './world'
import { missionSchema } from '../domain/quest'
import rawMission from './m01-caretaker.json' with { type: 'json' }
import bridge from './maps/voyager-bridge.json' with { type: 'json' }
import array from './maps/caretaker-array.json' with { type: 'json' }
import surface from './maps/ocampa-surface.json' with { type: 'json' }
import city from './maps/ocampa-city.json' with { type: 'json' }

export const mission = missionSchema.parse(rawMission)

export const crew: Fighter[] = [
  {
    id: 'janeway', name: 'Janeway', stats: { hp: 62, sp: 10, attack: 14, defense: 8, speed: 16 },
    skill: {
      name: 'Comando Tático', description: 'Fortalece o próximo ataque de Tuvok.', cost: 2,
      effect: { type: 'boost', allyId: 'tuvok', power: 1.65 },
    },
  },
  {
    id: 'tuvok', name: 'Tuvok', stats: { hp: 68, sp: 9, attack: 16, defense: 10, speed: 13 },
    skill: {
      name: 'Golpe Tático', description: 'Causa dano aumentado a um inimigo.', cost: 3,
      effect: { type: 'strike', power: 1.65 },
    },
  },
]

export const kazonEncounter: Encounter = {
  id: 'kazon-commander',
  enemies: [
    { id: 'kazon', name: 'Comandante Kazon', stats: { hp: 58, sp: 0, attack: 15, defense: 8, speed: 11 } },
    { id: 'guard', name: 'Guarda Kazon', stats: { hp: 30, sp: 0, attack: 12, defense: 5, speed: 8 } },
  ],
  xp: 120,
}

export const combo: Combo = { name: 'Tactical Sweep', members: ['janeway', 'tuvok'], cost: 3, power: 1.4 }

const rescuedCrew: Line[] = [
  ['Harry Kim', 'Capitã! Meu comunicador parou de responder assim que a enfermaria fechou.'],
  ['B’Elanna', 'Eu ouvi os Kazon no corredor leste. Estavam esperando que alguém abrisse a porta para eles.'],
  ['Janeway', 'A médica vai escoltar vocês até a baliza ao sul. Tuvok e eu cuidamos do corredor. Depois voltamos juntos.'],
]

export const maps: Record<string, MapDefinition> = {
  'voyager-bridge': {
    name: 'Ponte da Voyager', area: 'USS VOYAGER',
    data: bridge,
    leavesOn: 'investigate-array',
    sites: {
      tuvok: {
        name: 'Tuvok', art: 'tuvok',
        actions: [
          { type: 'dialogue', objective: 'briefing', lines: [
            ['Tuvok', 'Capitã, as leituras estelares nos colocam no Quadrante Delta. A nave Maquis foi puxada para cá conosco.'],
            ['Janeway', 'Setenta mil anos-luz. Onde estão Kim e Torres?'],
            ['Tuvok', 'O sinal dos comunicadores sumiu quando a estação disparou um segundo pulso. Posso rastreá-lo de lá, assim que o transporte voltar.'],
            ['Janeway', 'Venha comigo quando restaurarmos a energia. Antes de traçar um curso para casa, vamos trazer todos a bordo.'],
          ] },
          { type: 'dialogue', lines: [['Tuvok', 'O diagnóstico do transporte está no terminal no centro da ponte.']] },
        ],
      },
      'engineering-terminal': {
        name: 'Terminal de engenharia', art: 0,
        actions: [
          { type: 'interact', objective: 'diagnostics', lines: [
            ['Diagnóstico', 'Rede primária isolada. O transporte pode funcionar na alimentação auxiliar.'],
            ['Janeway', 'Primeiro, o relé no compartimento oeste. Depois, sincronizo o defletor no leste para filtrar a interferência.'],
          ] },
          { type: 'interact', objective: 'repair-voyager', checkpoint: true, lines: [
            ['Diagnóstico', 'Alimentação auxiliar estável. Defletor sincronizado. Plataforma sul novamente operacional.'],
            ['Janeway', 'Prenda a assinatura dos comunicadores ao feixe. Mesmo que a estação nos disperse, teremos como seguir os dois.'],
          ] },
        ],
        locked: 'O terminal aguarda o próximo passo do diagnóstico.',
      },
      'eps-relay': {
        name: 'Relé auxiliar', art: 1,
        actions: [{ type: 'interact', objective: 'auxiliary', lines: [
          ['Janeway', 'A linha de emergência está intacta. Vou isolar os condutos danificados e alimentar o transporte por aqui.'],
          ['Computador', 'Rede auxiliar conectada. Sincronização do defletor pendente.'],
        ] }],
      },
      deflector: {
        name: 'Controles do defletor', art: 1,
        actions: [{ type: 'interact', objective: 'deflector', lines: [
          ['Janeway', 'O pulso da estação deixou um harmônico no defletor. Se eu inverter a fase, ele próprio cancela a interferência.'],
          ['Computador', 'Interferência abaixo do limite. Confirme a operação no terminal de engenharia.'],
        ] }],
      },
      'bridge-transporter': {
        name: 'Plataforma de transporte', art: 2,
        actions: [{ type: 'travel', objective: 'investigate-array', mapId: 'caretaker-array' }],
        locked: 'A plataforma só opera com a rede auxiliar estabilizada.',
      },
      'voyager-viewport': {
        name: 'Visor estelar', art: 5,
        actions: [{ type: 'interact', lines: [
          ['Visor estelar', 'Catálogo local sem correspondências. A única fonte de energia no alcance dos sensores é uma estação que envia pulsos ao planeta mais próximo.'],
          ['Janeway', 'O céu mudou. A tripulação continua contando comigo do mesmo jeito.'],
        ] }],
      },
      'damage-report': {
        name: 'Registro de avarias', art: 5,
        actions: [{ type: 'interact', lines: [
          ['Registro de avarias', 'Seções evacuadas. Enfermaria em operação de emergência. Nenhum ponto de referência da Federação no alcance.'],
          ['Janeway', 'Registre cada reparo. Quero saber o que a nave ainda pode fazer antes de decidir o próximo passo.'],
        ] }],
      },
      'captains-chair': {
        name: 'Cadeira de comando', art: 5,
        actions: [{ type: 'interact', objective: 'debrief', lines: [
          ['Tuvok', 'Equipe avançada a bordo. Detecto naves Kazon convergindo para a estação. Ainda podemos tentar usar o mecanismo para voltar.'],
          ['Janeway', 'E deixar a estação para eles? Vimos quanto tempo resta aos Ocampa. Com aquela fonte de energia, os Kazon controlariam o planeta.'],
          ['B’Elanna', 'Os condutos que escanearam bastam. Posso desligar o mecanismo e enviar o último pulso de energia para a cidade.'],
          ['Janeway', 'Faça isso. Depois, reúna as duas tripulações. Vamos precisar de todos para a viagem de volta.'],
          ['Diário da capitã', 'A estação foi destruída. A cidade mantém sua reserva de energia. A Voyager parte com uma única tripulação e um curso para casa.'],
        ] }],
        locked: 'O relatório fica disponível após o retorno da equipe avançada.',
      },
    },
  },
  'caretaker-array': {
    name: 'Estação do Caretaker', area: 'ESTAÇÃO',
    data: array, enteredOn: 'investigate-array', leavesOn: 'visit-ocampa',
    sites: {
      'array-conduit': {
        name: 'Conduto de transferência', art: 3,
        actions: [{ type: 'scan', objective: 'array-power', lines: [
          ['Tricorder', 'Energia fluindo da estação para uma cidade subterrânea. Portadora de 31 kHz.'],
          ['Tuvok', 'A estação reduz a potência após cada transmissão. A regularidade sugere um desligamento programado.'],
          ['Janeway', 'Memorize 31 kHz como sinal de energia. Procure algo menor no transponder leste.'],
        ] }],
      },
      'array-transponder': {
        name: 'Transponder da estação', art: 3,
        actions: [{ type: 'scan', objective: 'array-signal', lines: [
          ['Tricorder', 'Comunicadores da Federação e Maquis na mesma portadora. Frequência de rastreio: 47 kHz.'],
          ['Janeway', 'Kim e Torres juntos. O console de navegação deve conseguir separar o rastro deles da corrente de energia.'],
        ] }],
      },
      'array-console': {
        name: 'Console de navegação', art: 0,
        actions: [{ type: 'interact', objective: 'array-route', checkpoint: true, lines: [
          ['Console de navegação', 'Coordenadas da superfície disponíveis quando uma portadora de rastreio for selecionada.'],
          ['Tuvok', 'Os registros do tricorder distinguem os comunicadores do feixe de energia.'],
        ], challenge: {
          prompt: 'Qual frequência pertence aos comunicadores da tripulação?',
          options: ['31 kHz', '47 kHz', '88 kHz'], correct: 1,
          feedback: 'A assinatura não corresponde aos comunicadores. Consulte a leitura do transponder.',
        } }],
      },
      'ocampa-transit': {
        name: 'Transporte para Ocampa', art: 2,
        actions: [{ type: 'travel', objective: 'visit-ocampa', mapId: 'ocampa-surface' }],
        locked: 'As coordenadas da superfície ainda precisam ser calculadas.',
      },
      'array-archive': {
        name: 'Arquivo de abastecimento', art: 5,
        actions: [{ type: 'interact', lines: [
          ['Arquivo de abastecimento', 'A bateria da cidade recebe um último lote de energia. O mecanismo de transporte permanecerá ativo até o fim dessa transferência.'],
          ['Janeway', 'Alguém deixou tudo pronto para a própria ausência. Quero descobrir o que acontece com a cidade quando o envio acabar.'],
        ] }],
      },
      'array-quarantine': {
        name: 'Registro de transferência', art: 5,
        actions: [{ type: 'interact', lines: [
          ['Registro de transferência', 'Dois pacientes encaminhados ao setor médico subterrâneo. Campos de retenção configurados para organismos não Ocampa.'],
          ['Tuvok', 'Uma instalação médica mantém o campo ativo por precaução. Os comunicadores podem estar sendo filtrados.'],
        ] }],
      },
      'array-observation': {
        name: 'Receptor de superfície', art: 7,
        actions: [{ type: 'scan', lines: [
          ['Tricorder', 'Um sinal portátil de socorro se repete perto de uma formação rochosa. Há marcas de uma nave sobrevoando a área.'],
          ['Janeway', 'Se os Kazon já rondam a superfície, o resgate terá de ser rápido.'],
        ] }],
      },
    },
  },
  'ocampa-surface': {
    name: 'Superfície de Ocampa', area: 'OCAMPA',
    data: surface, enteredOn: 'visit-ocampa', leavesOn: 'visit-city',
    sites: {
      'distress-beacon': {
        name: 'Baliza de socorro', art: 3,
        actions: [{ type: 'scan', objective: 'distress', lines: [
          ['Tricorder', 'Emissor com pouca energia. A gravação mais recente indica um abrigo a noroeste.'],
          ['Voz na gravação', 'Meu nome é Kes. Vim da cidade. Os Kazon estão procurando a entrada. Se encontrarem este aparelho, procurem o tecido claro no abrigo.'],
        ] }],
      },
      kes: {
        name: 'Kes', art: 'kes',
        actions: [
          { type: 'dialogue', objective: 'rescue-kes', lines: [
            ['Kes', 'Você encontrou a baliza. Os Kazon vieram depois que o feixe da estação ficou mais forte. Tive de deixar a entrada.'],
            ['Janeway', 'Estamos procurando dois oficiais. Os sinais dos comunicadores vêm de baixo. Você consegue nos levar até eles?'],
            ['Kes', 'Há uma entrada de manutenção ao norte. A fechadura lê a vibração do escudo. Guardei a assinatura antes de sair.'],
            ['Janeway', 'Fique conosco. Tuvok, envie a assinatura ao meu tricorder e avise à Voyager que levaremos mais uma pessoa.'],
          ] },
          { type: 'dialogue', lines: [['Kes', 'A entrada fica ao norte, antes que o caminho termine nas pedras. A fechadura fica dois passos abaixo da escotilha.']] },
        ],
      },
      'shelter-kit': {
        name: 'Suprimentos do abrigo', art: 4, hideWhenCollected: true,
        actions: [{ type: 'collect', item: MEDICAL_KIT, quantity: 1, lines: [
          ['Janeway', 'Um kit médico intacto. Leve-o. Não sabemos em que condições vamos encontrar os dois.'],
        ] }],
      },
      'ocampa-lock': {
        name: 'Fechadura Ocampa', art: 6,
        actions: [{ type: 'scan', objective: 'ocampa-access', lines: [
          ['Tricorder', 'Assinatura aceita. Escotilha de manutenção liberada.'],
          ['Kes', 'A médica fica no lado oeste quando o elevador para. Diga que me encontrou. Ela saberá que vocês podem entrar.'],
        ] }],
        locked: 'A fechadura exige a assinatura que Kes carrega.',
      },
      'ocampa-hatch': {
        name: 'Entrada subterrânea', art: 2,
        actions: [{ type: 'travel', objective: 'visit-city', mapId: 'ocampa-city' }],
        locked: 'A fechadura Ocampa mantém a escotilha fechada.',
      },
      'ocampa-tracks': {
        name: 'Rastros no desfiladeiro', art: 7,
        actions: [{ type: 'scan', lines: [
          ['Tricorder', 'Duas trilhas sobrepostas. As mais profundas pertencem a botas Kazon. A menor muda de direção junto à parede do desfiladeiro.'],
          ['Tuvok', 'A pessoa que fez a trilha menor viu a patrulha e procurou abrigo.'],
        ] }],
      },
      'ocampa-scrap': {
        name: 'Equipamento abandonado', art: 1,
        actions: [{ type: 'scan', lines: [
          ['Tricorder', 'O metal contém a mesma liga dos condutos da estação. O fragmento é antigo.'],
          ['Janeway', 'A estação esteve enviando mais que energia para este povo.'],
        ] }],
      },
    },
  },
  'ocampa-city': {
    name: 'Cidade subterrânea', area: 'OCAMPA',
    data: city, enteredOn: 'visit-city', leavesOn: 'return-to-bridge',
    sites: {
      'ocampa-medic': {
        name: 'Médica Ocampa', art: 'medic',
        actions: [
          { type: 'dialogue', objective: 'medical-route', lines: [
            ['Médica Ocampa', 'Kes voltou? Passei a noite pedindo que abrissem a escotilha. Temos dois pacientes atrás de um campo que não controlo.'],
            ['Janeway', 'Eles são da nossa tripulação. Podemos levá-los à enfermaria da Voyager.'],
            ['Médica Ocampa', 'O circuito médico fica a leste, separado da distribuição de água. Meça a ressonância de lá antes de operar o terminal.'],
            ['Tuvok', 'Desativar o circuito errado pode cortar energia vital da cidade. Meça primeiro, capitã.'],
          ] },
          { type: 'dialogue', lines: [['Médica Ocampa', 'Procure o ressonador no extremo norte da ala leste. O terminal da enfermaria fica na sala norte central.']] },
        ],
      },
      'medical-resonator': {
        name: 'Ressonador médico', art: 3,
        actions: [{ type: 'scan', objective: 'resonance', lines: [
          ['Tricorder', 'Ala médica: circuito Gamma estável. Reservatório: circuito Beta. Escudos externos: circuito Alfa.'],
          ['Janeway', 'Gamma. Se isolarmos só esse circuito no terminal, a porta abre e o restante continua funcionando.'],
        ] }],
      },
      'ocampa-medical-terminal': {
        name: 'Terminal da enfermaria', art: 0,
        actions: [{ type: 'interact', objective: 'rescue-crew', checkpoint: true, success: rescuedCrew, lines: [
          ['Terminal da enfermaria', 'Controle compartilhado por três circuitos. Selecione o circuito a isolar.'],
        ], challenge: {
          prompt: 'Qual circuito abre o campo da enfermaria sem afetar a cidade?',
          options: ['Alfa', 'Beta', 'Gamma'], correct: 2,
          feedback: 'Este circuito atende outro serviço da cidade. O isolamento foi cancelado.',
        } }],
      },
      'kazon-commander': {
        name: 'Comandante Kazon', art: 'kazon', hideAfter: 'defeat-kazon',
        actions: [{ type: 'battle', objective: 'defeat-kazon', encounterId: kazonEncounter.id, lines: [
          ['Comandante Kazon', 'Deixem o terminal e entreguem as coordenadas da estação. Posso deixar sua nave partir.'],
          ['Janeway', 'Os pacientes vão conosco. O acesso à estação não está em negociação.'],
          ['Tuvok', 'O guarda cobre a retirada. Seus escudos são mais leves. Podemos concentrar fogo nele ou coordenar um ataque contra os dois.'],
        ] }],
      },
      'evac-beacon': {
        name: 'Baliza de extração', art: 2,
        actions: [{ type: 'travel', objective: 'return-to-bridge', mapId: 'voyager-bridge', entry: 'return-spawn' }],
        locked: 'A Voyager aguarda que o corredor seja seguro para extrair a equipe.',
      },
      'ocampa-records': {
        name: 'Reserva da cidade', art: 5,
        actions: [{ type: 'interact', lines: [
          ['Registro Ocampa', 'As reservas da cidade passam a operar sem a estação após a última transferência. Cada nível recebeu autorização para controlar seus próprios condutos.'],
          ['Janeway', 'Eles vão precisar de tudo o que o Caretaker reservou. Não vamos tirar isso deles.'],
        ] }],
      },
      'water-console': {
        name: 'Painel de distribuição de água', art: 7,
        actions: [{ type: 'scan', lines: [
          ['Tricorder', 'Circuito Beta. Água potável em circulação para as áreas residenciais.'],
          ['Tuvok', 'Qualquer intervenção aqui interromperia o abastecimento. O circuito médico é independente.'],
        ] }],
      },
    },
  },
}

export function pointPosition(mapId: string, pointId: string): Position {
  const point = maps[mapId].data.layers.find(layer => layer.name === 'Points')?.objects?.find(object => object.name === pointId)
  if (!point) throw new Error('Ponto ausente no mapa: ' + mapId + '/' + pointId)
  return { mapId, x: Math.floor(point.x / 16), y: Math.floor(point.y / 16) }
}

export function canWalk({ mapId, x, y }: Position) {
  const map = Object.hasOwn(maps, mapId) ? maps[mapId].data : undefined
  return Boolean(map && x >= 0 && y >= 0 && x < map.width && y < map.height
    && map.layers.find(layer => layer.name === 'Obstacles')?.data?.[y * map.width + x] === 0)
}

export const startPosition = pointPosition('voyager-bridge', 'spawn')

function objectiveIndex(id: string) {
  return mission.objectives.findIndex(objective => objective.id === id)
}

export const caretakerSaveSchema = gameStateSchema.superRefine((state, context) => {
  const issue = (message: string) => context.addIssue({ code: 'custom', message })
  const { campaign, party, location, inventory } = state
  const index = campaign.objectiveIndex
  const complete = index === mission.objectives.length
  if (campaign.missionId !== mission.id || index > mission.objectives.length
      || campaign.completedMissions.join() !== (complete ? mission.id : '')) {
    issue('A progressão da missão não é reconhecida.')
  }

  const map = Object.hasOwn(maps, location.mapId) ? maps[location.mapId] : undefined
  const aboard = location.mapId === startPosition.mapId
  const earliest = map?.enteredOn ? objectiveIndex(map.enteredOn) + 1 : 0
  const latest = map?.leavesOn ? objectiveIndex(map.leavesOn) : mission.objectives.length
  if (!map || !canWalk(location) || (aboard
    ? index > latest && index <= objectiveIndex('return-to-bridge')
    : index < earliest || index > latest)) {
    issue('A posição não corresponde à etapa da missão.')
  }

  const won = index > objectiveIndex('defeat-kazon')
  const expectedXp = (won ? kazonEncounter.xp : 0) + (complete ? mission.rewards.xp : 0)
  if (party.active.join() !== crew.map(member => member.id).join()
    || Object.keys(party.characters).length !== crew.length
    || crew.some(member => {
      const vitals = party.characters[member.id]
      if (!vitals || vitals.xp !== expectedXp) return true
      const { stats } = fighterAtLevel(member, vitals.xp)
      return vitals.hp > stats.hp || vitals.sp > stats.sp || (!won && vitals.hp === 0)
    })
    || !crew.some(member => party.characters[member.id]?.hp > 0)) {
    issue('A equipe ou seus atributos não são válidos.')
  }

  const flags = campaign.flags
  const maxKits = 1 + Number(flags['collected:shelter-kit'] === true) + (complete ? mission.rewards.items[MEDICAL_KIT] : 0)
  if (Object.keys(inventory).some(id => id !== MEDICAL_KIT) || (inventory[MEDICAL_KIT] ?? 0) > maxKits
    || Object.entries(mission.rewards.flags).some(([flag, value]) => complete ? flags[flag] !== value : flags[flag] === value)
    || (flags['collected:shelter-kit'] && index <= objectiveIndex('visit-ocampa'))) {
    issue('O inventário não corresponde ao progresso da missão.')
  }
})
