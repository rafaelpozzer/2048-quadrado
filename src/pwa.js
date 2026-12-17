// PWA: registra o service worker (jogo offline) e cuida do botão "Instalar".

/**
 * Registra o service worker, só na versão de produção. No "npm run dev" ele
 * atrapalharia: guardaria arquivos antigos enquanto você edita o código.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Sem service worker o jogo funciona igual, só não fica offline.
    });
  });
}

/**
 * Mostra o botão "Instalar" quando o navegador oferece instalar o app
 * (Chrome, Edge e Android). No iPhone não existe esse aviso: lá se instala
 * pelo menu Compartilhar → "Adicionar à Tela de Início".
 */
export function setupInstallButton(button) {
  let installPrompt = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // guarda o convite para usar no nosso botão
    installPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null; // o convite só pode ser usado uma vez
    button.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    button.hidden = true;
  });
}
