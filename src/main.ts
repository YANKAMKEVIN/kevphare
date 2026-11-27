import './ui/styles.css';
import { App } from './app/app';
import { installDebug } from './app/debug';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const app = new App(document.getElementById('app') as HTMLElement, {
  fast: params.has('fast'),
  seed: seedParam !== null && /^\d+$/.test(seedParam) ? Number(seedParam) : null,
  reset: params.has('reset'),
});
installDebug(app);
app.start();
