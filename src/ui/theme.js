// Tema de cores (neon, pastel, terroso) e modo claro/escuro.
//
// O tema e o modo viram atributos no <html> (data-theme e data-mode),
// e o CSS em src/styles/themes.css faz o resto.

export const THEMES = [
  { id: 'neon', name: 'Neon' },
  { id: 'pastel', name: 'Pastel' },
  { id: 'terroso', name: 'Terroso' },
];

export const DEFAULT_THEME = 'neon';

export function isValidTheme(id) {
  return THEMES.some((theme) => theme.id === id);
}

export function applyTheme(id) {
  document.documentElement.dataset.theme = isValidTheme(id) ? id : DEFAULT_THEME;
  updateBrowserThemeColor();
}

/**
 * Botões de escolha (um por opção). aria-pressed diz qual está escolhido.
 * @param container  onde criar os botões
 * @param options    [{ id, html }] — html é o conteúdo do botão
 * @returns função select(id) que marca a opção escolhida
 */
function createChoiceButtons(container, options, className, onPick) {
  const buttons = options.map(({ id, html }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.id = id;
    button.innerHTML = html; // conteúdo fixo, escrito aqui mesmo (não vem do jogador)
    button.addEventListener('click', () => onPick(id));
    return button;
  });
  container.replaceChildren(...buttons);
  return (selectedId) => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.id === selectedId));
    }
  };
}

/** Peças de amostra mostradas em cada opção de tema. */
const SWATCH_VALUES = [8, 64, 256, 512, 1024];

/** Tela de configurações: um cartão por tema, com amostras das cores. */
export function setupThemeChoices(container, currentId, onChange) {
  const options = THEMES.map(({ id, name }) => ({
    id,
    html:
      `<span class="choice-swatches" data-theme="${id}">` +
      SWATCH_VALUES.map((v) => `<span style="background: var(--t${v}-bg)"></span>`).join('') +
      `</span><span class="choice-name">${name}</span>`,
  }));
  const select = createChoiceButtons(container, options, 'choice', (id) => {
    select(id);
    onChange(id);
  });
  select(currentId);
}

// ----------------------------- Modo claro/escuro -----------------------------
//
// O jogador escolhe entre 3 preferências:
//   auto   → segue o sistema (e muda junto se o sistema mudar)
//   light  → sempre claro
//   dark   → sempre escuro

export const MODE_PREFERENCES = ['auto', 'light', 'dark'];

// \uFE0E pede a versão "texto" do símbolo, e não um emoji colorido.
const MODE_TEXT = {
  auto: '◐ Automático',
  light: '☀\uFE0E Claro',
  dark: '☾\uFE0E Escuro',
};

export function isValidModePreference(value) {
  return MODE_PREFERENCES.includes(value);
}

/**
 * Liga os botões de modo (Automático, Claro, Escuro) e aplica a preferência.
 * @param {string|null} initialPreference preferência salva (ou null)
 * @param {(preference: string) => void} onChange chamado quando o jogador troca
 */
export function setupModeChoices(container, initialPreference, onChange) {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = isValidModePreference(initialPreference) ? initialPreference : 'auto';

  function apply() {
    const mode = preference === 'auto' ? (systemDark.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.mode = mode;
    updateBrowserThemeColor();
  }

  const options = MODE_PREFERENCES.map((id) => ({ id, html: MODE_TEXT[id] }));
  const select = createChoiceButtons(container, options, 'segment', (id) => {
    preference = id;
    select(id);
    apply();
    onChange(id);
  });

  systemDark.addEventListener('change', apply); // só faz diferença no "auto"
  select(preference);
  apply();
}

/** Pinta a barra do navegador no celular com a cor de fundo do tema. */
function updateBrowserThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (background) meta.content = background;
}
