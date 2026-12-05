import { MEDICAL_KIT } from '../application/session'
import { missionSchema } from '../domain/quest'
import rawMission from './missions/m02-phage.json' with { type: 'json' }
import sickbay from './maps/voyager-sickbay.json' with { type: 'json' }
import caverns from './maps/vidiian-mineral-caverns.json' with { type: 'json' }
import mirrors from './maps/vidiian-mirror-corridor.json' with { type: 'json' }
import clinic from './maps/vidiian-ship-clinic.json' with { type: 'json' }
import avery from './maps/avery-mine.json' with { type: 'json' }
import cells from './maps/vidiian-cells.json' with { type: 'json' }
import lab from './maps/vidiian-sulan-lab.json' with { type: 'json' }
import extraction from './maps/vidiian-extraction.json' with { type: 'json' }
import type { Encounter } from '../domain/battle'
import type { Line, MapDefinition, PointAction, Site } from './world'

export const phage = missionSchema.parse(rawMission)
export const phageItems = {
  'mineral-sample': 'Amostra de minério',
  'broken-combadge': 'Comunicador de Avery III',
  'sulan-record': 'Registro clínico de Sulan',
}
export const custodyEncounter: Encounter = {
  id: 'custody-drone',
  xp: 0,
  enemies: [
    { id: 'custody-drone', name: 'Drone de custódia', stats: { hp: 72, sp: 0, attack: 17, defense: 11, speed: 11 } },
    { id: 'vidiian-sentry', name: 'Sentinela Vidiian', stats: { hp: 29, sp: 0, attack: 10, defense: 5, speed: 8 } },
    { id: 'vidiian-warden', name: 'Guarda Vidiian', stats: { hp: 34, sp: 0, attack: 11, defense: 7, speed: 9 } },
  ],
}

function site(name: string, art: Site['art'], ...actions: PointAction[]): Site {
  return { name, art, actions }
}

function scan(objective: string | undefined, ...lines: Line[]): PointAction {
  return { type: 'scan', objective, lines }
}

function speak(objective: string | undefined, ...lines: Line[]): PointAction {
  return { type: 'dialogue', objective, lines }
}

function terminal(objective: string | undefined, ...lines: Line[]): PointAction {
  return { type: 'interact', objective, lines }
}

function travel(objective: string, mapId: string, entry?: string): PointAction {
  return { type: 'travel', objective, mapId, entry }
}

function collect(objective: string | undefined, item: string, ...lines: Line[]): PointAction {
  return { type: 'collect', objective, item, quantity: 1, lines }
}

export const phageBridge: Record<string, Site> = {
  'campaign-briefing': site('Oficial de operações', 'harry',
    speak('phage-briefing',
      ['Kim', 'A Engenharia identificou um veio de minerais que pode abastecer os reparos. Neelix se ofereceu para guiar a equipe.'],
      ['Neelix', 'A galeria leste é a mais segura. Vou verificar a passagem enquanto vocês testam a amostra.'],
      ['Janeway', 'Primeiro confirmamos o depósito. Mantenha o canal aberto, mesmo que a rocha atrapalhe a leitura.']),
    speak('avery-briefing',
      ['Kim', 'Dias depois do contato Vidiian. Torres, Paris e Durst deveriam ter retornado de Avery III há quarenta minutos.'],
      ['Chakotay', 'Há três sinais fracos e uma área que parece vazia demais. O subsolo pode estar mascarando a equipe.'],
      ['Janeway', 'Compare aquilo que sumiu com o que ainda responde. Tuvok, venha comigo. Chakotay, coordene a extração da ponte.']),
  ),
  'bridge-transporter': site('Plataforma de transporte', 2,
    travel('visit-caverns', 'vidiian-mineral-caverns'), travel('visit-avery', 'avery-mine')),
  tuvok: site('Tuvok', 'tuvok', speak(undefined,
    ['Tuvok', 'As assinaturas alienígenas podem mudar de intensidade com a distância. A origem do sinal é outra medida. O tricorder registra as duas.'])),
  'damage-report': site('Balanço de reparos', 5,
    terminal(undefined, ['Engenharia', 'As peças Maquis já circulam pelos mesmos canais de manutenção da Frota. A próxima carga útil será distribuída por um único inventário.'])),
}

export const phageMaps: Record<string, MapDefinition> = {
  'voyager-sickbay': {
    name: 'Enfermaria da Voyager', area: 'USS VOYAGER', data: sickbay,
    sites: {
      doctor: site('O Doutor', 'doctor', speak('doctor-first',
        ['Doutor', 'Removeram os pulmões de Neelix. Os campos da enfermaria mantêm a respiração por enquanto.'],
        ['Kes', 'Ele estava falando comigo antes de perdermos o sinal. Se há uma forma de ajudá-lo, quero poder escolher.'],
        ['Doutor', 'Eu aviso antes de tomar qualquer decisão. Capitã, coloque o painel da ala oeste em suporte contínuo.'],
        ['Janeway', 'Diga se a condição mudar. Assim que o tratamento estiver estável, vamos seguir a assinatura.'])),
      'vitals-panel': site('Painel de suporte', 0, {
        type: 'interact', objective: 'vitals',
        lines: [['Doutor', 'O suporte precisa ficar ativo durante toda a ausência da equipe. O painel ainda está programado para exames rápidos.']],
        challenge: {
          prompt: 'Qual perfil mantém o suporte durante a investigação?',
          options: ['Exame breve', 'Suporte contínuo', 'Encerrar projeção'], correct: 1,
          feedback: 'O Doutor pediu que o sistema permaneça ativo durante a ausência da equipe.',
        },
        success: [['Computador', 'Suporte contínuo confirmado. A estação de sensores a leste recebeu a leitura da caverna.']],
      }),
      'signal-terminal': site('Terminal de comparação', 7, scan('match-signal',
        ['Tricorder', 'A assinatura do ataque reaparece numa nave à deriva. Referência do rastro real registrada como K-7.'],
        ['Tuvok', 'Há retornos muito fortes em torno da nave. Nossa referência é a origem do rastro, não a intensidade do pulso.'],
        ['Janeway', 'Vamos usar a plataforma da Enfermaria. Se alguém nos receber, quero poder mostrar as leituras.'])),
      'ward-transporter': site('Plataforma da Enfermaria', 2,
        travel('visit-mirrors', 'vidiian-mirror-corridor'),
        travel('return-bridge', 'voyager-bridge', 'return-spawn')),
      'kes-care': site('Kes', 'kes', speak('kes-consent',
        ['Kes', 'Dereth explicou quais são as opções. Posso ajudar Neelix, e quero que o Doutor acompanhe cada etapa.'],
        ['Doutor', 'Tudo pronto. A última palavra continua sendo sua.'],
        ['Kes', 'Eu sei. É por isso que estou dizendo sim.'])),
      'neelix-bed': site('Neelix', 'neelix', speak('neelix-stabilized',
        ['Neelix', 'A primeira coisa que pensei foi em quanto ar eu costumava gastar contando histórias.'],
        ['Kes', 'Pode começar com uma curta. Ainda estou aqui.'],
        ['Janeway', 'Descanse. O registro de triagem vai preservar o que conseguimos confirmar sobre o ataque e sobre quem ajudou.'])),
      'triage-log': site('Registro de triagem', 5, {
        type: 'interact', objective: 'close-triage', checkpoint: true,
        lines: [
          ['Diário da capitã', 'Neelix está estável. Kes consentiu com o tratamento e o Doutor acompanhou Dereth.'],
          ['Janeway', 'O encontro com os Vidiians fica registrado. A relação deles com a doença explica o que vimos, e ainda teremos de responder ao que fizeram.'],
        ],
      }),
      'patient-records': site('Histórico da Enfermaria', 5, terminal(undefined,
        ['Enfermaria', 'O Doutor registrou em campos separados as observações clínicas, as decisões dos pacientes e as condições da retirada.'])),
      'torres-recovery': { ...site('B’Elanna Torres', 'belanna', speak('reintegrate-torres',
        ['Doutor', 'A outra Torres não sobreviveu ao ferimento da extração. Com sua autorização, concluí a reintegração usando o registro que encontramos.'],
        ['B’Elanna', 'Eu tinha certeza de que, sem a outra, saberia quem era. A primeira coisa que senti foi falta dela.'],
        ['Janeway', 'As duas tomaram decisões para tirar a equipe de lá. No seu relatório, conte como quiser que isso seja lembrado.'],
        ['B’Elanna', 'Primeiro eu quero saber onde Paris está. Depois podemos falar do registro.'])), showAfter: 'visit-recovery' },
      'ethics-terminal': site('Consulta sobre os registros', 0, {
        type: 'choice', objective: 'triage-consent',
        lines: [
          ['Doutor', 'O arquivo clínico vai ficar protegido. Posso preparar uma nota anônima sobre a triagem para futuras equipes de resgate.'],
          ['B’Elanna', 'O que fizeram comigo fica com o Doutor. Para a nota, vocês podem usar as observações sobre o atendimento, se tirarem qualquer dado que identifique os pacientes.'],
        ],
        prompt: 'Como a Voyager deve usar as observações de triagem?',
        options: [
          { label: 'Autorizar nota anônima', flags: { m02_share_triage: true }, lines: [
            ['Janeway', 'Prepare a nota com as observações autorizadas. Envie a versão final à B’Elanna antes de disponibilizá-la.'],
          ] },
          { label: 'Restringir ao prontuário', flags: { m02_share_triage: false }, lines: [
            ['Janeway', 'Mantenha o registro com o atendimento. Se houver outro uso para as observações, voltaremos a pedir autorização.'],
          ] },
        ],
      }),
      'case-report': site('Relatório Vidiian', 5, terminal('report-phage',
        ['Diário da capitã', 'Paris e Torres estão a bordo. Durst será homenageado na próxima reunião de oficiais.'],
        ['Janeway', 'Os dois encontros seguiram rumos diferentes. Kes pôde decidir como ajudar Neelix. Em Avery III, a primeira tarefa foi devolver aos prisioneiros o direito de sair.'],
        ['Doutor', 'A Enfermaria já pode pesquisar um estabilizador para futuras extrações. Vou começar com os limites que a tripulação aprovou.'])),
      'research-console': { ...site('Pesquisa de estabilizadores', 0, terminal(undefined,
        ['Doutor', 'Linha de pesquisa habilitada. O projeto parte dos registros autorizados da Voyager e vai priorizar atendimento durante extrações.'])), showAfter: 'report-phage' },
    },
  },
  'vidiian-mineral-caverns': {
    name: 'Cavernas minerais', area: 'QUADRANTE DELTA', data: caverns, tiles: 'phage-terrain',
    sites: {
      'mineral-sample': { ...site('Veio mineral', 7, collect('collect-mineral', 'mineral-sample',
        ['Tricorder', 'O minério é compatível com os reparos. Amostra registrada.'],
        ['Tuvok', 'O comunicador de Neelix saiu do canal. O relé de passagem ao norte sofreu algum dano.'])), hideWhenCollected: true },
      'fractured-support': site('Suporte fraturado', 6, scan('survey-collapse',
        ['Tricorder', 'Fratura recente. O registrador do corredor ainda indica movimento para noroeste.'],
        ['Janeway', 'Marque a posição. Se Neelix seguiu pela passagem, pode estar do outro lado da galeria.'])),
      'neelix-signal': site('Sinal de Neelix', 'neelix', scan('find-neelix',
        ['Janeway', 'Neelix! Tuvok, mantenha o canal médico aberto.'],
        ['Tricorder', 'Paciente vivo. O registro mostra uma queda abrupta e atividade de um dispositivo desconhecido.'],
        ['Doutor', 'Preparem o transporte de emergência. Precisarei do registro do local antes que a assinatura se dissipe.'])),
      'foreign-pattern': site('Assinatura residual', 3, scan('record-trace',
        ['Tricorder', 'Assinatura K-7 registrada. A leitura permanece estável apesar da interferência mineral.'],
        ['Tuvok', 'Há um transmissor portátil entre o local do ataque e a saída. Vou anexar a leitura aos sensores da Voyager.'])),
      'cavern-transporter': site('Baliza de emergência', 2, travel('visit-triage', 'voyager-sickbay')),
      'discarded-lamp': site('Lanterna caída', 5, scan(undefined,
        ['Tricorder', 'A lanterna caiu voltada para a passagem oeste. Há uma segunda marca sobre a trilha da equipe.'])),
      'supply-crate': { ...site('Reserva de campo', 4, collect(undefined, MEDICAL_KIT,
        ['Janeway', 'Um dos kits do levantamento. Coloque com a reserva da equipe.'])), hideWhenCollected: true },
    },
  },
  'vidiian-mirror-corridor': {
    name: 'Corredor de espelhos Vidiian', area: 'NAVE VIDIIAN', data: mirrors, tiles: 'phage-terrain',
    sites: {
      'mirror-entry-scan': site('Marco de triangulação', 3, scan('mirror-baseline',
        ['Tricorder', 'Do ponto de entrada, os três retornos parecem partir da mesma placa.'],
        ['Tuvok', 'Vamos separar as leituras. Comece pelo anteparo oeste e depois meça do lado oposto.'])),
      'mirror-west': site('Anteparo oeste', 3, scan('mirror-west-scan',
        ['Tricorder', 'O retorno C-3 se deslocou para oeste. O sinal K-7 manteve a posição.'],
        ['Janeway', 'Registre ambos e atravesse para leste. Se C-3 for um reflexo, a mudança de posição vai confirmar.'])),
      'mirror-east': site('Anteparo leste', 3, scan('mirror-east-scan',
        ['Tricorder', 'C-3 desapareceu. V-2 cresceu e se deslocou com o ângulo. K-7 continua na posição inicial.'],
        ['Tuvok', 'Os dois ecos variam com o ponto de observação. O painel norte pode confirmar para onde o sinal estável segue.'])),
      'mirror-core': site('Painel de referência', 7, scan('mirror-core-scan',
        ['Tricorder', 'K-7 tem origem estável e segue direto para a clínica. C-3 e V-2 retornam às placas refletoras.'],
        ['Janeway', 'Vamos abrir o canal da clínica e deixar as duas rotas de reflexo isoladas.'])),
      'mirror-relay': site('Relé dos espelhos', 0, {
        type: 'interact', objective: 'select-relay',
        lines: [['Relé Vidiian', 'Porta clínica. Selecione a referência de origem.']],
        challenge: {
          prompt: 'Qual retorno manteve a mesma origem nas três leituras?',
          options: ['C-3', 'V-2', 'K-7'], correct: 2,
          feedback: 'Esse retorno se deslocou com o tricorder. As leituras permanecem no Diário.',
        },
        success: [['Relé Vidiian', 'Canal estável. Clínica acessível.']],
      }),
      'clinic-door': site('Porta da clínica', 2, travel('visit-clinic', 'vidiian-ship-clinic')),
      'mirror-log': site('Registro da antecâmara', 5, terminal(undefined,
        ['Arquivo Vidiian', 'Projetores de retorno em operação. Solicitações clínicas devem usar um canal estável.'])),
      'mirror-maintenance': site('Placa refletora', 7, scan(undefined,
        ['Tricorder', 'A placa apenas repete o sinal recebido. O retorno registrado aqui varia com o ponto de leitura.'])),
    },
  },
  'vidiian-ship-clinic': {
    name: 'Clínica da nave Vidiian', area: 'NAVE VIDIIAN', data: clinic, tiles: 'phage-terrain',
    sites: {
      'clinic-readout': site('Painel de triagem Vidiian', 3, scan('clinic-readings',
        ['Tricorder', 'Pacientes com sinais da mesma enfermidade sistêmica. O alerta de prioridade permanece ativo mesmo após a última intervenção.'],
        ['Tuvok', 'Há duas assinaturas de operadores. O registro da ala leste deve indicar quem trouxe o último material.'])),
      'patient-log': site('Registro da ala leste', 5, terminal('clinic-evidence',
        ['Computador', 'A admissão mais recente coincide com o registro de Neelix. Operadores identificados como Motura e Dereth.'],
        ['Janeway', 'Temos a leitura que liga os dois ao ataque. Vamos falar com eles diante da estação de atendimento.'])),
      'dereth-and-motura': site('Dereth e Motura', 'vidiian', speak('contact-vidiians',
        ['Motura', 'Vocês atravessaram os espelhos. Eu pensei que o corredor nos daria mais tempo.'],
        ['Janeway', 'Encontramos Neelix vivo. A assinatura liga sua enfermaria ao que aconteceu na mina.'],
        ['Dereth', 'A Praga nos consome há gerações. O que foi retirado já foi usado. Eu posso ajudar o médico de vocês a adaptar uma doação voluntária.'],
        ['Janeway', 'O Doutor avaliará a proposta. O doador terá a escolha que vocês tiraram de Neelix.'],
        ['Motura', 'Leve Dereth. A plataforma está livre. Espero que um dia possamos pedir ajuda antes de precisar arrancá-la de alguém.'])),
      'clinic-transporter': site('Plataforma da clínica', 2, travel('visit-followup', 'voyager-sickbay')),
      'unused-ward': site('Leitos de espera', 5, terminal(undefined,
        ['Arquivo Vidiian', 'Dois leitos reservados para pacientes em trânsito. Nenhum horário de transferência confirmado.'])),
    },
  },
  'avery-mine': {
    name: 'Mina de Avery III', area: 'AVERY III', data: avery, tiles: 'phage-terrain',
    sites: {
      'paris-signal': site('Último sinal de Paris', 3, scan('paris-trail',
        ['Tricorder', 'Sinal de Paris interrompido. Há marcas de uma entrada secundária para o oeste, atrás da galeria de água.'],
        ['Janeway', 'Ele tentou chamar antes que o campo fechasse. Procure um comunicador fora da área de interferência.'])),
      'broken-combadge': { ...site('Comunicador danificado', 5, collect('confirm-missing', 'broken-combadge',
        ['Kim', 'O buffer contém três assinaturas de traje. Torres, Paris e Durst passaram pelo mesmo ponto.'],
        ['Tuvok', 'O silêncio dos três foi simultâneo. Vamos procurar a borda do campo a noroeste.'])), hideWhenCollected: true },
      'field-reader': site('Borda oeste do campo', 3, scan('field-baseline',
        ['Tricorder', 'O campo alterna entre três janelas. A primeira coincide com a matriz de energia. A terceira é o bloqueio principal.'],
        ['Kim', 'A segunda janela não aparece nos sensores da nave. Verifiquem a borda norte.'])),
      'field-edge': site('Arco de manutenção', 7, scan('field-gap',
        ['Tricorder', 'A janela intermediária atravessa a placa de manutenção sem bloquear o sinal. Identificação da janela: L-2.'],
        ['Janeway', 'Use a janela L-2 no painel. Quero continuar ouvindo o canal da Voyager durante a descida.'])),
      'avery-panel': site('Controle sob o arco', 0, {
        type: 'interact', objective: 'open-prison',
        lines: [['Painel de manutenção', 'Escolha a janela do campo para o acesso interno.']],
        challenge: {
          prompt: 'Por qual janela a equipe pode atravessar o campo?',
          options: ['L-1', 'L-2', 'L-3'], correct: 1,
          feedback: 'Essa janela mantém o bloqueio. Consulte a leitura do arco no Diário.',
        },
      }),
      'cell-access': site('Acesso às celas', 2, travel('visit-cells', 'vidiian-cells')),
      'water-trace': site('Riacho subterrâneo', 7, scan(undefined,
        ['Tricorder', 'Há marcas recentes de calçado no lado seco. O caminho da água retorna à galeria de manutenção.'])),
      'survey-cache': { ...site('Caixa da equipe de levantamento', 4, collect(undefined, MEDICAL_KIT,
        ['Tuvok', 'O conteúdo ainda está utilizável. A caixa foi abandonada às pressas.'])), hideWhenCollected: true },
    },
  },
  'vidiian-cells': {
    name: 'Galeria de celas', area: 'COMPLEXO VIDIIAN', data: cells, tiles: 'phage-terrain',
    sites: {
      'paris-cell': site('Tom Paris', 'paris', speak('question-paris',
        ['Paris', 'Eu vi dois guardas levarem Durst. Depois trouxeram B’Elanna, mas ela parecia não reconhecer o próprio reflexo.'],
        ['Janeway', 'Onde o guarda registrou a transferência?'],
        ['Paris', 'No posto ao norte. Se acharem um registro com o nome dela duas vezes, leiam os dois.'])),
      'durst-record': site('Registro de custódia', 5, scan('confirm-durst',
        ['Tricorder', 'Durst. Transferência encerrada. Óbito confirmado. Há duas entradas ativas com a assinatura de Torres.'],
        ['Janeway', 'Copie o registro de Durst para o relatório da Voyager. Depois localizamos as duas assinaturas.'])),
      'torres-human': site('Torres humana', 'belanna', speak('human-torres',
        ['B’Elanna', 'Ouvi o guarda repetir a senha Corredor antes de liberar o turno. A segunda senha vem do console interno.'],
        ['Janeway', 'A outra assinatura é sua também. Vou encontrá-la. Até lá, conte quantas pessoas conseguem se mover.'],
        ['B’Elanna', 'Vou levar os que conseguem andar até o ponto de encontro. Paris fica com o último grupo.'])),
      'torres-klingon': site('Torres klingon', 'belanna', speak('klingon-torres',
        ['B’Elanna', 'Eu derrubei o console na primeira vez. Na segunda, deixei o guarda inserir a senha Arco antes de tirá-lo do caminho.'],
        ['Tuvok', 'Corredor e Arco. Juntas, as duas autorizações abrem as celas pelo controle leste.'],
        ['B’Elanna', 'Quero ver todo mundo do outro lado do campo. Depois eu converso com ela.'])),
      'cell-locks': site('Travas da galeria', 0, {
        type: 'interact', objective: 'release-prisoners',
        lines: [['Controle de custódia', 'Confirme as autorizações em ordem externa e interna.']],
        challenge: {
          prompt: 'Qual é a ordem das duas autorizações?',
          options: ['Arco → Corredor', 'Corredor → Arco', 'Corredor → Corredor'], correct: 1,
          feedback: 'A autorização ouvida por Paris e Torres na ala externa vem primeiro. Consulte os registros no Diário.',
        },
      }),
      'evac-meeting': site('Ponto de encontro', 'paris', speak('sync-rescue',
        ['Paris', 'As celas estão abertas. Alguns prisioneiros conhecem uma galeria que sai perto da extração.'],
        ['B’Elanna', 'Eu vou com o grupo. A outra está cobrindo a descida.'],
        ['Janeway', 'Tuvok e eu vamos ao laboratório. O Doutor precisa saber o que Sulan fez antes de poder ajudá-las.'])),
      'sulan-door': site('Saída para o laboratório', 2, travel('visit-lab', 'vidiian-sulan-lab')),
      'cell-prisoner': site('Prisioneiro da galeria', 'medic', speak(undefined,
        ['Prisioneiro', 'Quando a sirene muda, alguns guardas deixam o corredor. Um aviso de troca de turno abre caminho para a manutenção.'])),
    },
  },
  'vidiian-sulan-lab': {
    name: 'Laboratório de Sulan', area: 'COMPLEXO VIDIIAN', data: lab, tiles: 'phage-terrain',
    sites: {
      sulan: site('Sulan', 'sulan', speak('confront-sulan',
        ['Sulan', 'Uma delas resistiu à Praga. Você faz ideia de quantas pessoas esperam por uma notícia como essa?'],
        ['Janeway', 'Uma pessoa esperava voltar à nave com seus colegas. Outra está morta. Abra o arquivo para que possamos ajudar as duas versões de Torres.'],
        ['Sulan', 'O arquivo responde ao controle clínico do laboratório. Eu não entregarei o restante da instalação.'],
        ['Tuvok', 'O terminal oeste mostra a distribuição. Podemos isolar o arquivo sem tocar nas alas ocupadas.'])),
      'lab-terminal': site('Distribuição do laboratório', 3, scan('read-cell-distribution',
        ['Tricorder', 'Linha âmbar para leitos. Linha violeta para custódia. Linha verde para o arquivo clínico.'],
        ['Janeway', 'O arquivo é o único destino. Deixem os leitos alimentados.'])),
      'sample-locker': site('Painel de retenção', 0, {
        type: 'interact', objective: 'unlock-ledger',
        lines: [['Painel de retenção', 'Selecione a linha que deseja isolar.']],
        challenge: {
          prompt: 'Qual linha libera apenas o arquivo clínico?',
          options: ['Âmbar', 'Violeta', 'Verde'], correct: 2,
          feedback: 'Essa linha sustenta outro setor. A distribuição está no Diário.',
        },
      }),
      'sulan-record': { ...site('Registro clínico de Sulan', 5, collect('collect-sulan-record', 'sulan-record',
        ['Tuvok', 'Registro copiado para uso médico. Os dados clínicos ficam com o Doutor.'],
        ['Janeway', 'Vamos garantir primeiro que as duas voltem. O restante será decidido com B’Elanna.'])), hideWhenCollected: true },
      'relay-trace': site('Relé de custódia', 7, scan('read-relay',
        ['Tricorder', 'Sentinelas ligadas ao canal violeta. Existe um desvio de serviço que preserva a alimentação dos leitos.'],
        ['Tuvok', 'Precisamos verificar a saída do desvio na câmara antes de usá-lo.'])),
      'extraction-door': site('Acesso à câmara de extração', 2, travel('visit-extraction', 'vidiian-extraction')),
      'empty-containment': site('Câmara de observação', 6, scan(undefined,
        ['Tricorder', 'Duas assinaturas registradas a partir de uma mesma origem. A câmara já está vazia.'])),
    },
  },
  'vidiian-extraction': {
    name: 'Câmara de extração', area: 'COMPLEXO VIDIIAN', data: extraction, tiles: 'phage-terrain',
    sites: {
      'extraction-readout': site('Leitura da saída de serviço', 3, scan('read-extraction',
        ['Tricorder', 'A manutenção tem uma saída de retorno ao corredor vazio do laboratório. O caminho de extração permanece livre.'],
        ['Janeway', 'Se desviarmos as sentinelas por ali, o grupo pode alcançar a baliza. Confirme como o canal está ligado.'])),
      'relay-channel': site('Leitura do canal de custódia', 7, scan('trace-sentries',
        ['Tricorder', 'O canal violeta controla o patrulhamento. A rota de serviço é a saída oeste.'],
        ['Tuvok', 'Podemos redirecionar as sentinelas ou conter o drone daqui. A equipe já está reunida ao sul.'])),
      'extraction-plan': site('Plano de extração', 'tuvok', {
        type: 'choice', objective: 'choose-rescue-route',
        lines: [['Tuvok', 'As duas passagens levam à baliza. Posso cobrir o controle enquanto escolhe como liberar o corredor.']],
        prompt: 'Como abrir a passagem para os resgatados?',
        options: [
          { label: 'Desviar as sentinelas', flags: { m02_assault: false }, lines: [
            ['Janeway', 'Vamos redirecionar a custódia. O grupo espera até o painel confirmar a passagem livre.'],
          ] },
          { label: 'Conter a custódia em combate', flags: { m02_assault: true }, lines: [
            ['Janeway', 'Os prisioneiros ficam na área protegida. A equipe avançada intercepta o drone e chama todos depois.'],
          ] },
        ],
      }),
      'custody-control': site('Controle de custódia', 0, {
        type: 'interact', objective: 'secure-corridor', flags: { m02_assault: false },
        lines: [['Controle Vidiian', 'Confirme o canal e a saída para redirecionar a patrulha.']],
        challenge: {
          prompt: 'Que ordem libera a passagem sem interromper os leitos?',
          options: ['Âmbar → portão norte', 'Violeta → saída oeste', 'Verde → laboratório'], correct: 1,
          feedback: 'Esse trajeto não desvia as sentinelas para a manutenção. Reveja as leituras no Diário.',
        },
        success: [['Tuvok', 'Patrulha a oeste. A câmara está desimpedida. Chame os resgatados pela baliza.']],
      }, {
        type: 'battle', objective: 'secure-corridor', flags: { m02_assault: true },
        encounterId: custodyEncounter.id, advancesInteraction: true,
        lines: [
          ['Tuvok', 'Drone de custódia ao centro. As duas sentinelas cobrem os lados. Podemos concentrar fogo nele ou coordenar um ataque amplo.'],
          ['Janeway', 'Mantenha o corredor de transporte livre. O grupo só atravessa quando confirmarmos a passagem.'],
        ],
      }),
      'evac-beacon': site('Baliza de extração', 3, terminal('activate-evac',
        ['Paris', 'Grupo na baliza. Uma das Torres voltou para buscar a outra.'],
        ['Sulan', 'Fechem a passagem. As duas pacientes ainda estão sob minha supervisão.'],
        ['B’Elanna klingon', 'Eu já escolhi sair. Agora você também escolhe. Vá.'],
        ['B’Elanna humana', 'Eu ouvi. Desta vez vou obedecer. Capitã, estamos juntas na baliza.'],
        ['Janeway', 'Voyager, transporte todos. Avise ao Doutor que temos feridos.'])),
      'return-transport': site('Janela de transporte', 2, travel('visit-recovery', 'voyager-sickbay')),
      'captive-console': site('Lista de retirada', 5, terminal(undefined,
        ['Paris', 'Cada grupo confirmou o ponto de encontro. A última lista fica com a equipe da Voyager.'])),
    },
  },
}

export const phageNotes: [string, string][] = [
  ['match-signal', 'K-7 · assinatura original registrada na Voyager.'],
  ['mirror-west-scan', 'Oeste · C-3 deslocou-se. K-7 manteve a origem.'],
  ['mirror-east-scan', 'Leste · V-2 deslocou-se. K-7 manteve a origem.'],
  ['mirror-core-scan', 'Painel norte · K-7 segue para a clínica.'],
  ['field-gap', 'Avery III · L-2 é a janela livre do campo.'],
  ['human-torres', 'Custódia · autorização externa Corredor.'],
  ['klingon-torres', 'Custódia · autorização interna Arco.'],
  ['read-cell-distribution', 'Distribuição · âmbar para leitos, violeta para custódia, verde para arquivo.'],
  ['read-extraction', 'Extração · a saída oeste é o desvio de manutenção.'],
  ['trace-sentries', 'Extração · o canal violeta controla as sentinelas.'],
]
