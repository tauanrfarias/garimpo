# Operação comercial em simulação

## Usar o painel

Execute npm run dev no projeto e entre no menu Comercial (/comercial). A preparação do banco adiciona DeployPrevia, SessaoComercial e Previa.aprovadoHash. Faça backup antes de aplicar em produção. Os testes desta entrega usaram um SQLite separado.

Na conversa da RG Campinas, responda “Sim”, “Quanto custa?”, “Não quero mensalidade”, “Consigo desconto?” e “Quero falar com Antonio”. O histórico e a memória de preços ficam na sessão de teste do operador. Reiniciar limpa esse ensaio. A transferência suspende respostas. Nenhuma venda é lançada. O botão de emergência grava comercial:stop. Os adaptadores legados de texto e áudio estão bloqueados inclusive para operadores. Não há reativação de envio nesta versão.

## Publicação

A versão anterior publicava o HTML do gerador imediatamente e utilizava um alias truncado. O pacote agora passa por revisão, identificação do conteúdo, aprovação humana e registro versionado. O envio direto existente usa um branch derivado do ID da prévia e guarda o endereço do deployment. A central exibe apenas o endereço validado ainda vigente. A simulação usa .invalid e preserva o link público real.

Para o gerador, abra Revisar localmente. Para Astro, gere o dist de produção no projeto de origem. Para site estático, prepare uma pasta exclusiva de distribuição. Vincule GARIMPO_ESTATICO_ID ao ID interno da prévia e GARIMPO_DIST_SITE ao diretório final no servidor. Esse vínculo atende uma prévia externa por processo. Revise o próprio dist localmente, pois o botão local abre o modelo interno. Confira imagens, links, formulários, textos, licença de fontes, telas estreitas e ausência de dados privados em HTML, scripts e metadados. O filtro automático não substitui essa revisão.

Em Comercial, aprove a qualidade. A opção “Publicar sozinho cada prévia nova” de Conexões → Publicação passa a agir na aprovação. Sem ela, use Publicar. Alterações exigem nova aprovação. Renovar estende a data no banco. Retirar em simulação afeta apenas registros simulados. Remoção remota e expiração automática ainda exigem verificação operacional. Os endereços legados e a rota local /p não devem ser usados para conteúdo confidencial.

## Antes de produção

- Manter GARIMPO_MODO ausente ou SIMULATION. SUPERVISED e AUTONOMOUS habilitam o caminho remoto de Pages e ainda não habilitam WhatsApp. Não alterar enquanto houver pendências.
- Configurar Account ID, token Pages Edit e projeto previamente protegido no Cloudflare Access. Proteger também aliases e URLs de deployments. Autorizar somente destinatários previstos e a identidade técnica. Guardar CF_ACCESS_ID e CF_ACCESS_SECRET no ambiente e definir CF_ACCESS_CONFIRMADO com o projeto revisado. A confirmação é manual. O teste pós-upload verifica bloqueio anônimo e marcador autenticado, não garante isolamento de cada cliente por si só. Validar em ambiente autorizado, prever remoção de falhas, expiração e revalidação antes de cada envio.
- Seguir [WhatsApp](whatsapp.md). Validar consentimento por finalidade com evidência e revogação, bloqueios, limites, agendamento persistente e deduplicação transacional antes de conectar o transporte. Aprovar templates de apresentação e retorno. Testar emergência e transferência humana. No supervisionado exigir aprovação por mensagem. Só depois homologar autonomia.
- O roteiro local funciona sem Gemini. Antes de integrar, configurar a chave e o modelo em Conexões, limites de custo, cache, resumo e fallback. Não enviar histórico integral.
- Ainda faltam o vínculo automático das campanhas ao CRM, Kanban, indicadores financeiros e de descontos, onboarding e manutenção. Não usar simulações como receita.

## Reproduzir em PowerShell

Usar um arquivo de ensaio exclusivo para evitar misturar bases.

    $env:DATABASE_URL='file:./dados/sprint-local.db'
    node scripts/db.mjs
    node --conditions=react-server --import ./servicos/rastro/node_modules/tsx/dist/loader.mjs scripts/simular-rg.ts
    npm.cmd test
    npm.cmd run typecheck

O ensaio gera uma prévia sem telefone, bloqueia o deploy sem aprovação, prepara os arquivos RG, registra a URL fictícia, negocia, simula a retomada humana e retira a versão. A retomada é uma chamada direta do teste. A autorização de canal ainda não integra o ensaio.

## Módulos

- src/lib/cloudflare-pages.ts, previas.ts e comercial/pacote.ts gerenciam publicação e revisão.
- src/lib/comercial/sales.ts, sales-negociacao.ts e pipeline.ts contêm roteiro, preços e regras determinísticas.
- src/app/(painel)/comercial e layout.tsx integram a central. prisma/schema.base.prisma contém o armazenamento.
- src/app/api/whatsapp/meta/route.ts, src/lib/whatsapp e catalogo.ts tratam assinatura, status e bloqueios.
- package.json e scripts de testes cobrem os cenários locais.