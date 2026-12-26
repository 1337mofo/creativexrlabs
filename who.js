'use strict';
// Short films about crossing between real and digital: silent while on screen, and the buttons change film, captions and words
(() => {
  const film = document.getElementById('who-film'), text = document.getElementById('who-text'), row = document.getElementById('who');
  const about = {
    shoe: ['Show customers every version, and let them choose before you make one.', 'A shopkeeper turns one white running shoe into a ring of coloured ones, and a customer picks the orange pair.'],
    phones: ['All you have is a scribble? That is enough to start.', 'A man turns a sketch of headphones into a glowing model, shrinks it with his fingers, and puts on the real pair.'],
    skate: ['Bring the thing you already love. Leave with your own version of it.', 'A woman reshapes her old skateboard as points of light and rides away on a new coral one.'],
    cross: ['A real thing can come alive on a screen, and a drawing can end up on your desk.', 'A wooden horse goes through a sheet of glass and becomes digital, and a drawn lamp comes back through it as a real one.']
  };
  // own: the visitor has stopped it, so it does not start again by itself
  let mine = false, seen = false, own = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = () => film.play().catch(() => {});
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { mine = !film.paused; film.pause(); } else if (!own) play(); }, { threshold: .3 }).observe(film);
  film.addEventListener('pause', () => { if (!mine && seen) own = true; mine = false; });
  film.addEventListener('play', () => { own = false; });
  row.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const n = b.dataset.film;
    for (const x of row.querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
    text.textContent = about[n][0]; film.setAttribute('aria-label', about[n][1]);
    film.poster = n + '.jpg'; film.querySelector('track').src = n + '.vtt'; film.querySelector('source').src = n + '.mp4';
    film.load(); play();
  });
})();
