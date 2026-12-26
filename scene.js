  const ROADY = 0.6, SHELF = 0;
  const box = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); }, disc = (col, a, b, r) => { g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }, poly = (col, q) => { g.fillStyle = col; g.beginPath(); q.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.closePath(); g.fill(); };
  // Where it stands: a gorge with a road, or a wall. The grown part is drawn between this and what it carries
  const behind = () => {
    if (kind === 'bridge') {
      const sky = g.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#8fb4cc'); sky.addColorStop(1, '#e6e2d6'); g.fillStyle = sky; g.fillRect(0, 0, 880, 500);
      poly('#a9bcc2', [[0, 330], [90, 262], [190, 306], [320, 236], [470, 312], [600, 254], [730, 304], [880, 246], [880, 500], [0, 500]]);
      box('#4f8199', 0, 452, 880, 48); for (let i = 0; i < 12; i++) box('#79a5b8', 70 + i * 67, 463 + i % 3 * 11, 34, 2);
      const y = OY + ROADY * 400;
      for (const m of [a => a, a => 880 - a]) { poly('#6d5f50', [[0, y], [36, y], [32, 350], [40, 404], [80, 404], [92, 500], [0, 500]].map(([a, b]) => [m(a), b])); poly('#857564', [[0, y], [20, y], [14, 370], [26, 500], [0, 500]].map(([a, b]) => [m(a), b])); }
    } else {
      box('#d9d3c7', 0, 0, 880, 500); box('#a9553c', 0, 0, 38, 500);
      for (let r = 0; r < 21; r++) { box('#c9b8a6', 0, r * 24, 38, 2); box('#c9b8a6', r % 2 ? 12 : 27, r * 24, 2, 24); }
    }
  };
  const front = () => {
    const at = OX + load[0] * 800;
    if (kind === 'bridge') {
      const y = OY + ROADY * 400 + 5; box('#30343b', 0, y - 7, 880, 14); for (let i = 0; i < 22; i++) box('#eceae4', 8 + i * 40, y - 1, 20, 2);
      box('#59616d', 0, y - 21, 880, 2); for (let i = 0; i < 45; i++) box('#59616d', i * 20, y - 21, 2, 14);
      // the truck is the load
      const a = Math.max(48, Math.min(832, at)); box('#ff5a1f', a - 44, y - 53, 58, 38); poly('#e04510', [[a + 17, y - 15], [a + 17, y - 45], [a + 34, y - 45], [a + 45, y - 30], [a + 45, y - 15]]); poly('#dcebf2', [[a + 23, y - 40], [a + 32, y - 40], [a + 39, y - 30], [a + 23, y - 30]]);
      for (const o of [-30, -14, 31]) { disc('#14171c', a + o, y - 14, 8); disc('#a3a9b3', a + o, y - 14, 3); }
    } else {
      box('#5b626d', 38, OY - 8, 12, 416); for (const b of [22, 130, 270, 378]) { disc('#2b3038', 44, OY + b, 9); disc('#c6cad0', 44, OY + b, 5); }
      const y = OY - 2; box('#9a6b43', 40, y - 14, 828, 14); box('#b98556', 40, y - 14, 828, 4);
      const a = Math.min(818, at); poly('#ff5a1f', [[a - 30, y - 50], [a + 30, y - 50], [a + 23, y - 14], [a - 23, y - 14]]); box('#e04510', a - 33, y - 55, 66, 8);
    }
    if (!touched) { g.font = '600 26px Archivo, Arial, sans-serif'; g.fillStyle = '#14171c'; g.textAlign = at > 600 ? 'right' : 'left'; g.fillText(kind === 'bridge' ? 'Drag the truck' : 'Drag the weight', at + (at > 600 ? -58 : 58), OY + (kind === 'bridge' ? ROADY * 400 - 30 : -30)); g.textAlign = 'left'; }
  };
