# Voyager — The Long Journey Home · Campanha principal

A Voyager funciona como base. O jogador recebe um problema na nave, investiga no campo, usa o que descobriu para abrir uma rota ou preparar um combate e volta com consequências para a tripulação. As escolhas alteram soluções, custos e diálogos. Os desfechos centrais seguem a série. As cenas e os quebra-cabeças entre esses acontecimentos são originais. [Conceito do projeto](project.md) · [Guia de episódios](https://voy.trekcore.com/episodes/)

## Leitura dos objetivos

Os verbos indicam os eventos do QuestEngine. `visit` registra chegada, `interact` resolve uma ação do cenário, `battle` registra vitória, `scan` registra evidência, `collect` registra a obtenção de um item, `dialogue` registra o fim de uma conversa e `choice` registra uma opção confirmada. Quando houver duas abordagens, ambas devem levar ao mesmo objetivo seguinte. **SCI** interpreta leituras, **ENG** opera sistemas, **MED** avalia pacientes e **DIP** combina evidências e conversa. Em M02, essas atividades usam os painéis, o tricorder, o diário e o inventário existentes.

## Ato I — Perdidos no Quadrante Delta

### M01 · A 70 mil anos-luz de casa

*Caretaker · Temporada 1.* A estação arrasta a nave para o Quadrante Delta. A primeira tarefa passa de localizar os Maquis para encontrar Kim e Torres e proteger os Ocampa. [Guia da primeira temporada](https://www.paramountplus.com/shows/star_trek_voyager/episodes/1/)

| Ambiente | Objetivos em ordem de jogo |
| --- | --- |
| Menu Inicial | Começar, continuar ou abrir os arquivos. |
| Ponte da Voyager | `dialogue(tuvok)` → `interact(terminal, relé, defletor, terminal)`. Reparar o transporte. Ao voltar, `visit(ponte)` → `interact(cadeira-de-comando)`. |
| Estação do Caretaker | `visit(estação)` → `scan(conduto, transponder)` → `interact(console-47-kHz)`. Separar a assinatura dos comunicadores da corrente de energia. |
| Superfície de Ocampa | `visit(superfície)` → `scan(baliza)` → `dialogue(kes)` → `scan(fechadura)`. O kit do abrigo é opcional. |
| Cidade Subterrânea | `visit(cidade)` → `dialogue(médica)` → `scan(ressonador)` → `interact(circuito-gamma)`. Resgatar os oficiais e preparar o transporte. |
| Arena de Combate contra os Kazon | `battle(comandante-kazon)`. Escolher alvo, defesa, habilidade ou Tactical Sweep para abrir a retirada. |

**Clímax e recompensa.** Destruir a estação após o último pulso para os Ocampa. Integrar os Maquis, conceder 500 XP por oficial e três kits, e ativar `caretaker_destroyed` e `maquis_integrated`. O novo briefing fica disponível na ponte. Para ampliar M01, aprofundar os registros de Torres na ponte, os arquivos da estação, os rastros da superfície e as falas pós-resgate, mantendo os seis ambientes.

### M02 · A praga dos Vidiians

*Phage e Faces · Temporada 1.* Primeiro contato, retorno à Enfermaria e uma segunda saída para Avery III. A decisão de Kes, a morte de Durst, o sacrifício da Torres klingon e a reintegração de B’Elanna são pontos fixos. [Phage no guia da série](https://www.paramountplus.com/shows/star_trek_voyager/) · [O arco de Torres em Faces](https://www.startrek.com/news/its-time-we-appreciate-belanna-torres)

| Ambiente | Ação jogável |
| --- | --- |
| 1. Ponte da Voyager | Aceitar o levantamento mineral após Caretaker. Dias depois do contato Vidiian, receber o alerta de Avery III no mesmo posto. |
| 2. Enfermaria da Voyager | Configurar o suporte de Neelix, comparar assinaturas, ouvir Kes e registrar o primeiro contato. No retorno final, acompanhar Torres e revisar o uso das observações de triagem. |
| 3. Cavernas minerais | Recolher minério a leste, localizar o desaparecimento de Neelix e registrar a assinatura do ataque antes de evacuar. |
| 4. Corredor de espelhos Vidiian | Observar o sinal de três ângulos. Abrir a clínica pela única assinatura que mantém a origem. |
| 5. Clínica da nave Vidiian | Comparar os registros das duas alas, confrontar Motura e Dereth e avaliar sua proposta de auxílio. |
| 6. Mina de Avery III | Seguir o sinal de Paris, recuperar um comunicador e encontrar a janela livre do campo de contenção. |
| 7. Galeria de celas | Achar Paris e as duas versões de Torres, confirmar o destino de Durst e usar duas autorizações para liberar as celas. |
| 8. Laboratório de Sulan | Confrontar Sulan, identificar a distribuição de energia e recolher o registro clínico sem desligar os leitos. |
| 9. Câmara de extração | Identificar a rota de manutenção, escolher o método de resgate e reunir o grupo na baliza. |
| 10. Arena de custódia Vidiian | Na rota de intervenção, combater um drone e duas sentinelas com Janeway e Tuvok. |

**Phage · meta de 45–60 min.** `dialogue(briefing-minerais)` → `visit(cavernas)` → `collect(amostra)` → `scan(suporte, sinal-de-neelix, assinatura)` → `visit(enfermaria)` → `dialogue(doutor)` → `interact(suporte-contínuo)` → `scan(comparação)` → `visit(corredor-de-espelhos)` → `scan(entrada, oeste, leste, referência)` → `interact(relé-k-7)` → `visit(clínica)` → `scan(triagem)` → `interact(registro)` → `dialogue(motura-e-dereth)` → `visit(enfermaria)` → `dialogue(kes, neelix)` → `interact(registro-de-triagem)`. Esse encerramento salva a partida e registra `m02_phage_contact`. O jogador pode recuperar as leituras no Diário.

**Faces · meta de 65–100 min.** `visit(ponte)` → `dialogue(alerta-de-avery)` → `visit(mina)` → `scan(sinal-de-paris)` → `collect(comunicador)` → `scan(borda-do-campo, arco-norte)` → `interact(janela-l-2)` → `visit(celas)` → `dialogue(paris)` → `scan(registro-de-durst)` → `dialogue(torres-humana, torres-klingon)` → `interact(travas-da-galeria)` → `dialogue(ponto-de-encontro)` → `visit(laboratório)` → `dialogue(sulan)` → `scan(distribuição)` → `interact(linha-verde)` → `collect(registro-de-sulan)` → `scan(relé)` → `visit(câmara-de-extração)` → `scan(saída, canal-da-custódia)` → `choice(rota-de-resgate)`.

- **Desvio.** Reencaminhar as sentinelas pelo canal violeta e pela saída oeste. As duas informações aparecem antes da decisão. O jogador pode corrigir o painel e concluir `interact(controle-de-custódia)`.
- **Intervenção.** `battle(drone-de-custódia)` resolve o mesmo objetivo. O drone e as sentinelas exigem administrar alvos, SP e kits. Derrota restaura a situação pré-combate. O resgate concede o mesmo XP nas duas rotas.
- **Clímax.** `interact(baliza)`. Sulan tenta interromper a retirada. A Torres klingon protege a outra, e a Voyager transporta o grupo.

**Fechamento · meta de 10–20 min.** `visit(enfermaria)` → `dialogue(reintegração-de-torres)` → `choice(uso-das-observações)` → `interact(relatório-vidiian)`. Autorizar uma nota de triagem anônima ou limitar as observações ao prontuário. Essa decisão altera o diálogo do Doutor em M11. Conceder 1.400 XP por oficial, dois kits e acesso à pesquisa de estabilizadores. Persistir `m02_rescue_done`, `m02_share_triage` e `m02_medical_research_unlocked`. A duração de 2–3 horas é a meta do capítulo completo e depende de playtest.

### M03 · A traição de Seska

*State of Flux, Investigations e Basics I–II · Temporadas 1–3.*

1. **Engenharia da Voyager.** `visit(engenharia)` → `scan(assinatura-do-replicador)`. Ligar a peça dos Kazon à nave.
2. **Sala de segurança.** `visit(segurança)` → `dialogue(tuvok-e-chakotay)` → `interact(registros-de-acesso)`. Cruzar duas evidências antes de acusar Seska.
3. **Posto Kazon.** `visit(posto)` → `collect(registro-de-transferência)`. Reconstruir a colaboração e descobrir como afeta as defesas.
4. **Acampamento no planeta.** `visit(acampamento)` → `choice(prioridade-dos-suprimentos)`. Priorizar abrigo ou reserva médica após o exílio.
5. **Galeria de evacuação da Voyager.** `visit(galeria)` → `dialogue(suder-e-doutor)` → `interact(controle-auxiliar)`. Manter um ponto de retorno para Paris.
6. **Arena da Engenharia tomada.** `battle(força-de-ocupação)`. Usar as defesas já enfraquecidas pelo grupo interno.
7. **Ponte retomada.** `visit(ponte)` → `dialogue(relatório-de-retomada)`. Reunir a tripulação e registrar as baixas.

**Clímax e recompensa.** A retomada encerra a ocupação e preserva os destinos de Seska e Suder. O equipamento tecnológico volta após o exílio. Liberar melhorias de segurança e registrar `voyager_retomada` e `suder_homenageado`.

## Ato II — A ameaça Borg

### M04 · Uma Terra fora do tempo

*Future’s End I–II · Temporada 3.*

1. **Ponte da Voyager.** `visit(ponte)` → `scan(rastro-temporal)`. Identificar Los Angeles, 1996.
2. **Observatório.** `visit(observatório)` → `dialogue(rain-robinson)`. Usar as observações locais para construir confiança.
3. **Furgão de pesquisa.** `visit(furgão)` → `interact(receptor-analógico)`. Localizar a emissão sem expor o tricorder em público.
4. **Recepção da Chronowerx.** `visit(recepção)` → `choice(entrada)`. Usar visita acompanhada ou acesso de manutenção; a decisão altera a exposição pública.
5. **Laboratório de Starling.** `visit(laboratório)` → `scan(registro-do-salto)` → `collect(emissor-móvel)`.
6. **Arena da plataforma.** `battle(segurança-automatizada)`. A rota de entrada determina o reforço.
7. **Convés de operações da Voyager.** `visit(operações)` → `interact(janela-temporal)`. Impedir a partida de Starling e voltar ao Quadrante Delta.

**Clímax e recompensa.** Fechar a anomalia. A despedida de Rain reflete o tratamento recebido durante a investigação. O emissor libera o Doutor para missões externas e registra `emissor_movel_obtido`.

### M05 · O inimigo do meu inimigo

*Scorpion I–II e The Gift · Temporadas 3–4.*

1. **Ponte em alerta.** `visit(ponte)` → `scan(corredor-borg)`. Encontrar os destroços que bloqueiam a rota.
2. **Campo de destroços.** `visit(destroços)` → `collect(módulo-de-sensores)`. Recuperar a assinatura da força atacante.
3. **Isolamento da Enfermaria.** `visit(isolamento)` → `dialogue(doutor-e-kim)` → `interact(simulação-de-defesa)`. Validar a resposta de campo ficcional.
4. **Interface do cubo.** `visit(interface)` → `choice(termos-da-trégua)`. Definir acesso Borg e a contraparte no canal.
5. **Arena da zona de contato.** `battle(vanguarda-8472)`. Usar a defesa preparada e gerenciar a adaptação de frequência.
6. **Compartimento de carga convertido.** `visit(carga)` → `dialogue(seven)` → `interact(matriz-de-suporte)`. Estabilizar Seven após a ruptura.
7. **Hidroponia.** `visit(hidroponia)` → `dialogue(despedida-de-kes)`. Registrar a mudança na equipe.

**Clímax e recompensa.** O pacto permite a fuga, e a disputa pelo controle da Voyager deixa Seven isolada do Coletivo. Kes sai da equipe. Liberar Seven depois da recuperação, análise Borg e o projeto de Astrometria.

### M06 · O ano do inferno

*Year of Hell I–II · Temporada 4.*

1. **Ponte avariada.** `visit(ponte-avariada)` → `scan(assinatura-cronitônica)`. Identificar as alterações.
2. **Engenharia de emergência.** `visit(engenharia)` → `choice(prioridade-de-energia)`. Reabrir o acesso médico ou restaurar o atalho para sensores.
3. **Enfermaria improvisada.** `visit(triagem)` → `interact(distribuição-de-suporte)`. Estabilizar as equipes em trabalho.
4. **Destroços Krenim.** `visit(destroços)` → `collect(gravador-temporal)`. Obter a referência do campo.
5. **Transporte de evacuação.** `visit(transporte)` → `dialogue(oficiais-evacuados)`. Confirmar quem está a bordo.
6. **Sala de controle temporal.** `visit(controle-krenim)` → `dialogue(annorax)` → `scan(núcleo)`. Localizar a origem do efeito.
7. **Arena da última aproximação.** `battle(defesas-da-nave-temporal)` → `interact(último-comando)`. Levar a Voyager até a colisão.

**Clímax e recompensa.** Restaurar a linha temporal. Liberar XP e uma simulação de controle de avarias no Holodeck. Descartar itens, ferimentos e conhecimentos exclusivos da linha apagada.

## Ato III — Esperança e sobrevivência

### M07 · Uma mensagem para casa

*Message in a Bottle e Hunters · Temporada 4.*

1. **Astrometria.** `visit(astrometria)` → `scan(nó-da-rede)`. Encontrar a janela da transmissão.
2. **Enfermaria da Voyager.** `visit(enfermaria)` → `interact(transmitir-o-doutor)`. Iniciar a troca de equipe.
3. **Enfermaria da USS Prometheus.** `visit(enfermaria-prometheus)` → `dialogue(emh-mark-ii)`. Combinar permissões.
4. **Corredor técnico da Prometheus.** `visit(corredor)` → `interact(isolamento-dos-conveses)`. Reduzir a ocupação da ponte.
5. **Arena da ponte da Prometheus.** `battle(grupo-romulano)` → `interact(comunicar-à-frota)`.
6. **Retransmissor Hirogen.** `visit(retransmissor)` → `choice(prioridade-da-transmissão)`. Recuperar mensagens ou bloquear primeiro o acesso hostil.
7. **Tela de correspondência.** `visit(correspondência)` → `dialogue(leitura-das-cartas)`. Acompanhar Janeway, Paris e Torres.

**Clímax e recompensa.** Doutor e EMH Mark II restabelecem o contato. As cartas trazem notícias dos Maquis. Liberar a correspondência e registrar `frota_notificada`.

### M08 · A caçada dos Hirogen

*The Killing Game I–II · Temporada 4.*

1. **Vila francesa simulada.** `visit(vila)` → `dialogue(resistência)`. Encontrar os oficiais que percebem inconsistências.
2. **Clínica da vila.** `visit(clínica)` → `scan(interface-neural)`. Identificar como liberar as memórias.
3. **Arena de caça Klingon.** `visit(arena-klingon)` → `battle(caçadores-holográficos)`. Usar habilidades do papel para recuperar um projetor.
4. **Bastidores dos holodecks.** `visit(bastidores)` → `interact(projetores)`. Abrir passagem a um corredor real.
5. **Corredores ocupados.** `visit(corredores)` → `collect(identificador-de-controle)`. Localizar os oficiais ainda em simulação.
6. **Salão de comando Hirogen.** `visit(salão)` → `dialogue(karr)` → `choice(termos-do-cessar-fogo)`.
7. **Centro de projeção.** `visit(centro)` → `battle(grupo-de-turanj)` → `interact(encerrar-simulações)`.

**Clímax e recompensa.** A disputa entre Karr e Turanj rompe a negociação. A entrega da tecnologia holográfica é preservada. Liberar o Holodeck de treinamento.

### M09 · Um futuro congelado

*Timeless · Temporada 5.*

1. **Hangar da Voyager, presente.** `visit(hangar)` → `dialogue(harry-e-chakotay)`. Estabelecer os limites do teste.
2. **Delta Flyer, presente.** `visit(flyer-presente)` → `interact(registrar-teste)`. Registrar a previsão.
3. **Planície congelada.** `visit(planície)` → `scan(casco-soterrado)`. Encontrar a entrada dos destroços.
4. **Ponte da Voyager acidentada.** `visit(ponte-acidentada)` → `collect(caixa-preta)`. Extrair a telemetria real.
5. **Astrometria acidentada.** `visit(astrometria-acidentada)` → `choice(correção-do-sinal)`. Comparar a origem e o desvio.
6. **Delta Flyer, futuro.** `visit(flyer-futuro)` → `dialogue(la-forge)` → `interact(transmitir-correção)`.
7. **Arena de contenção slipstream.** `battle(oscilações-do-túnel)`. Usar a leitura de Harry para neutralizar os pontos de instabilidade em ordem.

**Clímax e recompensa.** Impedir o acidente no presente e descartar o estado temporário do futuro. Harry recebe o registro da própria intervenção. Liberar a pesquisa de propulsão avançada.

## Ato IV — Além dos limites da Federação

### M10 · Fronteira sombria

*Dark Frontier I–II · Temporada 5.*

1. **Astrometria.** `visit(astrometria)` → `dialogue(seven)`. Preparar a retirada da bobina.
2. **Arquivo da USS Raven.** `visit(arquivo-raven)` → `scan(registros-dos-hansen)`. Aprender os padrões de detecção.
3. **Hangar e Delta Flyer.** `visit(hangar)` → `choice(perfil-de-infiltração)`. Priorizar baixa exposição ou velocidade de retirada.
4. **Nave Borg de patrulha.** `visit(nave-borg)` → `collect(bobina-transwarp)`.
5. **Complexo Borg.** `visit(complexo)` → `scan(assinatura-de-seven)`. Mudar a prioridade de aquisição para resgate.
6. **Câmara da Rainha.** `visit(câmara)` → `dialogue(seven-e-rainha)`. Restabelecer o contato e abrir a fuga.
7. **Arena de extração do Delta Flyer.** `battle(defesas-de-interceptação)` → `interact(retirada-transwarp)`.

**Clímax e recompensa.** Seven volta à equipe e a Voyager usa a bobina para avançar na viagem. O alerta altera o reforço final. Liberar melhorias de sensores e proteção contra detecção Borg e registrar `seven_resgatada`.

### M11 · O preço de voltar para casa

*Equinox I–II · Temporadas 5–6.*

1. **Ponte da Voyager.** `visit(ponte)` → `dialogue(ransom-e-janeway)`. Oferecer socorro e reconhecer as divergências nos registros.
2. **Enfermaria da Voyager.** `visit(enfermaria)` → `scan(padrão-das-lesões)`. Aplicar a escolha de triagem de M02 ao diálogo do Doutor. Se autorizada, ele consulta a nota anônima; se restrita, cita as observações coletadas na própria Equinox.
3. **Convés de resgate da Equinox.** `visit(convés)` → `dialogue(sobreviventes)`. Cruzar os relatos de duas equipes.
4. **Laboratório clandestino.** `visit(laboratório)` → `collect(diário-da-propulsão)`. Identificar a origem da energia e a cadeia de responsabilidade.
5. **Interface de contato da Voyager.** `visit(interface)` → `choice(garantias-de-contato)`. Escolher a prova que será oferecida às formas de vida para suspender as hostilidades.
6. **Arena da Engenharia da Equinox.** `battle(segurança-da-propulsão)` → `interact(isolar-o-sistema)`.
7. **Sala de observação.** `visit(observação)` → `dialogue(relatório-da-equinox)`. Receber os sobreviventes.

**Clímax e recompensa.** Ransom permite a evacuação e permanece com a nave. A negociação muda a reação de oficiais, inclusive Chakotay. Liberar especializações de engenharia de emergência e liderança. Registrar `acordo_equinox` e `sobreviventes_integrados`.

### M12 · Projeto Pathfinder

*Pathfinder e Life Line · Temporada 6.*

1. **Laboratório Pathfinder, Terra.** `visit(pathfinder)` → `collect(registros-de-propagação)`. Apoiar a hipótese de Barclay.
2. **Holodeck de teste.** `visit(holodeck-de-teste)` → `interact(modelo-da-voyager)`. Exercitar o diagnóstico em `battle(simulação-de-falhas)` opcional.
3. **Controle da matriz.** `visit(controle)` → `choice(evidência-para-ativação)`. Apresentar a janela reconstruída.
4. **Astrometria da Voyager.** `visit(astrometria)` → `scan(sinal-da-frota)` → `interact(confirmar-retorno)`.
5. **Enfermaria da Voyager.** `visit(enfermaria)` → `dialogue(doutor-e-janeway)`. Autorizar a consulta remota.
6. **Laboratório de Zimmerman.** `visit(laboratório-zimmerman)` → `dialogue(zimmerman-e-troi)`. Combinar escuta e evidência médica para obter consentimento.
7. **Terminal de comunicações da Voyager.** `visit(comunicações)` → `interact(registrar-contato-regular)`.

**Clímax e recompensa.** Alinhar a janela, a frequência e a confirmação dos dois lados. O Doutor completa a consulta com Zimmerman. Liberar comunicações regulares e pesquisas com a Frota. Registrar `pathfinder_ativo`.

## Ato V — O caminho para casa

### M13 · A resistência do Coletivo

*Unimatrix Zero I–II · Temporadas 6–7.*

1. **Ponte da Voyager.** `visit(ponte)` → `dialogue(seven-e-janeway)`. Estabelecer o canal de infiltração.
2. **Floresta de Unimatrix Zero.** `visit(floresta)` → `dialogue(axum)`. Conhecer os resistentes.
3. **Refúgio virtual.** `visit(refúgio)` → `choice(prioridade-da-rede)`. Preservar contatos ou transmitir mais cedo.
4. **Enfermaria da Voyager.** `visit(enfermaria)` → `interact(preparar-extração)`. Preparar o retorno da equipe.
5. **Galeria de assimilação do cubo tático.** `visit(galeria)` → `scan(interface-física)`. Relacionar controles físicos e avatares.
6. **Núcleo de transmissão Borg.** `visit(núcleo)` → `interact(emitir-sinal-de-autonomia)`.
7. **Arena de ruptura do Coletivo.** `battle(defesas-de-sincronização)`. Proteger a retirada enquanto o refúgio virtual é encerrado.

**Clímax e recompensa.** A resistência sobrevive fora do refúgio. A escolha define os contatos posteriores. Liberar proteção contra assimilação e registrar `resistência_borg_ativa`.

### M14 · O significado de um lar

*Workforce I–II e Homestead · Temporada 7.*

1. **Usina de Quarra.** `visit(usina)` → `interact(turno-de-trabalho)`. Jogar sob a identidade e os comandos temporários de Janeway.
2. **Bairro residencial de Quarra.** `visit(bairro)` → `dialogue(jaffen-e-chakotay)`. Confrontar o vínculo de Janeway com as contradições trazidas por Chakotay.
3. **Clínica de recondicionamento.** `visit(clínica)` → `scan(registro-de-memórias)` → `collect(prova-de-adulteração)`.
4. **Arena de evacuação de Quarra.** `battle(segurança-da-usina)` → `interact(extrair-a-tripulação)`. Devolver o equipamento e os comandos habituais.
5. **Refeitório da Voyager.** `visit(refeitório)` → `dialogue(neelix)`. Receber o pedido de ajuda Talaxiano.
6. **Colônia Talaxiana no asteroide.** `visit(colônia)` → `dialogue(dexa-e-colonos)` → `choice(prioridade-dos-escudos)`.
7. **Arena de defesa da colônia.** `battle(força-de-expulsão)`. Proteger o setor exposto pela configuração.
8. **Sala de transporte.** `visit(transporte)` → `dialogue(despedida-de-neelix)`. Registrar a mensagem para o diário.

**Clímax e recompensa.** Resgatar a tripulação e proteger a colônia. Neelix vira contato de apoio e deixa de estar disponível para a equipe. Liberar o preparo final e registrar `neelix_permaneceu_na_colônia`.

### M15 · Endgame — O retorno à Terra

*Endgame I–II · Temporada 7.* A travessia encerra o arco canônico. A chegada em terra firme e os reencontros são o epílogo original. [Guia da sétima temporada](https://www.paramountplus.com/shows/star_trek_voyager/episodes/) · [Retrospectiva oficial](https://www.startrek.com/news/55-moments-celebrating-55-years-of-star-trek)

1. **Memorial do futuro.** `visit(memorial)` → `dialogue(almirante-janeway)`. Apresentar o preço da viagem original.
2. **Ponte da Voyager, presente.** `visit(ponte)` → `dialogue(capitã-e-almirante)`. Deliberar sobre o atalho.
3. **Engenharia em preparação.** `visit(engenharia)` → `collect(módulos-futuros)` → `interact(instalar-proteções)`. Preparar blindagem e opções de combate.
4. **Astrometria.** `visit(astrometria)` → `scan(rotas-transwarp)` → `choice(plano-de-travessia)`. Priorizar proteção ou velocidade no túnel.
5. **Câmara da Rainha Borg.** `visit(câmara-da-rainha)` → `dialogue(almirante-e-rainha)`. Acompanhar a distração que abre a oportunidade.
6. **Arena do nó transwarp.** `battle(defesas-do-nó)`. Dividir ações entre blindagem e abertura do caminho.
7. **Corredor transwarp.** `visit(corredor)` → `interact(manobra-final)`. Aplicar a rota antes do fechamento.
8. **Ponte no Quadrante Alfa.** `visit(ponte-quadrante-alfa)` → `dialogue(frota-de-entrada)`. Confirmar a chegada.
9. **Terra, epílogo jogável.** `visit(terra)` → `dialogue(reencontros)` → `choice(último-registro)`. Visitar o memorial e ouvir reações às decisões anteriores.

**Clímax e recompensa.** A almirante sabota o Coletivo e a Voyager atravessa. Os diários e as relações vêm de toda a campanha. Liberar a galeria de registros e um save final de revisita. Registrar `voyager_regressou` e `campanha_concluída`.

## Produção e validação

- M01 e M02 ficam no catálogo jogável. M03–M15 formam o roteiro de produção. Cada capítulo posterior deve entregar pelo menos seis ambientes com ação própria. Um setor reaproveitado conta quando tem um objetivo ou uma situação de jogo específica no capítulo.
- Confirmar a passagem de um save de Caretaker concluído para o briefing de M02 na ponte. Testar o checkpoint depois do primeiro contato, as duas rotas de resgate, a derrota com nova tentativa e a passagem das escolhas para o save.
- Validar as pistas antes das travas e impedir que fechar um painel, errar uma leitura ou recolher a mesma evidência duplique progresso. Cronometrar M02 numa primeira partida para ajustar a duração sem inserir espera entre tarefas.
