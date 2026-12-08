const phraseEl = document.querySelector('#typed-phrase');
const phrases = [
  'unforgettable live music.',
  'festivals with your friends.',
  'comedy nights and parties.',
  'tickets without the stress.',
];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (phraseEl) {
  if (reducedMotion.matches) {
    phraseEl.textContent = phrases[0];
  } else {
    let phraseIndex = 0;
    const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    async function animate() {
      while (!reducedMotion.matches) {
        const phrase = phrases[phraseIndex];
        for (let i = 1; i <= phrase.length && !reducedMotion.matches; i += 1) {
          phraseEl.textContent = phrase.slice(0, i);
          await pause(72);
        }
        await pause(1450);
        for (let i = phrase.length - 1; i >= 0 && !reducedMotion.matches; i -= 1) {
          phraseEl.textContent = phrase.slice(0, i);
          await pause(34);
        }
        phraseIndex = (phraseIndex + 1) % phrases.length;
        await pause(250);
      }
      phraseEl.textContent = phrases[0];
    }
    animate();
    reducedMotion.addEventListener('change', (event) => {
      if (event.matches) phraseEl.textContent = phrases[0];
    });
  }
}
