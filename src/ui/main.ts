import './stil.css';
import { App } from './app';
import { titel } from './bildschirme/start';

const app = new App(document.getElementById('app')!);
app.zeige(titel);
(window as unknown as { truckingApp: App }).truckingApp = app;

// PWA: Service Worker nur im fertigen Build und nur, wenn die Umgebung ihn erlaubt
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* ohne Offline-Modus weiter */ }); });
}
