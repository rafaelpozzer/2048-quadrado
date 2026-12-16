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
}

/**
 * Segue o modo claro/escuro do sistema, inclusive se ele mudar com a
 * página aberta. (O botão para alternar manualmente entra na Fase 4.)
 */
export function followSystemMode() {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    document.documentElement.dataset.mode = media.matches ? 'dark' : 'light';
  };
  apply();
  media.addEventListener('change', apply);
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
