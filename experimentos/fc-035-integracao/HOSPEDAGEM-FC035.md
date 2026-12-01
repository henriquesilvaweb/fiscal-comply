# FC-035 | Plano de hospedagem e decisão técnica

Atualizado em 01/12/2026. **Nenhuma hospedagem de cálculo em produção foi contratada ou ativada.**

## Objetivo
Permitir que dona Ana teste operações próprias, com resultados calculados pelos motores de código aberto da Receita Federal. A Netlify hoje oferece apenas prévia estática, com exemplos; não executa os motores Java. Não apresentar dados inventados como resultados.

## Infraestrutura real
- Motor de regime regular: Java 25, SQLite local, API privada na porta 8080.
- Motor do Simples Nacional: Java 25, SQLite local, API privada na porta 8082.
- Gateway: Node.js, acesso controlado, HTTPS, limite de requisições, validação e logs sem payload; o gateway existente é para *localhost* e não é adequado para exposição direta.
- Interface: permanece na Netlify, idealmente em endereço de testes protegido até homologação.
- Atualizar periodicamente a versão do código, tabelas legais e evidências, sempre rodando casos oficiais novamente.

## Opções gratuitas estudadas
1. **Render Free** (https://render.com/docs/free): 512 MiB, cota compartilhada de horas e desligamento por inatividade. O serviço é experimental, não apropriado para garantir disponibilidade. Uma única instância teria de comportar os dois motores ou seriam necessárias duas instâncias/cotas.
2. **Koyeb Free** (https://www.koyeb.com/docs/faqs/pricing): uma instância de 512 MiB, 0,1 vCPU e 2 GiB SSD. Serviço suspende após inatividade, pode exigir cartão de crédito para cadastro. Não se assume autorização para cadastrá-lo.
3. **GitHub Actions**: suficiente para executar cálculos de teste por CI, mas os serviços encerram ao terminar o job. Não é API de uso contínuo nem deve ser usado como endpoint público.
4. **Netlify Functions**: Node/Go; não substituem os motores Java do projeto oficial. Servem somente como possível proxy para um serviço Java autorizado e seguro.

**Não afirmar que 512 MiB são suficientes.** Medição adicionada em `experimentos/fc-035-integracao/measure-resources.py` e à execução de CI em `.github/workflows/fc035-e2e.yml`. Essa coleta mede RSS em runner maior, portanto o resultado não certifica que o container sobreviverá ao limite de 512 MiB. Antes de hospedagem, exigir um teste com limite real de memória.

## Critérios de avanço
1. Revalidar testes oficiais Java 25 com a revisão atual do repositório, usando Maven instalado no runner quando o Maven Wrapper não estiver completo.
2. Medir memória, CPU, tempo de resposta e tempo de inicialização dos dois motores simultâneos.
3. Testar o cenário real sob teto de 512 MiB ou concluir que a oferta gratuita não comporta o serviço.
4. Desenvolver proxy seguro e configurar controle de acesso sem exposição de dados de contribuintes.
5. Testar com casos fictícios e revisão contábil de Ana e José Carlos.
6. Somente então contratar ou conectar serviço externo e publicar novos cálculos na prévia.

**Status atual:** etapa 1 e 2 em revalidação. A prévia pública continua em modo demonstrativo. Zero custos adicionais autorizados.

## Medição real de 01/12/2026
A execução https://github.com/henriquesilvaweb/fiscal-comply/actions/runs/46752982710 terminou com sucesso: 8 testes de contratos/gateway e 4 integrações reais, zero falhas, motores com HTTP 200. Medição após iniciar simultaneamente os dois motores via Maven: **RSS somada máxima de processos Java/Maven = 2500,8 MiB** (3 amostras), API regular: 21 ms, Simples: 5 ms, latências já com serviços aquecidos no runner. Memória disponível no runner: 12.622,9 MiB. Esse valor de RSS soma processos e pode contar bibliotecas/páginas compartilhadas duas vezes; inclui processos Maven e NÃO equivale à necessidade mínima de memória de duas aplicações Java otimizadas rodando via JAR. Portanto 512 MiB segue **não validado**. A prévia Netlify segue só demonstrativa, pois nenhum servidor Java público foi provisionado.

Próximo experimento exigido antes de escolher um plano gratuito: compilar JARs em CI, executar motores sem processos Maven e impor limite real de 512 MiB no container, com duas requisições de exemplo; executar também o gateway ou reservar memória suficiente para ele e medir tempos de inicialização/cold start. Não considerar resultados desse teste já obtidos.

## Teste de restrição real de 512 MiB concluído em 01/12/2026

Execução: https://github.com/henriquesilvaweb/fiscal-comply/actions/runs/46753357670

Os dois motores foram compilados como JARs, instalados em imagem Java 25 JRE, com heap máximo de 144 MiB por processo, limite de contêiner **512 MiB e 0,5 CPU**. Resultado: **NÃO PASSOU**. O Docker registrou `OOMKilled=true`, `container=exited`, sem resposta dos endpoints (regular_http=000, simples_http=000). Isso confirma que **esta configuração de duas JVMs não cabe no plano gratuito de 512 MiB**, mesmo sem wrappers Maven. Não prova que absolutamente nenhuma arquitetura otimizada caberia em 512 MiB; apenas reprova a arquitetura testada.

**Cuidado com status GitHub Actions: o workflow ficou verde porque a etapa de avaliação registra o resultado e sai com código 0, mesmo que a compatibilidade falhe. O resultado técnico da prova de memória é REPROVADO.** Não citar "sucesso" como aprovação de hospedagem. Evidência anexada no workflow com ID de artefato 15543881960.

Decisão técnica: não publicar a API Java no Render/Koyeb Free com as duas aplicações nesta configuração; não conectar a prévia Netlify a um backend que cai por falta de memória. Próximo passo viável: estudar plano com memória adicional ou otimizar arquitetura/rodar um regime por instância, medir novamente com limite real, aprovar qualquer contratação antes de prosseguir. A prévia de exemplos continua sem cálculo livre, e isto deve ser comunicado com transparência à dona Ana.
