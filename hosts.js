'use strict';
// The film: runs silently while it is on screen; one button gives it a voice, the others jump to a body
{
  const film = document.getElementById('film'), sound = document.getElementById('film-sound'), stop = document.getElementById('film-stop');
  const bodies = [...document.querySelectorAll('[data-at]')], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let halted = still, seen = false;
  const play = () => film.play().catch(() => {});
  const show = () => { stop.textContent = film.paused ? 'Play' : 'Pause'; sound.textContent = film.muted ? 'Play with sound' : 'Sound off'; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) film.pause(); else if (!halted) play(); }, { threshold: .35 }).observe(film);
  sound.onclick = () => { film.muted = !film.muted; if (!film.muted) { film.currentTime = 0; halted = false; play(); } show(); };
  stop.onclick = () => { halted = !film.paused; halted ? film.pause() : play(); };
  bodies.forEach(b => b.onclick = () => { film.currentTime = +b.dataset.at; halted = false; play(); });
  film.addEventListener('timeupdate', () => { const now = bodies.filter(b => +b.dataset.at <= film.currentTime + .05).pop(); bodies.forEach(b => b.setAttribute('aria-pressed', b === now)); });
  for (const n of ['play', 'pause', 'volumechange']) film.addEventListener(n, show);
}
