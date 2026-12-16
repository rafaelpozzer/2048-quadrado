// Tudo que fica salvo no navegador (localStorage).
//
// O localStorage pode falhar (modo anônimo de alguns navegadores, armazenamento
// cheio, bloqueio por configuração). Nesses casos o jogo continua funcionando,
// só não salva — por isso todo acesso passa por read/write com try/catch.

const PREFIX = '2048-quadrado:';

const KEYS = {
  best: `${PREFIX}best`,
  theme: `${PREFIX}theme`,
};

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento disponível: segue o jogo sem salvar.
  }
}

export function loadBestScore() {
  const value = Number(read(KEYS.best));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function saveBestScore(score) {
  write(KEYS.best, String(score));
}

export function loadTheme() {
  return read(KEYS.theme);
}

export function saveTheme(themeId) {
  write(KEYS.theme, themeId);
}
