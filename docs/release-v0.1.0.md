# Voyager RPG · Validação da v0.1.0

A versão usa o build estático do Vite e o IndexedDB do navegador. O jogo local precisa de um servidor HTTP local e pode ser jogado sem acesso à internet. Saves ficam disponíveis na origem que os gravou. Use os arquivos JSON para transferir progresso entre a prévia local e o deploy.

## Verificações automatizadas

```sh
npm ci
npm test
npm run test:e2e -- tests/e2e/caretaker.spec.ts --workers=1
npm run test:e2e
npm exec -- wrangler deploy --dry-run
```

O Playwright usa o Google Chrome instalado. Para validar o jogo publicado após o push, apontar o runner para o deploy. Esse modo reutiliza a URL informada e dispensa a prévia local.

```sh
VOYAGER_E2E_URL=https://voyager-rpg.felipedsvit.workers.dev   npm exec -- playwright test --workers=1
```

## Primeira partida no Chrome

Usar um contexto novo e verificar 1024×600, 1280×720 e 1920×1080. Conferir zoom de 125%, teclado e preferência de movimento reduzido. O cenário usa escala inteira quando cabe a partir de 1×. Os painéis HTML têm escala de leitura própria.

| Etapa | Ação e aceite |
| --- | --- |
| Ponte, estação e superfície | Iniciar com Tuvok, reparar os controles, procurar as pistas da estação e encontrar Kes. A orientação indica o próximo passo caminhável. Errar a frequência deixa a pista no Diário e mantém o objetivo. |
| Cidade e relatório | Escanear o circuito médico, libertar a equipe, vencer os Kazon e voltar à ponte. Conferir que XP e kits são concedidos uma vez e que o novo briefing continua disponível. |
| Derrota e retry | Gastar um kit, provocar derrota e escolher **Tentar novamente**. Conferir HP, SP, kits, inimigos e rodada iniciais. Confirmar que os comandos ficam bloqueados durante a reprodução da rodada. |
| Reload | Recarregar após o checkpoint do resgate e depois de confirmar a gravação da vitória. Conferir a mesma posição, o objetivo correto e os recursos na equipe. Depois da vitória, conferir também o corredor livre. |
| Arquivos | Exportar um slot manual, importar em outro slot e comparar o estado carregado. Exercitar os erros de JSON inválido, versão futura e posição incompatível. Conferir que o destino continua intacto em caso de falha. |
| IndexedDB indisponível | Começar com abertura de banco bloqueada e exercitar o transporte. O cenário deve abrir. A falha de gravação aparece no status e o menu **Arquivos de missão** oferece **Exportar progresso atual**. |

Cronometrar três pessoas que ainda não jogaram Caretaker, da escolha **Nova partida** ao relatório, com leitura normal. Registrar o tempo por mapa, dúvidas, desvios involuntários e rodadas do combate. A meta é uma mediana de 20–30 minutos e vitória informada em 4–6 rodadas. Ajustar o conteúdo dentro das etapas existentes para preservar o índice dos saves v1. O tempo de uma suíte automatizada mede a execução técnica.

## Deploy e evolução

O [repositório GitHub](https://github.com/felipedsvit/voyager-rpg) está ligado, segundo a configuração informada pelo projeto, ao [Worker publicado](https://voyager-rpg.felipedsvit.workers.dev/). O push na `main` aciona a publicação. O Wrangler usa `dist` para servir os arquivos como Static Assets. Após publicar, conferir no Chrome o nome do bundle apontado pelo HTML e rodar a suíte contra a URL publicada.

| Etapa | Entrega |
| --- | --- |
| v0.1.0 | Static Assets e a distribuição local completa. O build local usa os mesmos arquivos do deploy. |
| Capítulos sob demanda | Import dinâmico e manifesto em `/chapters/<id>/manifest.json`, com compatibilidade e arquivos com hash. Se a reabertura offline do site publicado entrar no escopo, guardar o shell e capítulos completos via Service Worker e aplicar atualizações em checkpoints. |
| R2 Standard | Adotar quando mídia chegar perto do limite de Static Assets ou precisar ser publicada separadamente. Servir mídia pública via domínio dedicado, em paths versionados. Usar binding `CHAPTERS` quando um Worker tiver de validar o acesso. |
| Worker e D1 | Quando houver um serviço, preservar os assets e adicionar `run_worker_first: ["/api/*"]`. Usar `METRICS` para telemetria opt-in e `PLAYER_DATA` apenas se houver sync autenticado. O cliente continua gravando localmente. Conflitos de sincronização usam revisão e aprovação explícita de substituição. |

A arte posterior pode acrescentar retratos originais e testar luzes seletivas na estação com fallback por paleta. Os serviços remotos têm ambientes de teste e produção separados. Conferir uso de operações e storage antes de ativar novas dependências. [Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Roteamento](https://developers.cloudflare.com/workers/static-assets/binding/) · [R2](https://developers.cloudflare.com/r2/pricing/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/)
