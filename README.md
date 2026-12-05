# Star Trek: Voyager — The Long Journey Home

RPG narrativo em pixel art para navegador desktop. Em **Caretaker**, Janeway investiga a estação e segue o sinal da tripulação até Ocampa. Depois do relatório final, aceite o novo briefing na ponte para iniciar **A praga dos Vidiians**, com investigação na Enfermaria, dois encontros com os Vidiians e uma operação de resgate em Avery III.

## Executar localmente

Use Node.js 24 e npm.

```sh
npm ci
npm run dev
```

| Tecla | Ação |
| --- | --- |
| WASD ou setas | Mover Janeway |
| E | Interagir com o ponto próximo |
| Q | Escanear com o tricorder |
| Esc | Pausar ou fechar um painel |

A seta sobre o ponto ativo e o rumo no painel da missão ajudam a encontrar o próximo objetivo. **Diário** reúne as frequências e os circuitos registrados pelo tricorder. **Equipe** mostra HP, SP, nível, XP e kits médicos.

Em batalha, escolha um comando para cada oficial e execute a rodada. **Tactical Sweep** usa os dois turnos e consome 3 SP de cada oficial. Se a equipe for incapacitada, a tentativa seguinte começa com os recursos anteriores ao confronto.

### Salvamento

**Continuar** abre o arquivo válido mais recente. O jogo salva automaticamente nas transições de mapa, nos limites do combate e na conclusão da missão. No menu **Arquivos de missão**, você também pode usar três slots manuais e importar ou exportar arquivos JSON. O navegador guarda os arquivos em IndexedDB, por origem.

## Verificar e compilar

```sh
npm test
npm run build
npm run test:e2e
```

O último comando usa o Google Chrome instalado e a prévia do build do Vite. O `wrangler.jsonc` serve `dist/` como Cloudflare Static Assets. O [roteiro de validação da v0.1.0](docs/release-v0.1.0.md) explica como testar o fluxo local e conferir o deploy do GitHub.

## Conteúdo e arquitetura

- As regras da missão e do combate ficam em `src/domain/`. A sessão em `src/application/` mantém o progresso entre as cenas.
- Os objetivos jogáveis ficam em `src/content/m01-caretaker.json` e `src/content/missions/m02-phage.json`. Os mapas são editáveis no Tiled e ficam em `src/content/maps/`, com os tiles e sprites em `public/assets/`.
- O [roteiro dos 15 capítulos](docs/campaign.md) detalha os ambientes, objetivos e desfechos. A proposta inicial está em [docs/project.md](docs/project.md). A [conversa original](https://chatgpt.com/share/6b1459bb-ab80-83eb-babb-e0dc75eec0bb) documenta a proposta inicial.
