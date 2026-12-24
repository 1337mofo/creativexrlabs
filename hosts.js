'use strict';
// Only one presenter talks at a time
const hosts = [...document.querySelectorAll('.host video')];
hosts.forEach(v => v.addEventListener('play', () => hosts.forEach(o => o !== v && o.pause())));
