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

/** Preenche o <select> de temas e avisa quando o jogador troca. */
export function setupThemeSelect(select, currentId, onChange) {
  select.replaceChildren(
    ...THEMES.map(({ id, name }) => {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = name;
      return option;
    }),
  );
  select.value = currentId;
  select.addEventListener('change', () => onChange(select.value));
}

// ----------------------------- Modo claro/escuro -----------------------------
//
// O jogador escolhe entre 3 preferências, nesta ordem ao clicar no botão:
//   auto   → segue o sistema (e muda junto se o sistema mudar)
//   light  → sempre claro
//   dark   → sempre escuro

export const MODE_PREFERENCES = ['auto', 'light', 'dark'];

// ︎ pede a versão "texto" do símbolo, e não um emoji colorido.
const MODE_TEXT = {
  auto: { icon: '◐', label: 'Auto' },
  light: { icon: '☀︎', label: 'Claro' },
  dark: { icon: '☾︎', label: 'Escuro' },
};

export function isValidModePreference(value) {
  return MODE_PREFERENCES.includes(value);
}

/**
 * Liga o botão de modo.
 * @param {HTMLButtonElement} button
 * @param {string|null} initialPreference preferência salva (ou null)
 * @param {(preference: string) => void} onChange chamado quando o jogador troca
 */
export function setupModeToggle(button, initialPreference, onChange) {
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = isValidModePreference(initialPreference) ? initialPreference : 'auto';

  function apply() {
    const mode = preference === 'auto' ? (systemDark.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.mode = mode;

    const { icon, label } = MODE_TEXT[preference];
    button.textContent = `${icon} ${label}`;
    button.setAttribute('aria-label', `Modo de cor: ${label}. Clique para trocar.`);
    updateBrowserThemeColor();
  }

  systemDark.addEventListener('change', apply); // só faz diferença no "auto"
  button.addEventListener('click', () => {
    const next = (MODE_PREFERENCES.indexOf(preference) + 1) % MODE_PREFERENCES.length;
    preference = MODE_PREFERENCES[next];
    apply();
    onChange(preference);
  });

  apply();
}

/** Pinta a barra do navegador no celular com a cor de fundo do tema. */
function updateBrowserThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (background) meta.content = background;
}
