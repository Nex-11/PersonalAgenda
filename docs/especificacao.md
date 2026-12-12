# Especificação — v1

## Objetivo

Substituir a agenda em papel do motorista por uma app no telemóvel que funcione como **folha de serviço** pessoal.
É para gestão interna do motorista: não há exportação nem entrega à empresa na v1.

## Utilizador

- Motorista de ~50 anos, à vontade com o telemóvel, que quer algo **fácil, rápido e mais prático que o papel**.
- Usa a app **durante o trabalho** (com pressa, no intervalo, às vezes sem rede na garagem).
- Por agora há um único utilizador, mas o sistema está preparado para vários.
- Usa um **iPhone** (app instalada no ecrã principal a partir do Safari).

Princípios de UX:
- Letra grande (19 px base), botões principais com pelo menos 56 px de altura, contraste alto.
- Registar um serviço em poucos toques; nunca obrigar a escrever horas quando o serviço começa agora.
- Nunca pedir login no dia a dia (só o desbloqueio por PIN ou Face ID ao fim de 5 minutos parado); nunca perder um registo; sincronização invisível.

## Aspeto visual

Moderno e minimalista, a seguir os padrões do iOS:
- Fundo cinzento claro, cartões brancos sem contorno (exceto nas Configurações), texto preto.
- Cores da app: azul escuro `#03203D` (principal), azul claro `#639CC5` (secundária, com texto escuro por cima) e vermelho `#EB2F33` (terciária, realces).
- Títulos grandes nas três tabs (Hoje, Agenda, Configurações); no formulário, título centrado e "‹ Voltar".
- Barra de tabs flutuante (em cápsula, com sombra), com ícone e nome; o ativo fica preenchido, sobre um destaque vermelho da altura da barra que desliza de uma tab para a outra.
- Deslizar o dedo para os lados também muda de tab (Hoje ↔ Agenda ↔ Configurações); nas pontas não faz nada.
- Os ecrãs deslizam ao mudar de tab (para o lado do destaque); os ecrãs interiores entram pela direita e saem por onde entraram. O conteúdo passa por baixo.
- Respeita a área segura do iPhone (indicador em baixo).
- Cada tipo de serviço tem a sua cor, no formulário e na lista do dia.

O back office usa o mesmo estilo (fundo claro, um só azul), sem os padrões específicos do iOS.

## Conceitos

| Conceito | Descrição |
|---|---|
| **Horário fixo** | Modelo semanal (por dia da semana), com um ou mais blocos de horas. O turno principal é ficar na garagem. Aparece sozinho em cada dia. |
| **Dia de folga** | Um dia concreto marcado como Folga, Férias, Baixa ou Outro. Esconde o turno desse dia. |
| **Serviço (evento)** | Algo que o motorista fez: tipo, início, fim, autocarro e notas. Só pode haver **um em curso** de cada vez. |
| **Autocarro** | Número de frota + matrícula (ambos obrigatórios e únicos). Escritos uma vez, depois escolhidos numa lista. Nas listas e etiquetas mostra-se só o nº de frota. |
| **Carreira / Colega** | Escritos uma vez na substituição, depois escolhidos numa lista. |

### Tipos de serviço (lista fixa na v1)

| Tipo | Campos além de início, fim e notas |
|---|---|
| Serviço de carreira | carreira, autocarro (opcional) |
| Substituição de motorista | carreira, colega substituído, autocarro |
| Troca de autocarro | autocarro que entrega, autocarro que recebe |
| Recolha de autocarro | autocarro, local (opcional) |
| Entrega de autocarro | autocarro, local (opcional) |
| Outro | autocarro (opcional) |

A lista será revista depois de o motorista usar a v1.

## Horas extra

Tempo dos serviços registados **fora dos blocos do horário fixo** (antes da entrada ou depois da saída).

- Em dia de folga (marcada ou sem blocos) todo o tempo de serviço é extra.
- Serviços sobrepostos não contam duas vezes; um serviço em curso conta até agora.
- O serviço pertence ao dia em que começa; turnos de noite e mudanças de hora são tidos em conta.
- Totais do dia, da semana (segunda a domingo) e do mês, só na Agenda. Só aparecem com horário definido.
- O cálculo usa o horário atual: mudar o horário recalcula também os dias passados.
- Só conta o que for registado como serviço.

## Ecrãs

### Login (só na primeira vez)
Teclado numérico grande, PIN de 4 dígitos. Entra sozinho ao 4.º dígito. Depois disso a sessão dura meses.

Passados **5 minutos sem usar a app**, pede o PIN ou o Face ID (também ao reabrir). Depois de um PIN certo a app pergunta se queres usar o **Face ID**; se sim, é pedido logo e há uma tecla «Face ID» no teclado do PIN. O Face ID é opcional.

### Hoje
- Data e indicador discreto de sincronização ("Guardado", "2 por enviar" ou "Sem rede · 2 por enviar").
- Cartão do turno do dia (ou folga).
- Se houver serviço em curso: cartão escuro com o tipo, a hora de início, o tempo decorrido em grande (com segundos), o autocarro, e os botões **Terminar serviço** e "Editar / notas".
- Senão: botão grande **Começar serviço**, fixo no fundo, logo acima da barra de tabs (ao alcance do polegar).
- Lista dos serviços de hoje, com as horas à esquerda (tocar para editar).

### Começar / registar / editar serviço
1. Escolher o tipo (6 opções grandes, cada uma com a sua cor).
2. Aparecem só os campos desse tipo. Listas com pesquisa; se não existir, "+ Adicionar".
3. Ao começar agora, a hora é gravada automaticamente; ao registar um serviço passado, escrevem-se as horas (fim antes do início = passou da meia-noite).
4. Nas horas bastam os algarismos: a app põe os ":" ("1430" fica "14:30"; "730" fica "07:30"). O teclado numérico do iPhone não tem ":".
5. Notas livres.
6. O botão "Começar" ou "Guardar" fica sempre visível no fundo do ecrã.
7. Começar um serviço com outro em curso pergunta se deve terminar o anterior.
8. Não há serviços sobrepostos: ao começar, registar ou editar, a app recusa horas que choquem com outro serviço e diz qual. Um pode começar à hora em que outro acaba.

### Agenda
Navegação dia a dia (‹ ›, "Hoje"). Tocar na data abre um calendário do mês para saltar para qualquer dia (e, no título, para outro mês ou ano); um ponto marca dias com serviços, fundo laranja claro as folgas. Mostra turno, serviços do dia, permite marcar/desmarcar folga e registar serviços nesse dia. Pode editar e apagar qualquer serviço do passado (com confirmação).

Os avisos e as confirmações aparecem numa janela da própria app (nunca os do browser), com botões grandes.

### Configurações
Grelha de cartões quadrados com contorno, cada um a abrir um ecrã próprio com "‹ Voltar":

- **Horas**: análise por semana, mês ou ano, com total trabalhado, horas normais e horas extra, num gráfico de barras empilhadas (toca numa barra para o detalhe). Horas normais = turno do horário já cumprido, sem folgas, contado desde o primeiro registo na app; aplica o horário atual também a esses dias passados.
- **Serviços**: criar, editar e remover tipos de serviço (nome e que campos pede). Os de origem também se podem alterar ou remover; os registos antigos mantêm o nome.
- **Temas**: escolher um tema de cores predefinido (lista em `components/themes.ts`; oito temas; numa principal clara, ela é o fundo e a secundária faz os botões); fica guardado neste telemóvel.
- **Horários**: horário semanal (blocos por dia).
- **Autocarros**: lista (ordenada por nº de frota), adicionar, editar e apagar, com pesquisa quando há mais de 5.
- **Colegas** e **Carreiras**: adicionar e apagar (nomes repetidos não são aceites).
- **Conta**: estado da sincronização, "Sincronizar agora", ativar/desativar o Face ID, terminar sessão.

## Back office (/admin)

- Login com utilizador e palavra-passe de administrador (definidos no `.env`).
- **Utilizadores**: criar (nome + PIN), mudar PIN, ativar/desativar, ver última sincronização.
- **Sincronizações**: histórico de envios/receções com erros.
- **Notificações**: falhas de sincronização e resumo diário, com contador de não lidas. Os mesmos alertas também vão por email.

## Fora da v1
Ver [backlog.md](backlog.md): exportação, tipos configuráveis, app nativa, etc.
