const fs = require('node:fs');
const path = require('node:path');
const rows = [["01  CODE REVIEW","git|Feature branch|Push your changes","github|Code PR|Open against main","githubactions|CI checks|Lint and test","github|Merge code PR|Human review"],["02  BUILD & PROMOTE","github|Merge release PR|Human release decision","github|Release PR|Bot proposes new image tags","docker|Publish to GHCR|Build both images with SHA tags","githubactions|CI on main|Run checks again"],["03  DEPLOY TO PRODUCTION","argo|Argo CD|Auto-syncs main","python|Alembic migration|PreSync with backend image","k3s|K3s rollout|Update frontend and backend","traefikproxy|Hearth live|b2mov-finances.home"]];
const parts = [];
const add = (value) => parts.push(value);
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const label = (x, y, value, size, color, weight = 400) =>
  add(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${escape(value)}</text>`);
const rect = (x, y, w, h, fill, stroke, radius = 12) =>
  add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`);
const arrow = (x, y, endX, endY, color) =>
  add(`<path d="M ${x} ${y} L ${endX} ${endY}" fill="none" stroke="${color}" stroke-width="2.5" marker-end="url(#arrow)"/>`);

add('<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="790" viewBox="0 0 1440 790" font-family="Segoe UI, Arial, sans-serif" role="img" aria-labelledby="title"><title id="title">Hearth deployment workflow</title><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>');
rect(0, 0, 1440, 790, '#ffffff', 'none', 0);
label(40, 38, 'HEARTH  /  HOMELAB ENGINEERING', 14, '#2563a8', 700);
label(40, 86, 'From code change to production', 43, '#15243b', 700);
label(41, 118, 'GitHub Actions builds the release. Merging the release PR triggers deployment through Argo CD.', 19, '#475569');
const palettes = [['#eff6ff','#c5daf2','#2563a8'], ['#f5f3ff','#dbd2f7','#6d48a6'], ['#ecf8f4','#bcded4','#16765e']];
for (const [i, row] of rows.entries()) {
  const [fill, border, ink] = palettes[i];
  const y = 148 + i * 182;
  rect(40, y, 1360, 158, fill, border);
  label(62, y + 27, row[0], 14, ink, 700);
  for (const [j, card] of row.slice(1).entries()) {
    const x = 62 + j * 344;
    const [icon, title, detail] = card.split('|');
    rect(x, y + 43, 284, 92, '#ffffff', border, 9);
    const logo = fs.readFileSync(path.join(__dirname, 'logos', icon + '.svg')).toString('base64');
    add(`<image x="${x + 14}" y="${y + 72}" width="32" height="32" href="data:image/svg+xml;base64,${logo}"/>`);
    label(x + 58, y + 81, title, 18, '#15243b', 700);
    label(x + 58, y + 105, detail, 14, '#475569');
    if (j < 3) {
      const ends = [x + 291, x + 337];
      if (i === 1) ends.reverse();
      arrow(ends[0], y + 89, ends[1], y + 89, ink);
    }
  }
  if (i < 2) {
    const x = i === 0 ? 1236 : 204;
    arrow(x, y + 136, x, y + 224, palettes[i + 1][2]);
  }
}
rect(40, 712, 1360, 44, '#f6f8fb', '#dce4ef', 8);
label(62, 740, 'Direct manifest changes follow a shorter path. A merge to main can trigger Argo CD without a separate release PR.', 16, '#475569');
add('</svg>');
fs.writeFileSync(path.join(__dirname, '04-release-flow.svg'), parts.join('\n'));
