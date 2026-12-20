# Card Game — protótipo digital

Base jogável de um card game de turnos, feita com HTML, CSS e JavaScript puro.

## Como executar

Abra `index.html` em um navegador moderno. Não há instalação, dependências ou servidor necessários.

O protótipo funciona em modo local para dois jogadores no mesmo dispositivo (hotseat). As mãos ficam ocultas para o jogador que não está na vez.

## Regras implementadas

- Dois jogadores, cada um começa com 20 cartas na mão. Não existe compra de cartas.
- A derrota acontece quando um jogador fica sem cartas na mão e sem cartas no campo. O cemitério não conta.
- Cada turno oferece duas ações. Posicionar cartas selecionadas em uma ou mais posições da mesma categoria custa uma ação.
- O campo possui cinco posições frontais, cinco posições traseiras e cinco posições de armadilha.
- Cartas de combate podem atacar; cartas de suporte têm defesa, mas não atacam.
- A fileira frontal precisa ser esvaziada antes que a fileira traseira possa ser atacada.
- Armadilhas interceptam ataques e sofrem o dano. Ao serem atingidas, também executam seu efeito.
- Um ataque reduz a defesa do alvo pelo valor de ataque. Não há contra-ataque automático.
- Cada carta de combate pode atacar no máximo uma vez por turno.
- Não é possível atacar durante a primeira rodada.
- Equipamentos são anexados a cartas de combate; feitiços são resolvidos e enviados ao cemitério.

## Controles

1. Selecione uma ou mais cartas da mão.
2. Use **Posicionar cartas** ou **Armar armadilhas** e escolha os espaços vazios do campo.
3. Selecione uma carta de combate no campo e use **Atacar**; depois escolha um alvo válido.
4. Para equipamento ou feitiço, selecione a carta na mão e use **Usar carta**; depois selecione o alvo indicado.
5. Uma ação pode ser consumida sem jogar uma carta usando **Passar ação**. O turno só pode terminar quando as duas ações tiverem sido gastas.

## Estrutura

- `index.html`: interface.
- `styles.css`: identidade visual e layout responsivo.
- `game.js`: dados das cartas, estado da partida, regras e interação.

## Limites desta versão

Esta é uma primeira base funcional, não uma versão online. Não há contas, matchmaking, multiplayer pela internet, editor de cartas, construção de baralhos ou persistência de partidas. Os baralhos iniciais e alguns efeitos são dados de demonstração e podem ser alterados.

Algumas regras ainda não especificadas foram tratadas como decisões provisórias para permitir testar uma partida completa. Elas estão destacadas neste documento e devem ser confirmadas antes de consolidar o regulamento.
