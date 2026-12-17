// Troca de telas pelo endereço da página (o "#" no fim da URL).
//
//   (vazio) → Início      #como-jogar → Como jogar
//   #jogar → Jogar         #diario → Desafio diário
//   #jogo   → Jogo        #config → Configurações   #ranking → Rankings
//
// Por que pelo endereço? Assim o botão "voltar" do navegador e do celular
// (Android) volta para a tela anterior, como num app.

const ROUTES = {
  '': 'home',
  'como-jogar': 'howto',
  jogar: 'play',
  diario: 'daily',
  jogo: 'game',
  config: 'settings',
  ranking: 'rankings',
};

/**
 * @param onShow chamado com o nome da tela ('home', 'play', ...) sempre que
 *               ela aparece; devolve false para recusar (aí volta ao início)
 * @returns { go(hash), current }
 */
export function createScreens(onShow) {
  const sections = [...document.querySelectorAll('[data-screen]')];
  let current = null;

  function render() {
    const hash = location.hash.replace('#', '');
    let name = ROUTES[hash] ?? 'home';
    if (onShow(name) === false) name = 'home';
    current = name;

    for (const section of sections) section.hidden = section.dataset.screen !== name;
    window.scrollTo(0, 0);
    // Foco no título da tela: leitores de tela anunciam onde o jogador está.
    document.querySelector(`[data-screen="${name}"] [tabindex="-1"]`)?.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', render);

  return {
    /** Vai para uma tela, ex.: go('jogo'). Vazio = início. */
    go(hash) {
      // Mesmo endereço não dispara "hashchange": desenha direto.
      if (location.hash.replace('#', '') === hash) render();
      else location.hash = hash;
    },
    get current() {
      return current;
    },
    start: render,
  };
}
