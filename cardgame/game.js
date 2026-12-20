(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const SLOTS = 5;
  const ACTIONS_PER_TURN = 2;

  const CARD_TYPES = {
    combat: { label: "COMBATE", color: "#ff9a52", symbol: "⚔" },
    support: { label: "SUPORTE", color: "#63d6c4", symbol: "✧" },
    trap: { label: "ARMADILHA", color: "#ff7078", symbol: "⌁" },
    equipment: { label: "EQUIPAMENTO", color: "#f2c66d", symbol: "⬡" },
    magic: { label: "FEITIÇO", color: "#a78bfa", symbol: "✳" }
  };

  const CARD_LIBRARY = [
    { key: "guardiao", name: "Guardião de Ferro", type: "combat", atk: 3, def: 5, description: "Uma muralha viva. Equilíbrio entre ataque e defesa.", copies: 3 },
    { key: "lince", name: "Lince Sombrio", type: "combat", atk: 4, def: 3, description: "Ágil e preciso. Ideal para abrir caminho.", copies: 3 },
    { key: "colosso", name: "Colosso", type: "combat", atk: 2, def: 7, description: "Resiste a golpes pesados e protege o campo.", copies: 2 },
    { key: "duelista", name: "Duelista", type: "combat", atk: 5, def: 2, description: "Ataque elevado, mas pouca resistência.", copies: 2 },
    { key: "estandarte", name: "Estandarte", type: "support", atk: 0, def: 4, aura: 1, description: "Fortalece em +1 o ATK das cartas de combate aliadas.", copies: 1 },
    { key: "oraculo", name: "Oráculo", type: "support", atk: 0, def: 3, aura: 0, description: "Uma presença estratégica. Não pode atacar.", copies: 1 },
    { key: "espinhos", name: "Campo de Espinhos", type: "trap", atk: 0, def: 3, effect: "spikes", description: "Ao ser atingida, causa 2 de dano à carta atacante.", copies: 1 },
    { key: "nevoa", name: "Névoa Densa", type: "trap", atk: 0, def: 4, effect: "mist", description: "Ao ser atingida, reduz em 1 o ATK do atacante.", copies: 1 },
    { key: "runa", name: "Runa de Ruptura", type: "trap", atk: 0, def: 2, effect: "rune", description: "Ao ser atingida, causa 1 de dano adicional ao atacante.", copies: 1 },
    { key: "lamina", name: "Lâmina Rúnica", type: "equipment", atkBonus: 2, defBonus: 0, description: "Concede +2 ATK à carta equipada.", copies: 1 },
    { key: "placas", name: "Placas Reforçadas", type: "equipment", atkBonus: 0, defBonus: 3, description: "Concede +3 DEF à carta equipada.", copies: 1 },
    { key: "impacto", name: "Impacto Arcano", type: "magic", effect: "blast", description: "Causa 2 de dano a uma carta adversária.", copies: 1 },
    { key: "reparo", name: "Reparo", type: "magic", effect: "repair", description: "Recupera até 2 DEF de uma carta aliada.", copies: 1 },
    { key: "enfraquecer", name: "Enfraquecer", type: "magic", effect: "weaken", description: "Reduz em 2 o ATK de uma carta adversária.", copies: 1 }
  ];

  const state = {
    players: [null, createPlayer(1), createPlayer(2)],
    active: 1,
    round: 1,
    actions: ACTIONS_PER_TURN,
    hasAttacked: false,
    mode: null,
    selectedHand: [],
    selectedAttacker: null,
    selectedSpell: null,
    placedThisAction: false,
    winner: null
  };

  function createPlayer(id) {
    const deck = [];
    CARD_LIBRARY.forEach((template) => {
      for (let copy = 0; copy < template.copies; copy += 1) {
        deck.push({ ...template, id: `p${id}-${template.key}-${copy + 1}-${crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`, owner: id, maxDef: template.def });
      }
    });
    return {
      id,
      hand: deck,
      front: Array(SLOTS).fill(null),
      back: Array(SLOTS).fill(null),
      traps: Array(SLOTS).fill(null),
      graveyard: []
    };
  }

  function opponentOf(playerId) {
    return playerId === 1 ? 2 : 1;
  }

  function allUnits(player) {
    return [...player.front, ...player.back].filter(Boolean);
  }

  function fieldCardCount(player) {
    const units = allUnits(player);
    const traps = player.traps.filter(Boolean).length;
    const equipment = units.reduce((sum, unit) => sum + (unit.equipment ? 1 : 0), 0);
    return units.length + traps + equipment;
  }

  function remainingCards(player) {
    return player.hand.length + fieldCardCount(player);
  }

  function unitStats(card, player) {
    const aura = allUnits(player).reduce((sum, item) => sum + (item.type === "support" ? (item.aura || 0) : 0), 0);
    const equipAtk = card.equipment ? (card.equipment.atkBonus || 0) : 0;
    const equipDef = card.equipment ? (card.equipment.defBonus || 0) : 0;
    return {
      atk: Math.max(0, (card.atk || 0) + (card.atkPenalty || 0) + equipAtk + (card.type === "combat" ? aura : 0)),
      def: (card.def || 0) + (card.tempDef || 0) + equipDef
    };
  }

  function isCombat(card) {
    return card && card.type === "combat";
  }

  function isPlaceable(card) {
    return card && (card.type === "combat" || card.type === "support");
  }

  function canAttack(card, owner) {
    return isCombat(card) && !card.attacked && unitStats(card, owner).atk > 0;
  }

  function setStatus(message) {
    $("#status-message").textContent = message;
  }

  function spendAction(message) {
    state.actions -= 1;
    state.mode = null;
    state.selectedHand = [];
    state.selectedAttacker = null;
    state.selectedSpell = null;
    state.placedThisAction = false;
    setStatus(message);
    checkWinner();
    render();
  }

  function checkWinner() {
    const p1 = remainingCards(state.players[1]);
    const p2 = remainingCards(state.players[2]);
    if (p1 === 0 && p2 === 0) {
      state.winner = 0;
      return true;
    }
    if (p1 === 0) {
      state.winner = 2;
      return true;
    }
    if (p2 === 0) {
      state.winner = 1;
      return true;
    }
    return false;
  }

  function moveToGrave(player, card, includeEquipment = true) {
    if (!card) return;
    if (includeEquipment && card.equipment) {
      player.graveyard.push(card.equipment);
      card.equipment = null;
    }
    player.graveyard.push(card);
  }

  function removeUnitIfDestroyed(player, row, index) {
    const card = player[row][index];
    if (card && unitStats(card, player).def <= 0) {
      player[row][index] = null;
      moveToGrave(player, card);
      return true;
    }
    return false;
  }

  function getSelectedCards() {
    const player = state.players[state.active];
    return state.selectedHand.map((id) => player.hand.find((card) => card.id === id)).filter(Boolean);
  }

  function getSlotCard(player, row, index) {
    return player[row][index];
  }

  function playSelectedCards() {
    const cards = getSelectedCards();
    if (!cards.length) return setStatus("Selecione ao menos uma carta de combate ou suporte.");
    if (cards.some((card) => !isPlaceable(card))) return setStatus("Combate e suporte são posicionados no campo. Use as outras categorias com “Usar carta”.");
    state.mode = "place";
    state.placedThisAction = false;
    setStatus("Clique nos espaços vazios da sua linha frontal ou retaguarda. Cada carta selecionada ocupa um espaço.");
    render();
  }

  function armSelectedTraps() {
    const cards = getSelectedCards();
    if (!cards.length || cards.some((card) => card.type !== "trap")) {
      return setStatus("Selecione somente cartas de armadilha.");
    }
    state.mode = "trap";
    state.placedThisAction = false;
    setStatus("Clique nos espaços vazios da linha de armadilhas.");
    render();
  }

  function placeAt(row, index) {
    const player = state.players[state.active];
    const cards = getSelectedCards();
    const targetArray = player[row];
    if (!["front", "back", "traps"].includes(row) || targetArray[index]) return;
    const card = cards[0];
    if (!card) return setStatus("Todas as cartas selecionadas já foram posicionadas.");
    if (row === "traps" && card.type !== "trap") return setStatus("Somente armadilhas podem ocupar esta linha.");
    if (row !== "traps" && !isPlaceable(card)) return setStatus("Somente cartas de combate ou suporte podem ocupar este espaço.");
    targetArray[index] = card;
    state.placedThisAction = true;
    player.hand = player.hand.filter((item) => item.id !== card.id);
    state.selectedHand = state.selectedHand.filter((id) => id !== card.id);
    const remaining = getSelectedCards();
    if (remaining.length === 0) {
      spendAction(row === "traps" ? "Armadilhas posicionadas. Ação consumida." : "Cartas posicionadas. Ação consumida.");
    } else {
      setStatus(`${card.name} posicionada. Clique em outro espaço para a próxima carta selecionada (${remaining.length} restante(s)).`);
      render();
    }
  }

  function beginUseCard() {
    const cards = getSelectedCards();
    if (cards.length !== 1) return setStatus("Selecione exatamente uma carta para usar.");
    const card = cards[0];
    if (!["equipment", "magic"].includes(card.type)) {
      return setStatus("Selecione um equipamento ou feitiço para usar.");
    }
    state.selectedSpell = card.id;
    state.mode = card.type === "equipment" ? "equip" : "magic";
    setStatus(card.type === "equipment"
      ? "Clique em uma carta de combate aliada para anexar o equipamento."
      : "Selecione a carta indicada pelo efeito do feitiço.");
    render();
  }

  function resolveEquipment(row, index) {
    const player = state.players[state.active];
    const host = player[row][index];
    const card = player.hand.find((item) => item.id === state.selectedSpell);
    if (!host || !isCombat(host) || !card) return setStatus("Equipamentos só podem ser anexados a cartas de combate aliadas.");
    if (host.equipment) return setStatus("Esta carta já possui um equipamento.");
    host.equipment = card;
    player.hand = player.hand.filter((item) => item.id !== card.id);
    spendAction(`${card.name} equipado em ${host.name}.`);
  }

  function resolveMagic(ownerId, row, index) {
    const user = state.players[state.active];
    const targetOwner = state.players[ownerId];
    const card = user.hand.find((item) => item.id === state.selectedSpell);
    const target = targetOwner[row][index];
    if (!card || !target) return setStatus("Escolha um alvo válido para o feitiço.");
    if (card.effect === "blast" && ownerId === state.active) return setStatus("Impacto Arcano exige um alvo adversário.");
    if (card.effect === "repair" && ownerId !== state.active) return setStatus("Reparo exige um alvo aliado.");
    if (card.effect === "weaken" && ownerId === state.active) return setStatus("Enfraquecer exige um alvo adversário.");

    if (card.effect === "blast") {
      target.def -= 2;
      if (row === "traps") {
        if (target.def <= 0) {
          targetOwner.traps[index] = null;
          moveToGrave(targetOwner, target, false);
        }
      } else {
        removeUnitIfDestroyed(targetOwner, row, index);
      }
    } else if (card.effect === "repair") {
      const maximumDef = (target.maxDef ?? target.def) + (target.equipment?.defBonus || 0);
      target.def = Math.min(maximumDef, target.def + 2);
    } else if (card.effect === "weaken") {
      target.atkPenalty = (target.atkPenalty || 0) - 2;
    }

    user.hand = user.hand.filter((item) => item.id !== card.id);
    moveToGrave(user, card, false);
    spendAction(`${card.name} resolvido.`);
  }

  function beginAttack() {
    const player = state.players[state.active];
    const card = state.selectedAttacker;
    if (!card || !canAttack(card, player)) return setStatus("Selecione uma carta de combate pronta para atacar.");
    if (state.round === 1) return setStatus("Ataques não são permitidos na primeira rodada.");
    if (state.hasAttacked) return setStatus("Você já realizou um ataque neste turno.");
    state.mode = "attack";
    setStatus("Escolha uma carta adversária. A armadilha na mesma posição interceptará o ataque, caso exista.");
    render();
  }

  function legalEnemyTargets() {
    const enemy = state.players[opponentOf(state.active)];
    const frontCards = enemy.front.map((card, i) => card ? i : -1).filter((i) => i >= 0);
    const row = frontCards.length ? "front" : "back";
    return enemy[row].map((card, index) => card ? { row, index, card } : null).filter(Boolean);
  }

  function applyAttack(ownerId, row, index) {
    const attackerOwner = state.players[state.active];
    const defenderOwner = state.players[ownerId];
    const attacker = state.selectedAttacker;
    if (!attacker || !canAttack(attacker, attackerOwner)) return setStatus("Atacante inválido.");
    const targets = legalEnemyTargets();
    if (!targets.some((target) => target.row === row && target.index === index)) {
      return setStatus("A linha frontal precisa ser esvaziada antes de atacar a retaguarda.");
    }

    const trap = defenderOwner.traps[index];
    const damage = unitStats(attacker, attackerOwner).atk;
    state.hasAttacked = true;
    attacker.attacked = true;

    if (trap) {
      trap.def -= damage;
      let effectText = `${trap.name} interceptou o ataque e sofreu ${damage} de dano.`;
      if (trap.effect === "spikes" || trap.effect === "rune") {
        const reflected = trap.effect === "spikes" ? 2 : 1;
        attacker.def -= reflected;
        effectText += ` ${attacker.name} sofreu ${reflected} de dano pelo efeito da armadilha.`;
      } else if (trap.effect === "mist") {
        attacker.atkPenalty = (attacker.atkPenalty || 0) - 1;
        effectText += " O ATK do atacante foi reduzido em 1.";
      }
      if (trap.def <= 0) {
        defenderOwner.traps[index] = null;
        moveToGrave(defenderOwner, trap, false);
        effectText += " A armadilha foi destruída.";
      }
      const attackerRow = findCardRow(attackerOwner, attacker);
      if (attackerRow) removeUnitIfDestroyed(attackerOwner, attackerRow.row, attackerRow.index);
      spendAction(effectText);
      return;
    }

    const target = defenderOwner[row][index];
    if (!target) return setStatus("Alvo não encontrado.");
    target.def -= damage;
    let message = `${attacker.name} causou ${damage} de dano a ${target.name}.`;
    if (target.def <= 0) {
      defenderOwner[row][index] = null;
      moveToGrave(defenderOwner, target);
      message += ` ${target.name} foi enviado ao cemitério.`;
    }
    const attackerRow = findCardRow(attackerOwner, attacker);
    if (attackerRow) removeUnitIfDestroyed(attackerOwner, attackerRow.row, attackerRow.index);
    spendAction(message);
  }

  function findCardRow(player, card) {
    for (const row of ["front", "back"]) {
      const index = player[row].indexOf(card);
      if (index >= 0) return { row, index };
    }
    return null;
  }

  function handleSlotClick(ownerId, row, index) {
    const isActive = ownerId === state.active;
    if (state.mode === "place" && isActive) return placeAt(row, index);
    if (state.mode === "trap" && isActive && row === "traps") return placeAt(row, index);
    if (state.mode === "equip" && isActive && ["front", "back"].includes(row)) return resolveEquipment(row, index);
    if (state.mode === "magic" && ["front", "back", "traps"].includes(row)) return resolveMagic(ownerId, row, index);
    if (state.mode === "attack" && !isActive && ["front", "back"].includes(row)) return applyAttack(ownerId, row, index);
    if (!state.mode && isActive && ["front", "back"].includes(row)) {
      const card = state.players[state.active][row][index];
      state.selectedAttacker = card && isCombat(card) ? card : null;
      setStatus(state.selectedAttacker
        ? `${card.name} selecionada. Pressione “Atacar” para escolher um alvo.`
        : "Selecione uma carta de combate para atacar.");
      render();
    }
  }

  function endTurn() {
    if (state.actions > 0) return setStatus("Você ainda possui ações disponíveis. Gaste as duas antes de finalizar o turno.");
    state.active = opponentOf(state.active);
    if (state.active === 1) state.round += 1;
    state.actions = ACTIONS_PER_TURN;
    state.hasAttacked = false;
    state.mode = null;
    state.selectedHand = [];
    state.selectedAttacker = null;
    state.selectedSpell = null;
    allUnits(state.players[state.active]).forEach((card) => { card.attacked = false; });
    setStatus(`Turno do Jogador ${state.active}. Você tem duas ações.`);
    render();
  }

  function passAction() {
    if (state.actions <= 0) return;
    spendAction("Ação passada. Você ainda pode usar as ações restantes ou finalizar o turno.");
  }

  function renderCard(card, compact = false, selected = false) {
    const type = CARD_TYPES[card.type];
    const wrapper = document.createElement(compact ? "div" : "button");
    if (!compact) wrapper.type = "button";
    wrapper.className = compact ? "mini-card" : "card";
    wrapper.style.setProperty("--card-accent", type.color);
    if (!compact && selected) wrapper.classList.add("selected");

    if (compact) {
      const typeLine = document.createElement("span");
      typeLine.className = "mini-type";
      typeLine.textContent = type.label;
      const name = document.createElement("strong");
      name.textContent = card.name;
      const stats = document.createElement("span");
      stats.className = "mini-stats";
      if (card.type === "combat" || card.type === "support" || card.type === "trap") {
        const atk = document.createElement("span");
        atk.innerHTML = `ATK <b>${card.type === "combat" ? card.atk : "—"}</b>`;
        const def = document.createElement("span");
        def.innerHTML = `DEF <b>${card.def}</b>`;
        stats.append(atk, def);
      } else {
        stats.textContent = card.type === "equipment" ? `ATK +${card.atkBonus || 0} · DEF +${card.defBonus || 0}` : "EFEITO";
      }
      wrapper.append(typeLine, name, stats);
      if (card.attacked) {
        const tag = document.createElement("span");
        tag.className = "mini-tag";
        tag.textContent = "✓";
        wrapper.append(tag);
      }
      return wrapper;
    }

    const art = document.createElement("div");
    art.className = "card-art";
    const symbol = document.createElement("span");
    symbol.className = "card-symbol";
    symbol.textContent = type.symbol;
    art.append(symbol);

    const topline = document.createElement("div");
    topline.className = "card-topline";
    const category = document.createElement("span");
    category.className = "category";
    category.textContent = type.label;
    const cost = document.createElement("span");
    cost.className = "card-cost";
    cost.textContent = "AÇÃO";
    topline.append(category, cost);

    const title = document.createElement("h3");
    title.textContent = card.name;
    const description = document.createElement("p");
    description.className = "card-description";
    description.textContent = card.description;
    const bottom = document.createElement("div");
    bottom.className = "card-bottom";
    if (["combat", "support", "trap"].includes(card.type)) {
      bottom.innerHTML = `<span>ATK <b>${card.type === "combat" ? card.atk : "—"}</b></span><span>DEF <b>${card.def}</b></span>`;
    } else if (card.type === "equipment") {
      bottom.innerHTML = `<span>ATK <b>+${card.atkBonus || 0}</b></span><span>DEF <b>+${card.defBonus || 0}</b></span>`;
    } else {
      bottom.innerHTML = "<span>EFEITO</span><span>INSTANTÂNEO</span>";
    }
    wrapper.append(art, topline, title, description, bottom);
    return wrapper;
  }

  function renderSlots(containerId, ownerId, row, cards, className = "") {
    const container = $(`#${containerId}`);
    container.replaceChildren();
    cards.forEach((card, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = `slot ${className}`;
      slot.setAttribute("aria-label", card ? `${row}: ${card.name}` : `${row}: espaço vazio ${index + 1}`);
      if (!card) slot.classList.add("empty");

      const active = ownerId === state.active;
      const validMode =
        (state.mode === "place" && active && ["front", "back"].includes(row) && !card) ||
        (state.mode === "trap" && active && row === "traps" && !card) ||
        (state.mode === "equip" && active && ["front", "back"].includes(row) && isCombat(card) && !card.equipment) ||
        (state.mode === "magic" && ["front", "back", "traps"].includes(row) && !!card) ||
        (state.mode === "attack" && !active && ["front", "back"].includes(row) && !!card &&
          legalEnemyTargets().some((target) => target.row === row && target.index === index));
      if (validMode) slot.classList.add(state.mode === "attack" || state.mode === "magic" ? "targetable" : "interactive");
      if (active && state.selectedAttacker === card) slot.classList.add("selected-slot");
      if (card) slot.append(renderCard(card, true));
      if (card && card.equipment) {
        const marker = document.createElement("span");
        marker.className = "mini-tag";
        marker.textContent = "⬡";
        const mini = slot.querySelector(".mini-card");
        if (mini) mini.append(marker);
      }
      slot.addEventListener("click", () => handleSlotClick(ownerId, row, index));
      container.append(slot);
    });
  }

  function render() {
    const active = state.players[state.active];
    const opponent = state.players[opponentOf(state.active)];
    const $activeLabel = $(".own-heading .eyebrow");
    const $activeTitle = $(".own-heading h2");
    const $opponentLabel = $(".opponent-board .eyebrow");
    const $opponentTitle = $(".opponent-board h2");
    $activeLabel.textContent = "JOGADOR ATIVO";
    $activeTitle.textContent = `Jogador ${state.active}`;
    $opponentLabel.textContent = "ADVERSÁRIO";
    $opponentTitle.textContent = `Jogador ${opponent.id}`;

    $("#turn-label").textContent = `VEZ DO JOGADOR ${state.active}`;
    $("#round-label").textContent = `RODADA ${state.round}`;
    $("#actions-count").textContent = String(state.actions).padStart(2, "0");
    $("#action-dots").querySelectorAll("i").forEach((dot, index) => dot.classList.toggle("used", index >= state.actions));
    $("#round-hint").textContent = state.round === 1 ? "A primeira rodada não permite ataques." : "Ataques: uma vez por turno.";
    $("#player-hand-count").textContent = active.hand.length;
    $("#player-field-count").textContent = fieldCardCount(active);
    $("#player-grave-count").textContent = active.graveyard.length;
    $("#opponent-hand-count").textContent = opponent.hand.length;
    $("#opponent-field-count").textContent = fieldCardCount(opponent);
    $("#opponent-grave-count").textContent = opponent.graveyard.length;
    $("#selected-count").textContent = `${state.selectedHand.length} selecionada(s)`;

    renderSlots("player-front", active.id, "front", active.front, "unit-slot");
    renderSlots("player-back", active.id, "back", active.back, "unit-slot");
    renderSlots("player-traps", active.id, "traps", active.traps, "trap-slot");
    renderSlots("opponent-front", opponent.id, "front", opponent.front, "unit-slot");
    renderSlots("opponent-back", opponent.id, "back", opponent.back, "unit-slot");
    renderSlots("opponent-traps", opponent.id, "traps", opponent.traps, "trap-slot");

    const hand = $("#player-hand");
    hand.replaceChildren();
    if (active.hand.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-hand";
      empty.textContent = "Sua mão está vazia. Se o campo também estiver vazio, você perde a partida.";
      hand.append(empty);
    } else {
      active.hand.forEach((card) => {
        const selected = state.selectedHand.includes(card.id);
        const element = renderCard(card, false, selected);
        element.setAttribute("aria-pressed", String(selected));
        element.addEventListener("click", () => {
          if (state.mode) {
            setStatus("Conclua ou cancele a ação atual antes de mudar sua seleção.");
            return;
          }
          state.selectedHand = selected
            ? state.selectedHand.filter((id) => id !== card.id)
            : [...state.selectedHand, card.id];
          render();
        });
        hand.append(element);
      });
    }

    const selectedCards = getSelectedCards();
    $("#play-cards").disabled = state.actions === 0 || state.mode !== null || selectedCards.length === 0 || selectedCards.some((card) => !isPlaceable(card));
    $("#set-traps").disabled = state.actions === 0 || state.mode !== null || selectedCards.length === 0 || selectedCards.some((card) => card.type !== "trap");
    $("#use-card").disabled = state.actions === 0 || state.mode !== null || selectedCards.length !== 1 || !["equipment", "magic"].includes(selectedCards[0]?.type);
    $("#attack").disabled = state.actions === 0 || state.mode !== null || state.round === 1 || state.hasAttacked || !canAttack(state.selectedAttacker, active);
    $("#pass-action").disabled = state.actions === 0 || state.mode !== null;
    $("#end-turn").disabled = state.actions !== 0 || state.winner !== null;
    document.querySelectorAll(".cancel-action").forEach((button) => button.remove());
    if (state.mode === "place" || state.mode === "trap" || state.mode === "equip" || state.mode === "magic" || state.mode === "attack") {
      const cancel = document.createElement("button");
      cancel.className = "action-button subtle-action cancel-action";
      cancel.type = "button";
      cancel.textContent = "Cancelar ação";
      cancel.addEventListener("click", () => {
        if (state.placedThisAction) {
          spendAction("Você cancelou o posicionamento após colocar cartas. A ação foi consumida.");
          return;
        }
        state.mode = null;
        state.selectedSpell = null;
        setStatus("Ação cancelada. Nenhuma ação foi consumida.");
        render();
      });
      $(".controls").prepend(cancel);
    }

    if (state.winner !== null) showResult();
  }

  function showResult() {
    $("#game-overlay").hidden = false;
    if (state.winner === 0) {
      $("#result-title").textContent = "Empate";
      $("#result-description").textContent = "Os dois jogadores ficaram sem cartas na mão e no campo ao mesmo tempo.";
    } else {
      $("#result-title").textContent = `Jogador ${state.winner} venceu`;
      $("#result-description").textContent = `O Jogador ${opponentOf(state.winner)} ficou sem cartas na mão e no campo. Cartas no cemitério não contam para a condição de derrota.`;
    }
  }

  function newGame() {
    state.players = [null, createPlayer(1), createPlayer(2)];
    state.active = 1;
    state.round = 1;
    state.actions = ACTIONS_PER_TURN;
    state.hasAttacked = false;
    state.mode = null;
    state.selectedHand = [];
    state.selectedAttacker = null;
    state.selectedSpell = null;
    state.placedThisAction = false;
    state.winner = null;
    $("#game-overlay").hidden = true;
    setStatus("Partida reiniciada. Jogador 1: selecione suas cartas.");
    render();
  }

  $("#play-cards").addEventListener("click", playSelectedCards);
  $("#set-traps").addEventListener("click", armSelectedTraps);
  $("#use-card").addEventListener("click", beginUseCard);
  $("#attack").addEventListener("click", beginAttack);
  $("#pass-action").addEventListener("click", passAction);
  $("#end-turn").addEventListener("click", endTurn);
  $("#new-game").addEventListener("click", () => {
    if (window.confirm("Reiniciar a partida? O progresso atual será perdido.")) newGame();
  });
  $("#play-again").addEventListener("click", newGame);

  render();
})();