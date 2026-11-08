const fs = require('node:fs');
const path = require('node:path');
const lanes = [["01 / LAN REQUEST PATH","#087e77",["users|LAN browser|b2mov-finances.home|Trusts the HomeLab root CA","pihole|Pi-hole DNS|192.168.0.10 · DNS :53|Resolves the app to the proxy","nginxproxymanager|NGINX Proxy Manager|192.168.0.10 · HTTPS :443|TLS termination · HTTP redirect","traefikproxy|Traefik ingress|K3s LAN entry · HTTP :80|Routes the app hostname","react|Hearth frontend|budget-frontend · :80|React UI served by NGINX","fastapi|Hearth API|budget-backend-test · :8000|FastAPI · Python / Uvicorn","postgresql|PostgreSQL 16|VM 300 · 192.168.0.115:5432|TLS + SCRAM · UFW node allowlist"],["DNS lookup","resolves to","HTTP :80","Service","/api","TLS :5432"]],["02 / CI, RELEASE AND GITOPS","#245ab1",["github|Private GitHub repo|Feature branch → code PR|Human review and merge","githubactions|GitHub Actions|Lint, test and build on main|Backend tests include PostgreSQL","docker|GitHub Container Registry|Private frontend + backend|Images tagged with commit SHA","github|Release PR|Kustomize image tags|Human merges into main","argo|Argo CD|Watches main · auto-sync|UI :30443 · no prune / self-heal","python|Alembic PreSync|Uses the new backend image|Runs before deployment","k3s|K3s rollout|Pulls images from GHCR|Replaces backend and frontend Pods"],["merge","publish","bot proposes¹","merge","run first","on success"]],["03 / HOSTS, NETWORK AND PROVISIONING","#475b78",["terraform|Terraform|Provisions VMs in Proxmox|State on TrueNAS SMB","ansible|Ansible|Configures Ubuntu over SSH|Bootstraps K3s and PostgreSQL","proxmox|Proxmox VE|home-lab · 192.168.0.155|Single compute host","k3s|K3s control plane|VM 201 · 192.168.0.54|API :6443 · SQLite datastore","containerd|K3s worker|VM 202 · 192.168.0.250|containerd · local-path volumes","ubuntu|PostgreSQL host|VM 300 · 192.168.0.115|Ubuntu · restricted TCP :5432","truenas|TrueNAS|192.168.0.10 · SMB :445|DNS / proxy access and backups"],[]],["04 / METRICS, LOGS AND LOCAL ALERTS","#a35114",["kubernetes|Kubernetes sources|Kubelet, API and exporters|CoreDNS · kube-state-metrics","prometheus|Prometheus|:30090 · 5 GiB local PVC|3 days / 2 GB retention","prometheus|Alertmanager|Internal :9093 · 1 GiB PVC|Local alerts","grafana|Grafana|:30300 · 1 GiB local PVC|Dashboards and Explore","grafana|Loki|Internal :3100 · 5 GiB PVC|72 hours · filesystem","grafana|Grafana Alloy|Reads Pod logs via K8s API|Pushes logs to Loki","helm|Helm|Manages monitoring stack|Worker hosts persistent services"],[]],["05 / BACKUPS AND RECOVERY","#764a99",["postgresql|PostgreSQL backup|Daily 02:00 UTC + jitter|pg_dump · 30-day retention","k3s|K3s backup|Daily 02:30 UTC + jitter|SQLite, token and config","sqlite|Grafana backup|Manual SQLite copy|Checksum and integrity verified","truenas|TrueNAS SMB storage|budget-db-backups · k3s-backups|Grafana under k3s-backups/grafana","systemd|Scheduled jobs|Persistent systemd timers|Catch-up and share guards","openssl|HomeLab PKI|Local CA · app TLS certificate|Renewal procedure documented","kubernetes|Recovery scope|PostgreSQL restore tested|Full K3s/Grafana restore deferred"],[]]];
const W = 2380, H = 1330;
const X = 48, STEP = 330, CARD = 260, ROW = 216;
const out = [];
const put = (s) => out.push(s);
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const label = (x,y,s,size,fill,weight=400,anchor='start') =>
  put(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`);
const rect = (x,y,w,h,fill,stroke='none',rx=0) =>
  put(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" rx="${rx}"/>`);
const start = (j) => X + 22 + j * STEP;
const center = (j) => start(j) + CARD / 2;
const top = (i) => 151 + i * ROW;
const ink = '#182942', muted = '#425571';
function line(points, color, caption, tx, ty) {
  if (points.some(([x,y],i) => i && x !== points[i-1][0] && y !== points[i-1][1])) throw Error('Diagonal connector');
  put(`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" marker-end="url(#arrow)"/>`);
  if (caption) {
    const width = caption.length * 7.2 + 12;
    rect(tx-width/2,ty-13,width,18,'#f8fafd','none',3);
    label(tx,ty,caption,13,color,600,'middle');
  }
}
function across(i,a,b,s) {
  const y = top(i)+103, c = lanes[i][1], right = a < b;
  const x1 = start(a)+(right ? CARD+5 : -5), x2 = start(b)+(right ? -5 : CARD+5);
  line([[x1,y],[x2,y]],c,s,(x1+x2)/2,y-10);
}
function bus(i,a,b,offset,s,port=0) {
  const y = top(i)+149, rail = y+offset;
  const x1=center(a), x2=center(b)+port;
  line([[x1,y],[x1,rail],[x2,rail],[x2,y]],lanes[i][1],s,(x1+x2)/2,rail-4);
}
put(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI,Arial,sans-serif" role="img" aria-labelledby="title"><title id="title">Hearth home lab infrastructure</title><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>`);
rect(0,0,W,H,'#fff');
rect(48,34,44,4,'#245ab1');
label(106,43,'HEARTH  /  ARCHITECTURE',17,'#245ab1',700);
label(48,98,'Home lab infrastructure',50,ink,700);
label(50,129,'Personal budgeting application on a private LAN  ·  192.168.0.0/24  ·  As built in November 2026',19,muted);
label(W-48,94,'SYSTEM MAP  /  01',16,muted,700,'end');
for (const [i,[heading,color,cards,arrows]] of lanes.entries()) {
  const y=top(i);
  rect(X,y,W-2*X,204,'#f8fafd','#c9d5e4',10);
  rect(X+22,y+17,4,21,color,'none',2);
  label(X+37,y+33,heading,16,color,700);
  if (i === 2) {
    rect(start(2)-8,y+46,start(5)+CARD-start(2)+16,110,'none','#aabbd1',9);
    label(start(2),y+178,'PROXMOX HOST BOUNDARY  /  VM 201 + VM 202 FORM THE K3S CLUSTER',13,color,600);
  }
  for (const [j,card] of cards.entries()) {
    const [slug,name,detail,extra]=card.split('|'), x=start(j);
    rect(x,y+53,CARD,96,'#fff','#c8d5e5',8);
    const iconPath=path.join(__dirname,'logos',slug+'.svg');
    if (slug === 'users') {
      put(`<g transform="translate(${x+14} ${y+74})" fill="none" stroke="${color}" stroke-width="2"><rect width="30" height="21" rx="3"/><path d="M0 6h30M8 25h14"/></g>`);
    } else {
      const logo=fs.readFileSync(iconPath).toString('base64');
      put(`<image x="${x+14}" y="${y+70}" width="32" height="32" href="data:image/svg+xml;base64,${logo}"/>`);
    }
    label(x+55,y+86,name === 'GitHub Container Registry' ? 'GHCR' : name,16,ink,700);
    label(x+14,y+113,detail,14,muted);
    label(x+14,y+134,extra,13,muted);
  }
  for (const [j,s] of arrows.entries()) {
    if (!(i === 0 && j === 1) && !(i === 1 && j === 2)) across(i,j,j+1,s);
  }
}
bus(0,0,2,34,'Browser → proxy  ·  HTTPS :443');
bus(1,1,3,34,'GitHub Actions opens the release PR after both image pushes succeed');
across(3,0,1,'scrape');
across(3,1,2,'alerts');
across(3,3,4,'query');
across(3,5,4,'push');
bus(3,3,1,34,'Grafana queries Prometheus');
for (let i=0;i<3;i++) bus(4,i,3,18+i*14,'',46-i*46);
label(48,1267,'APP STACK',15,ink,700);
const tech = [['nginx','NGINX'],['typescript','TypeScript'],['vite','Vite'],['tailwindcss','Tailwind CSS'],['reactquery','TanStack Query'],['sqlalchemy','SQLAlchemy'],['pydantic','Pydantic'],['pytest','pytest'],['vitest','Vitest'],['ruff','Ruff'],['eslint','ESLint'],['redis','Redis']];
for(const [i,[slug,name]] of tech.entries()) {
  const x=48+i*191;
  const logo=fs.readFileSync(path.join(__dirname,'logos',slug+'.svg')).toString('base64');
  put(`<image x="${x}" y="1284" width="23" height="23" href="data:image/svg+xml;base64,${logo}"/>`);
  label(x+31,1301,name,15,muted,600);
}
put('</svg>');
fs.writeFileSync(path.join(__dirname,'05-hearth-infrastructure.svg'),out.join('\n'));
