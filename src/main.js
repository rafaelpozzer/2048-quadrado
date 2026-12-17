// Ponto de entrada: liga a lógica, as telas, os controles e o armazenamento.
//
// Telas (ver src/ui/screens.js): Início → Jogar → (Desafio diário) → Jogo,
// além de Configurações e Rankings.
//
// Fluxo de uma jogada:
//   tecla/swipe → handleDirection → applyMove (lógica pura) → novo estado
//   → salva → anima → atualiza placar e telas
// O estado só muda aqui, e é atualizado ANTES da animação. Por isso apertar
// teclas rápido nunca deixa o jogo inconsistente: a animação só "encena".
//
// Modos de jogo:
//   classic  jogo livre, grade 3×3 a 6×6 (escolhida antes; fixa na partida)
//   daily    desafio diário: mesmas peças para todos no dia, 4×4, uma
//            tentativa, com uma meta que sobe conforme o jogador completa
//   timed    3 minutos: 4×4; o relógio começa na 1ª jogada
// Cada modo (e cada tamanho do clássico) é uma "vaga" (slot) com seu próprio
// jogo salvo, recorde, estatísticas e rankings.

import './styles/variables.css';
import './styles/themes.css';
import './styles/main.css';

import {
  SUPPORTED_SIZES,
  applyMove,
  canPlay,
  canUndo,
  continuePlaying,
  createGameId,
  endByTime,
  isWinScreen,
  newGame,
  targetOf,
  undo,
} from './logic/game.js';
import {
  COMPETITIVE_SIZE,
  TIMED_DURATION_MS,
  dailyShareText,
  dateKey,
  formatTime,
  isValidDateKey,
  isValidRemainingTime,
  seedFromDateKey,
} from './logic/modes.js';
import { bestStreak, completedCount, currentStreak, targetForDate } from './logic/daily.js';
import { formatDuration, insertRanked } from './logic/rankings.js';
import { maxTile, recordGame, updateBestTile } from './logic/stats.js';
import { createRng, randomSeed } from './logic/random.js';
import { createBoard, createTileElement } from './ui/board.js';
import { createCalendar } from './ui/calendar.js';
import { createCountdown } from './ui/countdown.js';
import { createHowTo } from './ui/howTo.js';
import { createHud } from './ui/hud.js';
import { createOverlay } from './ui/overlay.js';
import { createRankingsView } from './ui/rankingsView.js';
import { createScreens } from './ui/screens.js';
import { createStopwatch } from './ui/stopwatch.js';
import { registerServiceWorker, setupInstallButton } from './pwa.js';
import { SLIDE_MS } from './ui/motion.js';
import { DEFAULT_THEME, applyTheme, isValidTheme, setupModeChoices, setupThemeChoices } from './ui/theme.js';
import { listenKeyboard } from './input/keyboard.js';
import { listenSwipe } from './input/touch.js';
import {
  loadBestScore,
  loadDailyHistory,
  loadGame,
  loadGameMode,
  loadGridSize,
  loadModePreference,
  loadRankings,
  loadStats,
  loadTheme,
  migrateOldSaves,
  saveBestScore,
  saveDailyHistory,
  saveGame,
  saveGameMode,
  saveGridSize,
  saveModePreference,
  saveRankings,
  saveStats,
  saveTheme,
} from './storage/storage.js';

migrateOldSaves();

const $ = (id) => document.getElementById(id);
const format = (n) => n.toLocaleString('pt-BR');
const today = () => dateKey(new Date());

// ------------------------ Configurações (tema e modo) ------------------------
const savedTheme = loadTheme();
const initialTheme = isValidTheme(savedTheme) ? savedTheme : DEFAULT_THEME;
applyTheme(initialTheme);
setupThemeChoices($('theme-choices'), initialTheme, (themeId) => {
  applyTheme(themeId);
  saveTheme(themeId);
});
setupModeChoices($('mode-choices'), loadModePreference(), saveModePreference);

// ------------------------------ Componentes ------------------------------
const boardElement = $('board');

const hud = createHud({
  score: $('score'),
  best: $('best'),
  time: $('time'),
  undoButton: $('undo'),
  newGameButton: $('new-game'),
  announcer: $('announcer'),
});

const overlay = createOverlay({
  overlay: $('overlay'),
  title: $('overlay-title'),
  text: $('overlay-text'),
  actions: $('overlay-actions'),
});

const countdown = createCountdown({
  onTick: (ms) => hud.setTime(ms),
  onEnd: handleTimeUp,
});

// Tempo de jogo da partida (ranking "mais rápido até 2048 / até a meta").
const stopwatch = createStopwatch();

const calendar = createCalendar({
  title: $('calendar-title'),
  grid: $('calendar-grid'),
  prev: $('calendar-prev'),
  next: $('calendar-next'),
});

const howTo = createHowTo({
  board: $('howto-board'),
  cells: $('howto-cells'),
  tiles: $('howto-tiles'),
  arrow: $('howto-arrow'),
  badge: $('howto-badge'),
  caption: $('howto-caption'),
  score: $('howto-score'),
  dots: $('howto-dots'),
  prev: $('howto-prev'),
  next: $('howto-next'),
  play: $('howto-play'),
});

const rankingsView = createRankingsView(
  { tabs: $('ranking-tabs'), sizes: $('ranking-sizes'), body: $('ranking-body') },
  rankingData,
);

// ------------------------------ Estado ------------------------------
let gameMode = null; // 'classic' | 'daily' | 'timed' (null = nenhum jogo aberto ainda)
let classicSize = loadGridSize(); // tamanho escolhido no clássico
let slot; // vaga atual: '3'...'6', 'daily' ou 'timed'
let rng; // gerador de peças da partida atual
let dailyDate; // data do desafio carregado ("AAAA-MM-DD")
let state; // partida atual
let bestScore; // recorde da vaga atual
let stats; // estatísticas da vaga atual
let rankings; // rankings da vaga atual

const board = createBoard({ board: boardElement, cells: $('cells'), tiles: $('tiles') }, classicSize);

// Timer que mostra a tela de vitória/derrota depois que as peças param.
let overlayTimer = null;

// Pausa: enquanto for true, as jogadas ficam bloqueadas e o tabuleiro coberto.
// resumeClocks lembra quais relógios estavam correndo, para voltarem juntos.
let paused = false;
let resumeClocks = { stopwatch: false, countdown: false };

// ------------------------------ Telas ------------------------------
const screens = createScreens((name) => {
  // Saiu da tela do jogo: os relógios param e o progresso fica salvo.
  if (name !== 'game' && gameMode !== null) pauseClocks();
  // A simulação do "Como jogar" só roda enquanto a tela está aberta.
  if (name === 'howto') howTo.start();
  else howTo.stop();

  if (name === 'play') renderPlayMenu();
  else if (name === 'daily') renderDailyScreen();
  else if (name === 'rankings') rankingsView.render(classicSize);
  else if (name === 'game') {
    // Recarregou a página já na tela do jogo: retoma o último modo jogado.
    if (gameMode === null) loadMode(loadGameMode());
    showGame();
  }
  return true;
});

/** Abre um modo de jogo (vindo do menu "Jogar" ou do Desafio diário). */
function startGame(mode, size) {
  if (mode === 'classic') {
    classicSize = size;
    saveGridSize(size);
  }
  saveGameMode(mode);
  loadMode(mode);
  screens.go('jogo');
}

function pauseClocks() {
  countdown.pause();
  stopwatch.pause();
  save();
}

// ------------------------------ Carregar ------------------------------
/** Dados extras salvos junto com a partida, conforme o modo. */
function modeExtras() {
  const extras = { elapsedMs: stopwatch.elapsed };
  if (gameMode === 'daily') Object.assign(extras, { date: dailyDate, rngCalls: rng.calls });
  if (gameMode === 'timed') extras.remainingMs = Math.round(countdown.remaining);
  return extras;
}

function save() {
  saveGame(slot, state, modeExtras());
}

/**
 * Carrega um modo: retoma a partida salva dele ou começa outra.
 * Não desenha nada; quem desenha é showGame().
 */
function loadMode(mode) {
  paused = false;
  countdown.pause();
  stopwatch.pause();
  gameMode = mode;
  const size = mode === 'classic' ? classicSize : COMPETITIVE_SIZE;
  slot = mode === 'classic' ? String(size) : mode;
  stats = loadStats(slot);
  rankings = loadRankings(slot);
  let saved = loadGame(slot, size);

  if (mode === 'daily') {
    saved = loadDaily(saved);
  } else {
    rng = createRng(randomSeed());
    state = saved?.state ?? newGame(rng, size).state;
    if (mode === 'timed') {
      countdown.set(saved && isValidRemainingTime(saved.remainingMs) ? saved.remainingMs : TIMED_DURATION_MS);
    }
  }
  const elapsed = saved?.elapsedMs;
  stopwatch.set(Number.isInteger(elapsed) && elapsed >= 0 ? elapsed : 0);

  // Jogos salvos antes das estatísticas não têm id: ganham um agora.
  if (!state.id) state = { ...state, id: createGameId(createRng(randomSeed())) };
  save(); // assim recarregar antes da 1ª jogada mantém as mesmas peças
  // O recorde nunca pode ser menor que a pontuação da partida retomada.
  bestScore = Math.max(loadBestScore(slot), state.score);
  stats = updateBestTile(stats, maxTile(state.grid));
}

/**
 * Desafio diário: se a partida salva é de hoje, continua dela (e o gerador
 * continua da mesma posição da sequência). Se é de outro dia, começa o de hoje.
 * @returns a partida salva que foi usada, ou null se começou outra
 */
function loadDaily(saved) {
  dailyDate = today();
  const seed = seedFromDateKey(dailyDate);

  const isToday = saved && isValidDateKey(saved.date) && saved.date === dailyDate;
  if (isToday && Number.isInteger(saved.rngCalls) && saved.rngCalls >= 0) {
    state = saved.state;
    rng = createRng(seed, saved.rngCalls);
    return saved;
  }
  // O desafio de um dia anterior ficou pela metade: conta como partida jogada.
  if (saved && saved.state.score > 0 && isValidDateKey(saved.date)) {
    recordResult(saved.state, saved.date);
  }
  const history = loadDailyHistory();
  const target = history[dailyDate]?.target ?? targetForDate(history, dailyDate, COMPETITIVE_SIZE);
  rng = createRng(seed);
  state = newGame(rng, COMPETITIVE_SIZE, { target }).state;
  return null;
}

// ------------------------------ Resultados ------------------------------
/**
 * Conta uma partida nas estatísticas e no ranking de pontos da vaga atual.
 * Seguro chamar mais de uma vez para a mesma partida (o id evita duplicar).
 */
function recordResult(game, date) {
  stats = recordGame(stats, { id: game.id, score: game.score, won: game.won });
  saveStats(slot, stats);
  const entry = { id: game.id, value: game.score, date };
  if (game.target !== undefined) entry.target = game.target;
  rankings = { ...rankings, scores: insertRanked(rankings.scores, entry, 'desc') };
  saveRankings(slot, rankings);
}

function recordCurrentGame() {
  recordResult(state, gameMode === 'daily' ? dailyDate : today());
}

/** Formou 2048 (ou a meta do dia) pela 1ª vez: entra no ranking de tempo. */
function recordGoalTime() {
  if (gameMode === 'timed') return; // no 3 minutos o que vale são os pontos
  const entry = { id: state.id, value: stopwatch.elapsed, date: gameMode === 'daily' ? dailyDate : today() };
  if (gameMode === 'daily') entry.target = targetOf(state);
  rankings = { ...rankings, times: insertRanked(rankings.times, entry, 'asc') };
  saveRankings(slot, rankings);
}

/** Atualiza o dia de hoje no histórico do desafio diário. */
function updateDailyHistory() {
  const history = loadDailyHistory();
  const old = history[dailyDate];
  const entry = { target: targetOf(state), score: state.score, completed: state.won };
  if (old?.timeMs !== undefined) entry.timeMs = old.timeMs;
  else if (state.won) entry.timeMs = stopwatch.elapsed;
  history[dailyDate] = entry;
  saveDailyHistory(history);
}

// ------------------------------ Ações ------------------------------
function startNewGame() {
  if (gameMode === 'daily') return; // uma tentativa por dia
  paused = false;
  // A partida abandonada conta se o jogador chegou a fazer pontos nela.
  if (state.score > 0) recordCurrentGame();
  const { state: fresh, spawned } = newGame(rng, state.size);
  state = fresh;
  stopwatch.set(0);
  if (gameMode === 'timed') countdown.set(TIMED_DURATION_MS);
  save();
  board.render(state.grid, { spawned }); // as 2 peças iniciais "surgem"
  refreshHud();
  refreshOverlay();
  hud.announce('Novo jogo iniciado.');
}

function handleDirection(direction) {
  if (screens.current !== 'game' || paused) return;
  const wasWon = state.won;
  const result = applyMove(state, direction, rng);
  if (!result.changed) return; // movimento inválido: nada acontece

  state = result.state;
  // Os relógios correm enquanto dá para jogar; param na vitória ou no fim.
  if (canPlay(state)) {
    stopwatch.start();
    if (gameMode === 'timed') countdown.start();
  } else {
    stopwatch.pause();
    countdown.pause();
  }
  if (!wasWon && state.won) recordGoalTime();
  if (gameMode === 'daily') updateDailyHistory();
  updateBestScore();
  save();

  stats = updateBestTile(stats, maxTile(state.grid));
  if (state.over) recordCurrentGame(); // a partida terminou
  else saveStats(slot, stats);

  board.animateMove(result, state.grid);
  hud.showScoreGain(result.points);
  refreshHud();

  // Espera as peças pararem antes de cobrir o tabuleiro com a tela de fim.
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(refreshOverlay, SLIDE_MS);

  // Só a última mensagem é lida; as de fim de jogo têm prioridade.
  if (isWinScreen(state)) hud.announce(`${winTitle()} Pontuação: ${state.score}.`);
  else if (state.over) hud.announce(`Fim de jogo. Pontuação final: ${state.score}.`);
  else if (result.points > 0) hud.announce(`Mais ${result.points}. Pontuação: ${state.score}.`);
}

/** O relógio do modo 3 minutos chegou a zero. */
function handleTimeUp() {
  if (gameMode !== 'timed' || state.over) return;
  state = endByTime(state);
  stopwatch.pause();
  save();
  recordCurrentGame();
  refreshHud();
  refreshOverlay();
  hud.announce(`Tempo esgotado! Pontuação final: ${state.score}.`);
}

function handleUndo() {
  if (screens.current !== 'game' || paused || gameMode !== 'classic' || !canUndo(state)) return;
  state = undo(state);
  save();
  board.render(state.grid);
  refreshHud();
  refreshOverlay();
  hud.announce(`Jogada desfeita. Pontuação: ${state.score}.`);
}

function handleContinue() {
  state = continuePlaying(state);
  save();
  refreshOverlay();
}

// ------------------------------ Pausa ------------------------------
/** Pausa (botão, Esc/P, ou o jogador saiu do app no meio da partida). */
function pauseGame() {
  if (screens.current !== 'game' || paused || !canPlay(state)) return;
  paused = true;
  resumeClocks = { stopwatch: stopwatch.running, countdown: countdown.running };
  pauseClocks();
  refreshHud();
  refreshOverlay();
  hud.announce('Jogo pausado.');
}

function resumeGame() {
  if (!paused) return;
  paused = false;
  // Os relógios que estavam correndo voltam a correr na hora.
  if (resumeClocks.stopwatch) stopwatch.start();
  if (resumeClocks.countdown) countdown.start();
  refreshHud();
  refreshOverlay();
  hud.announce('Jogo retomado.');
}

/** Esc / P: pausa ou, se já está pausado, continua. */
function togglePause() {
  if (paused) resumeGame();
  else pauseGame();
}

function exitGame() {
  paused = false; // ao voltar, a partida aparece normal; os relógios voltam na jogada
  screens.go(menuHash());
}

function updateBestScore() {
  if (state.score > bestScore) {
    bestScore = state.score;
    saveBestScore(slot, bestScore);
  }
}

/** Para onde o "‹ Menu" do jogo leva. */
function menuHash() {
  return gameMode === 'daily' ? 'diario' : 'jogar';
}

async function shareDailyResult() {
  const text = dailyShareText({
    date: dailyDate,
    score: state.score,
    bestTile: maxTile(state.grid),
    target: targetOf(state),
    completed: state.won,
  });
  const back = [{ label: 'Voltar', onClick: () => refreshOverlay(true) }];

  // Celular: abre o menu de compartilhar do sistema.
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // o jogador desistiu
    }
  }
  // Computador: copia para a área de transferência.
  try {
    await navigator.clipboard.writeText(text);
    hud.announce('Resultado copiado.');
    overlay.show('shared', { title: 'Resultado copiado!', text: 'Cole numa conversa para desafiar alguém.', buttons: back });
  } catch {
    // Cópia bloqueada pelo navegador: mostra o texto para copiar à mão.
    overlay.show('shared', { title: 'Seu resultado', text, buttons: back });
  }
}

// --------------------------- Tela do jogo ---------------------------
function showGame() {
  board.setSize(state.size);
  board.render(state.grid);
  refreshGameUi();
  refreshHud();
  refreshOverlay(true);
}

function shortDate(key) {
  const [, month, day] = key.split('-');
  return `${day}/${month}`;
}

/** Nome do modo, dica e controles que fazem sentido no modo atual. */
function refreshGameUi() {
  $('game-back').href = `#${menuHash()}`;
  hud.setTimeVisible(gameMode === 'timed');

  let name;
  let hint;
  if (gameMode === 'daily') {
    name = `Desafio de ${shortDate(dailyDate)} · meta ${format(targetOf(state))}`;
    hint = `Forme a peça ${format(targetOf(state))} para completar o desafio de hoje. Uma tentativa, sem desfazer.`;
  } else if (gameMode === 'timed') {
    name = '3 minutos';
    hint = 'Faça o máximo de pontos. O relógio começa na 1ª jogada.';
  } else {
    name = `Clássico · ${state.size}×${state.size}`;
    hint = 'Setas, W A S D ou deslize o dedo · Ctrl+Z desfaz';
  }
  $('game-mode').textContent = name;
  $('game-hint').textContent = hint;
}

function refreshHud() {
  hud.setScore(state.score);
  hud.setBest(bestScore);
  hud.setUndo({ visible: gameMode === 'classic', enabled: gameMode === 'classic' && canUndo(state) });
  hud.setNewGameEnabled(gameMode !== 'daily' && !paused);
  $('new-game').hidden = gameMode === 'daily';
  $('pause').disabled = paused || !canPlay(state);
  if (paused) $('undo').disabled = true;
}

function winTitle() {
  return gameMode === 'daily' ? 'Meta atingida!' : 'Você chegou a 2048!';
}

/**
 * Mostra ou esconde as telas por cima do tabuleiro, de acordo com o estado ATUAL.
 * @param force refaz a tela mesmo que seja a mesma (ex.: voltar de "copiado")
 */
function refreshOverlay(force = false) {
  clearTimeout(overlayTimer);
  if (force) overlay.hide();
  const key = `${slot}:${state.id}`;
  const points = `${format(state.score)} pontos`;
  const menu = { label: 'Menu', onClick: () => screens.go(menuHash()) };

  if (paused) {
    const buttons = [{ label: 'Continuar', onClick: resumeGame }];
    let text;
    if (gameMode === 'daily') {
      text = 'No desafio diário não dá para reiniciar: é uma tentativa por dia.';
    } else {
      buttons.push({ label: 'Reiniciar', onClick: startNewGame });
      if (gameMode === 'timed') text = `Tempo restante: ${formatTime(countdown.remaining)}`;
    }
    buttons.push({ label: 'Sair', onClick: exitGame });
    overlay.show(`${key}:paused`, { title: 'Pausado', text, buttons, solid: true });
  } else if (isWinScreen(state)) {
    const buttons = [{ label: 'Continuar jogando', onClick: handleContinue }];
    let text;
    if (gameMode === 'daily') {
      text = `Desafio de hoje completo em ${formatDuration(stopwatch.elapsed)}. Continue para fazer mais pontos.`;
      buttons.push({ label: 'Ver calendário', onClick: () => screens.go('diario') });
    } else {
      buttons.push({ label: 'Novo jogo', onClick: startNewGame });
    }
    overlay.show(`${key}:win`, { title: winTitle(), text, buttons });
  } else if (state.over && gameMode === 'daily') {
    overlay.show(`${key}:daily-over`, {
      title: state.won ? 'Desafio concluído!' : 'Não foi dessa vez',
      text: state.won
        ? `Você fez ${points}. Volte amanhã para o próximo.`
        : `A meta era ${format(targetOf(state))}. Você fez ${points}. Amanhã tem outro.`,
      buttons: [
        { label: 'Compartilhar resultado', onClick: shareDailyResult },
        { label: 'Ver calendário', onClick: () => screens.go('diario') },
      ],
    });
  } else if (state.over && gameMode === 'timed') {
    overlay.show(`${key}:timed-over`, {
      title: state.timeUp ? 'Tempo esgotado!' : 'Sem jogadas!',
      text: `Você fez ${points}.`,
      buttons: [{ label: 'Jogar de novo', onClick: startNewGame }, menu],
    });
  } else if (state.over) {
    overlay.show(`${key}:over`, {
      title: 'Fim de jogo',
      text: `Você fez ${points}.`,
      buttons: [{ label: 'Novo jogo', onClick: startNewGame }, menu],
    });
  } else {
    overlay.hide();
  }
}

// --------------------------- Tela "Jogar" ---------------------------
function renderPlayMenu() {
  const cards = SUPPORTED_SIZES.map((size) => {
    const slotName = String(size);
    const saved = loadGame(slotName, size);
    const inProgress = saved && saved.state.score > 0 && !saved.state.over;
    const best = loadBestScore(slotName);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'size-card';
    button.addEventListener('click', () => startGame('classic', size));

    const preview = document.createElement('span');
    preview.className = 'size-preview';
    preview.style.setProperty('--n', size);
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = '<span></span>'.repeat(size * size);

    const name = document.createElement('span');
    name.className = 'size-name';
    name.textContent = `${size}×${size}`;

    const info = document.createElement('span');
    info.className = 'size-info';
    info.textContent = inProgress ? `Continuar · ${format(saved.state.score)} pts` : `Recorde ${format(best)}`;
    if (inProgress) button.classList.add('in-progress');

    button.append(preview, name, info);
    return button;
  });
  $('size-cards').replaceChildren(...cards);

  const history = loadDailyHistory();
  const key = today();
  const target = history[key]?.target ?? targetForDate(history, key, COMPETITIVE_SIZE);
  const streak = currentStreak(history, key);
  const done = history[key]?.completed ? ' · ✓ feito hoje' : '';
  $('daily-card-info').textContent = `Meta ${format(target)} · ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}${done}`;
  $('timed-card-info').textContent = `Recorde ${format(loadBestScore('timed'))}`;
}

// ------------------------- Tela do desafio diário -------------------------
function renderDailyScreen() {
  const key = today();
  const history = loadDailyHistory();
  const entry = history[key];
  const target = entry?.target ?? targetForDate(history, key, COMPETITIVE_SIZE);

  const tile = createTileElement(target, 0, 0);
  tile.classList.add('mini-tile');
  $('daily-goal-tile').replaceChildren(tile);

  const saved = loadGame('daily', COMPETITIVE_SIZE);
  const over = saved?.date === key && saved.state.over;
  let status;
  let action;
  if (!entry) {
    status = 'Você ainda não jogou o desafio de hoje.';
    action = 'Jogar o desafio de hoje';
  } else if (over) {
    status = entry.completed
      ? `Completo! ${format(entry.score)} pontos. Volte amanhã.`
      : `Não foi dessa vez: ${format(entry.score)} pontos. Volte amanhã.`;
    action = 'Ver resultado';
  } else {
    status = entry.completed
      ? `Meta completa! Você ainda pode continuar jogando (${format(entry.score)} pontos).`
      : `Em andamento: ${format(entry.score)} pontos.`;
    action = 'Continuar';
  }
  $('daily-status').textContent = status;
  $('daily-play').textContent = action;

  $('daily-streak').textContent = format(currentStreak(history, key));
  $('daily-best-streak').textContent = format(bestStreak(history));
  $('daily-completed').textContent = format(completedCount(history));
  calendar.render(history, key);
}

// ---------------------------- Tela de rankings ----------------------------
function rankingData(tab, size) {
  if (tab === 'daily') {
    const history = loadDailyHistory();
    const key = today();
    return {
      rankings: loadRankings('daily'),
      streak: currentStreak(history, key),
      bestStreak: bestStreak(history),
      completed: completedCount(history),
      target: history[key]?.target ?? targetForDate(history, key, COMPETITIVE_SIZE),
    };
  }
  const slotName = tab === 'timed' ? 'timed' : String(size);
  return { rankings: loadRankings(slotName), stats: loadStats(slotName) };
}

// ------------------------------ Início ------------------------------
/** Tabuleiro decorativo da tela inicial (as peças subindo até 2048). */
function renderHomeTiles() {
  const values = [2, 4, 8, 16, 0, 0, 0, 32, 1024, 2048, 0, 64, 512, 256, 128, 0];
  const cells = values.map((value) => {
    if (value === 0) {
      const empty = document.createElement('span');
      empty.className = 'home-cell';
      return empty;
    }
    const tile = createTileElement(value, 0, 0);
    tile.classList.add('mini-tile');
    return tile;
  });
  $('home-tiles').replaceChildren(...cells);
}

renderHomeTiles();
registerServiceWorker();
setupInstallButton($('install'));

$('timed-card').addEventListener('click', () => startGame('timed'));
$('daily-play').addEventListener('click', () => startGame('daily'));
$('new-game').addEventListener('click', startNewGame);
$('undo').addEventListener('click', handleUndo);
$('pause').addEventListener('click', pauseGame);
listenKeyboard({ onDirection: handleDirection, onUndo: handleUndo, onPause: togglePause });
listenSwipe(boardElement, handleDirection);

// Aba escondida (trocou de app, minimizou): os relógios pausam e o progresso
// é salvo. Eles voltam a correr na próxima jogada.
// Ao voltar, se o dia virou, as telas do desafio passam para o dia de hoje.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Saiu do app no meio da partida: ao voltar, ela está pausada.
    if (screens.current === 'game' && canPlay(state)) pauseGame();
    else if (gameMode !== null) pauseClocks();
    return;
  }
  if (gameMode === 'daily' && dailyDate !== today() && screens.current === 'game') {
    loadMode('daily');
    showGame();
  } else if (screens.current === 'daily' || screens.current === 'play') {
    screens.start(); // redesenha a tela atual com a data nova
  }
});

screens.start();
