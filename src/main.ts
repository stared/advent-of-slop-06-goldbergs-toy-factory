// The picker: three crates on a belt, each opens one demo.
import './main.css';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const demos = [
  { path: './a/', letter: 'A', icon: '⚙️', hue: 28 },
  { path: './b/', letter: 'B', icon: '🪆', hue: 200 },
  { path: './c/', letter: 'C', icon: '🐸', hue: 110 },
];

const belt = document.createElement('div');
belt.className = 'belt';
for (const d of demos) {
  const a = document.createElement('a');
  a.className = 'crate';
  a.href = d.path;
  a.style.setProperty('--hue', String(d.hue));
  a.innerHTML = `<span class="shot" style="background-image:url(./thumb-${d.letter.toLowerCase()}.png)"></span><span class="icon">${d.icon}</span><span class="letter">${d.letter}</span>`;
  belt.append(a);
}
const rollers = document.createElement('div');
rollers.className = 'rollers';
app.append(belt, rollers);
