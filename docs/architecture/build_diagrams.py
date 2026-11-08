from pathlib import Path
import base64, concurrent.futures, html, json, urllib.request

OUT = Path(__file__).resolve().parent
ASSETS = OUT / 'logos'
ASSETS.mkdir(parents=True, exist_ok=True)

# Recognizable upstream brand marks; no credentials or private source code embedded.
BRANDS = {
 'Proxmox': ('proxmox','E57000'), 'TrueNAS': ('truenas','0095D5'),
 'Pi-hole': ('pihole','96060C'), 'NGINX Proxy Manager': ('nginxproxymanager','F15833'),
 'Terraform': ('terraform','844FBA'), 'Ansible': ('ansible','EE0000'),
 'Kubernetes': ('kubernetes','326CE5'), 'K3s': ('k3s','FFC61C'),
 'Argo CD': ('argo','EF7B4D'), 'Helm': ('helm','0F1689'),
 'Prometheus': ('prometheus','E6522C'), 'Grafana': ('grafana','F46800'),
 'Docker': ('docker','2496ED'), 'GitHub': ('github','181717'),
 'GitHub Actions': ('githubactions','2088FF'), 'Git': ('git','F05032'),
 'Ubuntu': ('ubuntu','E95420'), 'Linux': ('linux','202A44'),
 'QEMU': ('qemu','FF6600'), 'SQLite': ('sqlite','003B57'),
 'PostgreSQL': ('postgresql','4169E1'), 'NGINX': ('nginx','009639'),
 'Python': ('python','3776AB'), 'FastAPI': ('fastapi','009688'),
 'React': ('react','087EA4'), 'TypeScript': ('typescript','3178C6'),
 'Vite': ('vite','646CFF'), 'Node.js': ('nodedotjs','339933'),
 'pnpm': ('pnpm','F69220'), 'Tailwind CSS': ('tailwindcss','06B6D4'),
 'SQLAlchemy': ('sqlalchemy','D71F00'), 'Pydantic': ('pydantic','E92063'),
 'pytest': ('pytest','0A9EDC'), 'Ruff': ('ruff','9A9400'),
 'Vitest': ('vitest','729B1B'), 'ESLint': ('eslint','4B32C3'),
 'OpenSSL': ('openssl','721412'), 'systemd': ('systemd','234B65'),
 'containerd': ('containerd','575757'), 'Traefik': ('traefikproxy','24A1C1'),
 'Loki': ('grafana','F46800'), 'Alloy': ('grafana','F46800'),
 'Redis': ('redis','FF4438'), 'Debian': ('debian','A81D33'),
 'Alpine Linux': ('alpinelinux','0D597F'), 'React Router': ('reactrouter','CA4245'),
 'TanStack Query': ('reactquery','FF4154'), 'Lucide': ('lucide','F56565'),
 'Testing Library': ('testinglibrary','E33332'), 'Prettier': ('prettier','F7B93E'),
 'PostCSS': ('postcss','DD3A0A'), 'Autoprefixer': ('autoprefixer','DD3735'),
 'OpenAI Codex': ('openai','202A44'), 'CoreDNS': ('coredns','4169E1'),
 'Kustomize': ('kustomize','326CE5'), 'Alembic': ('alembic','777777'),
 'HTTPX': ('httpx','009688'), 'Docker Compose': ('docker','2496ED'),
}
DEVICON = {'GitHub':'github','GitHub Actions':'githubactions','Terraform':'terraform','Ansible':'ansible','Argo CD':'argocd','Helm':'helm','Prometheus':'prometheus','Grafana':'grafana','Docker':'docker','Git':'git','Ubuntu':'ubuntu','Linux':'linux','SQLite':'sqlite','PostgreSQL':'postgresql','NGINX':'nginx','Python':'python','FastAPI':'fastapi','React':'react','TypeScript':'typescript','Vite':'vitejs','Node.js':'nodejs','pnpm':'pnpm','Tailwind CSS':'tailwindcss','SQLAlchemy':'sqlalchemy','pytest':'pytest','Ruff':'ruff','Vitest':'vitest','ESLint':'eslint','Traefik':'traefikproxy'}
SOURCES = json.loads((OUT/'logo-sources.json').read_text(encoding='utf-8')) if (OUT/'logo-sources.json').exists() else {}
SPECIAL = {
 'systemd': ['https://raw.githubusercontent.com/systemd/brand.systemd.io/main/assets/page-logo.svg','https://raw.githubusercontent.com/systemd/brand.systemd.io/master/assets/page-logo.svg'],
 'OpenAI Codex': ['https://raw.githubusercontent.com/simple-icons/simple-icons/13.0.0/icons/openai.svg'],
 'Kustomize': ['https://raw.githubusercontent.com/kubernetes-sigs/kustomize/master/logo/logo.svg','https://raw.githubusercontent.com/cncf/artwork/main/projects/kustomize/icon/color/kustomize-icon-color.svg'],
 'CoreDNS': ['https://raw.githubusercontent.com/cncf/artwork/main/projects/coredns/icon/color/coredns-icon-color.svg'],
 'Alembic': ['https://raw.githubusercontent.com/sqlalchemy/alembic/main/docs/_static/alembic.svg'],
 'HTTPX': ['https://raw.githubusercontent.com/encode/httpx/master/docs/img/butterfly.png'],
}
def fetch(item):
    name,(slug,color)=item
    target=ASSETS/(slug+'.svg')
    if target.exists():
        return name,base64.b64encode(target.read_bytes()).decode()
    candidates=[f'https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/{slug}.svg']
    candidates = SPECIAL.get(name, []) + candidates
    if name in DEVICON:
        d=DEVICON[name]
        candidates.insert(0,f'https://raw.githubusercontent.com/devicons/devicon/master/icons/{d}/{d}-original.svg')
    for url in candidates:
        try:
            payload=urllib.request.urlopen(url,timeout=18).read()
            if url.endswith('.png'):
                raw='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,'+base64.b64encode(payload).decode()+'"/></svg>'
            else:
                raw=payload.decode()
            if '<svg' not in raw: continue
            if 'simple-icons' in url: raw=raw.replace('<svg ',f'<svg fill="#{color}" ')
            target.write_text(raw,encoding='utf-8')
            SOURCES[name]=url
            return name,base64.b64encode(raw.encode()).decode()
        except Exception: pass
    return name,None
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
    LOGOS=dict(pool.map(fetch,BRANDS.items()))

NAVY='#14283F'; INK='#20394F'; MUTED='#587086'; BLUE='#326CE5'; TEAL='#008C87'; ORANGE='#D97021'; BG='#F2F6FA'; BORDER='#D7E2EC'
class Canvas:
    def __init__(self,n,title,sub,h=1840):
        self.h=h; self.p=[f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2600" height="{h}" viewBox="0 0 2600 {h}">', '<defs><marker id="a" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#326CE5"/></marker><marker id="t" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="#008C87"/></marker></defs>',f'<rect width="2600" height="{h}" fill="{BG}"/>',f'<rect width="2600" height="164" fill="{NAVY}"/>']
        self.text(60,42,'BOBBY TOMOV  /  HEARTH HOMELAB',16,'#9AC6E1',700)
        self.text(60,95,title,38,'white',700)
        self.text(60,132,sub,18,'#C6D8E6')
        self.text(2535,62,f'{n} / 02',22,'#9AC6E1',700,'end')
    def text(self,x,y,s,size=18,color=INK,weight=400,anchor='start'):
        self.p.append(f'<text x="{x}" y="{y}" font-family="Segoe UI,Arial,sans-serif" font-size="{size}" fill="{color}" font-weight="{weight}" text-anchor="{anchor}">{html.escape(str(s))}</text>')
    def rect(self,x,y,w,h,fill='white',stroke=BORDER,r=15):
        self.p.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}"/>')
    def logo(self,name,x,y,size=32):
        data=LOGOS.get(name)
        if data:self.p.append(f'<image x="{x}" y="{y}" width="{size}" height="{size}" xlink:href="data:image/svg+xml;base64,{data}"/>')
        else:
            self.rect(x,y,size,size,'#E7EFF6',r=6);self.text(x+size/2,y+size*.68,name[:2].upper(),size*.36,MUTED,700,'middle')
    def label(self,x,y,title,logo=None,color=BLUE):
        self.text(x,y,title,17,color,700)
    def card(self,x,y,w,h,title,lines,logo=None,accent=BLUE):
        self.rect(x,y,w,h)
        self.p.append(f'<rect x="{x}" y="{y+16}" width="4" height="{h-32}" rx="2" fill="{accent}"/>')
        tx=x+22
        if logo:self.logo(logo,tx,y+20,34);tx+=47
        self.text(tx,y+44,title,23,INK,700)
        for i,line in enumerate(lines):self.text(x+24,y+78+i*27,line,17,MUTED)
    def arrow(self,x1,y1,x2,y2,color=BLUE):
        marker='t' if color==TEAL else 'a'
        self.p.append(f'<path d="M{x1},{y1} L{x2},{y2}" fill="none" stroke="{color}" stroke-width="2.5" marker-end="url(#{marker})"/>')
    def badge(self,x,y,name,w=160):
        self.rect(x,y,w,44,'#F8FAFC',r=9);self.logo(name,x+10,y+9,25);self.text(x+45,y+29,name,16,INK,600)
    def save(self,name):
        self.text(60,self.h-37,'AS BUILT  •  05 NOV 2026  |  Repository configuration + user-verified runtime evidence; no new live inspection.',15,MUTED)
        self.text(2540,self.h-37,'PRIVATE LAN  /  EDUCATIONAL DEVOPS & SRE PLATFORM',15,MUTED,600,'end')
        self.p.append('</svg>');(OUT/name).write_text('\n'.join(self.p),encoding='utf-8')

c=Canvas('01','Infrastructure & runtime architecture','LAN traffic • physical boundaries • Kubernetes namespaces • observability • data protection',1930)
c.label(60,204,'01   ENGINEERING & DELIVERY')
c.card(60,225,470,196,'HOME-PC · Windows + Ubuntu WSL',['Codex-assisted development; operator runs infrastructure','Git / SSH keys / Docker Engine + Compose','Terraform + Ansible; Helm via control-plane SSH','Local development: localhost:5173 → API:8000'],'Ubuntu')
c.card(590,225,540,196,'Private GitHub repository',['btomov93/budgetting-app · main','Application PR → lint / tests → build images','Release PR updates Kustomize image tags','Human merge is the release approval gate'],'GitHub')
c.card(1190,225,520,196,'GitHub Actions + private GHCR',['Python + PostgreSQL tests; frontend lint / tests / build','Build backend and frontend Docker images','Publish tags: sha-<full Git commit SHA>','Propose release only after both image jobs succeed'],'GitHub Actions')
c.card(1770,225,770,196,'Argo CD · pull-based continuous deployment',['Reads private Git over SSH using a read-only deploy key','Tracks infrastructure/kubernetes on main; Kustomize rendering','PreSync Alembic Job succeeds → Deployments / Services / Ingress','Auto-sync ON · prune OFF · self-heal OFF · allowEmpty OFF'],'Argo CD')
c.arrow(530,315,583,315);c.arrow(1130,315,1183,315);c.arrow(1710,315,1763,315)
c.label(60,463,'02   APPLICATION REQUEST PATH',color=TEAL)
flow=[('LAN browser','HTTPS :443','OpenSSL'),('NPM on TrueNAS','TLS terminates · .10','NGINX Proxy Manager'),('Traefik / Ingress','HTTP :80 · .54 or .250','Traefik'),('NGINX frontend','budget-frontend:80','NGINX'),('FastAPI backend','budget-backend-test:8000','FastAPI'),('PostgreSQL VM','TLS :5432 · .115','PostgreSQL')]
for i,(title,sub,logo) in enumerate(flow):
    x=60+i*421;c.rect(x,484,375,102,'#EAF6F4','#BEDDD7');c.logo(logo,x+18,503,30);c.text(x+61,520,title,21,INK,700);c.text(x+20,556,sub,17,MUTED)
    if i<5:c.arrow(x+375,535,x+413,535,TEAL)

c.rect(60,620,520,970,'#EAF0F5');c.logo('TrueNAS',84,643,39);c.text(138,673,'TrueNAS · separate machine',26,INK,700);c.text(84,708,'192.168.0.10  /  storage + LAN edge',18,MUTED)
c.card(84,735,472,155,'Pi-hole · local DNS',['b2mov-finances.home → 192.168.0.10','Clients resolve the app to NPM, not the worker','DNS service :53 · admin UI :20720'],'Pi-hole',TEAL)
c.card(84,910,472,183,'NGINX Proxy Manager',['HTTP :80 → force redirect to HTTPS :443','Custom leaf cert: b2mov-finances.home','Upstream: http://192.168.0.54:80','Admin UI :30020 · TrueNAS UI :8080 / :8443'],'NGINX Proxy Manager',TEAL)
c.card(84,1113,472,183,'BACKUP pool · SMB storage',['project-tfstate → Terraform state via WSL','budget-db-backups → PostgreSQL dumps','k3s-backups → cluster archive + recovery notes','SMB :445 · authenticated access'],'TrueNAS',TEAL)
c.card(84,1316,472,244,'Private HomeLab PKI',['Root: Bobby HomeLab Root CA · expires 2036','Leaf certificate expires 26 Oct 2027','Windows trusts the root CA certificate','Encrypted root key stays on WSL','Browser → NPM is HTTPS; upstream is HTTP','Database TLS uses sslmode=require'],'OpenSSL',TEAL)

c.rect(610,620,1930,970,'#EAF0F8','#C6D5E9');c.logo('Proxmox',635,640,40);c.text(690,672,'Proxmox VE · home-lab',28,INK,700);c.text(1110,670,'192.168.0.155:8006  /  vmbr0 LAN bridge  /  local-lvm VM disks',19,MUTED)
c.logo('K3s',635,705,32);c.logo('Kubernetes',677,705,32);c.text(725,730,'TWO-NODE K3S  v1.36.5+k3s1  ·  Ubuntu 24.04 guests  ·  DHCP reservations  ·  QEMU guest agents',18,BLUE,700)

c.card(635,756,475,330,'VM 201 · k3s-control-01',['192.168.0.54 · 2 vCPU / 4 GiB / 32 GiB','K3s server + Kubernetes API :6443','SQLite: server/db/state.db + WAL files','Server token required for database recovery','CoreDNS · metrics-server · Traefik','local-path provisioner; node exporter','kube-state-metrics last observed here','containerd runtime · no Docker daemon needed'],'K3s')
c.card(635,1106,475,245,'Cluster namespaces & access',['budget → frontend, backend, migration Job','argocd → controllers, repo server, UI, Redis, Dex','monitoring → metrics, dashboards, alerts','ghcr-credentials → private image pulls','budget-database → PGPASSWORD','Services + node agents span both nodes'],'Kubernetes')
c.card(635,1371,475,190,'VM 401 · k3s-restore-test',['Full clone · network disconnected','Stopped; start-at-boot disabled','Recovery drill deferred','Backup integrity verified; restoration untested'],'QEMU',ORANGE)

c.rect(1135,756,805,805,'white');c.logo('Ubuntu',1158,777,33);c.text(1205,805,'VM 202 · k3s-worker-01',25,INK,700);c.text(1158,841,'192.168.0.250 · 4 vCPU / 8 GiB / 32 GiB',18,MUTED)
c.label(1158,881,'NAMESPACE: BUDGET')
c.card(1158,898,350,157,'Frontend · 1 replica',['React / TypeScript / Vite build','NGINX runtime :80','Service: budget-frontend'],'React')
c.card(1540,898,376,157,'Backend · 1 replica',['Python 3.12 / FastAPI / Uvicorn','Service: budget-backend-test:8000','PostgreSQL via SQLAlchemy + psycopg'],'FastAPI')
c.arrow(1508,976,1533,976)
c.text(1158,1087,'Startup / liveness / readiness probes · requests + memory limits · secure session cookies / CSRF',16,MUTED)
c.label(1158,1122,'NAMESPACES: ARGOCD + MONITORING')
for x,y,name,title,lines in [
 (1158,1138,'Argo CD','Argo CD',['UI HTTPS :30443','Private Git → Kustomize sync']),
 (1540,1138,'Prometheus','Prometheus',['UI HTTP :30090 · scrape 30s','Retention 3d / 2GB target']),
 (1158,1312,'Grafana','Grafana',['UI HTTP :30300 · admin login','Cluster / namespace dashboards']),
 (1540,1312,'Prometheus','Alertmanager',['Internal :9093 · local alerts','Test alert delivery verified'])]:
    c.card(x,y,350 if x==1158 else 376,150,title,lines,name)
c.text(1158,1498,'Worker PVCs: Prometheus 5Gi / Grafana 1Gi / Alertmanager 1Gi / Loki 5Gi',17,MUTED,600)
c.text(1158,1528,'Alloy collects Pod logs → Loki :3100 (72h retention) → Grafana Explore',16,MUTED)

c.card(1965,756,550,330,'VM 300 · postgres-01',['192.168.0.115 · 2 vCPU / 4 GiB / 32 GiB','Native PostgreSQL 16 · TCP :5432','Database: budget · owner/login: budget','UFW permits :5432 from .54 / .250 only','SSH :22 from LAN · TLS + SCRAM for DB access','Alembic head: e284ab10c902','8 tables: accounts, users, sessions, budgets,','categories, transactions, login_attempts, alembic_version'],'PostgreSQL')
c.card(1965,1106,550,245,'Database backup automation',['pg_dump custom format → SMB share on TrueNAS','systemd timer: daily 02:00 UTC + up to 5m jitter','Persistent=true → catch-up after downtime','30-day retention configured','Missing-mount guard tested; restore verified','Retention age-based deletion not yet exercised'],'systemd',TEAL)
c.card(1965,1371,550,190,'Runtime / recovery boundaries',['One physical Proxmox host: no host HA','SQLite control plane: one server, no quorum HA','local-path volumes have no storage failover','PostgreSQL and cluster backups are separate'],'Proxmox',ORANGE)
c.rect(60,1620,2480,198,'#E8EFF6');c.label(84,1656,'03   ACCESS DIRECTORY & EVIDENCE BOUNDARY')
c.text(84,1693,'App: https://b2mov-finances.home     Grafana: http://192.168.0.54:30300     Prometheus: http://192.168.0.54:30090',21,INK,600)
c.text(84,1731,'Argo CD: https://192.168.0.54:30443     Direct NodePorts also route via worker IP .250; Argo CD uses a self-signed UI certificate.',18,MUTED)
c.text(84,1767,'Monitoring is Helm-managed, outside the Argo CD application path. Kubernetes Secrets, Git credentials and backup tokens are intentionally omitted.',18,MUTED)
c.save('01-infrastructure.svg')

c=Canvas('02','Delivery, recovery & technology map','Operating model • trust boundaries • verified tests • project technology inventory',2530)
c.label(60,204,'01   CI / CD — CODE AND RELEASE APPROVAL ARE SEPARATE')
stages=[('01','Source change','GitHub',['Codex assists application engineering','Developer commits → application PR']),('02','CI validation','GitHub Actions',['Ruff / pytest / PG; ESLint / Vitest / build','Passing checks → human merges app PR']),('03','Image publishing','Docker',['Push to main → checks → Docker build → GHCR','budget-backend + budget-frontend · sha tags']),('04','Release proposal','Git',['Bot PR changes two Kustomize newTag values','Human reviews and merges into main']),('05','Cluster reconciliation','Argo CD',['Argo polls Git → renders Kustomize','PreSync migration → rollout → health checks'])]
for i,(num,title,logo,lines) in enumerate(stages):
 x=60+i*505;c.card(x,225,460,166,title,lines,logo);c.text(x+425,252,num,14,MUTED,700,'end')
 if i<4:c.arrow(x+460,309,x+498,309)
c.rect(60,410,2480,98,'#EAF6F4','#BEDDD7');c.text(84,446,'RELEASE SAFETY',17,TEAL,700)
c.text(84,480,'Backend and migration share one image tag. Failed PreSync blocks that sync; Git revert restores app versions but does not automatically undo database schema changes.',18,INK)
c.label(60,550,'02   DATA PROTECTION & OPERATING MODEL')
c.card(60,570,790,275,'PostgreSQL · tested recovery',['Database VM → pg_dump -Fc → TrueNAS budget-db-backups share','Schedule: daily 02:00 UTC; persistent timer catches missed runs','Temporary .partial → archive check → rename; fail if share missing','Restore into budget_nas_restore_test verified user/account/transactions','30-day deletion configured; age-based removal not yet tested','Dump protects database data, not the full OS or PostgreSQL role globals'],'PostgreSQL',TEAL)
c.card(885,570,790,275,'K3s · scheduled backup verified',['Daily 02:30 UTC + up to 5m jitter; persistent timer','Stop K3s → archive SQLite, token, config and service files','Restart K3s → copy archive to TrueNAS and compare bytes','Timer catch-up backup verified on 7 November 2026','30-day retention configured; expiry untested','Full isolated cluster restore deferred'],'K3s',TEAL)
c.card(1710,570,830,275,'IaC, access & lifecycle',['Terraform local backend on SMB: /mnt/tfstate/homelab/terraform.tfstate','Ansible: baseline packages, agents, K3s server/join and PostgreSQL','Ansible Vault protects database variables; root-only SMB credentials','SSH keys for operators; read-only Git deploy key for Argo CD','Proxmox is powered down between sessions; cluster returns on startup','GitHub protection rule saved but NOT ENFORCED by current plan'],'Terraform',ORANGE)
c.rect(60,875,2480,118,'#FFF3E8','#E8CBAD');c.text(84,911,'RECOVERY EVIDENCE & OPEN TESTS',17,ORANGE,700)
c.text(84,953,'Grafana SQLite NAS copy checked',18,INK);c.text(560,953,'Loki / Alloy reboot check passed',18,INK);c.text(1090,953,'Full K3s and Grafana restores pending',18,INK);c.text(1770,953,'Retention expiry tests and Telegram deferred',18,INK)
c.label(60,1036,'03   TECHNOLOGY INVENTORY — RUNTIME, TOOLING & SUPPORTING LIBRARIES')
groups=[
 ('FOUNDATION & NETWORK', ['Proxmox','QEMU','Ubuntu','Linux','TrueNAS','Pi-hole','NGINX Proxy Manager','OpenSSL']),
 ('PROVISIONING & CONTAINERS', ['Terraform','Ansible','Docker','containerd','Kubernetes','K3s','Helm','Traefik']),
 ('DELIVERY & OBSERVABILITY', ['Git','GitHub','GitHub Actions','Argo CD','Prometheus','Grafana','Loki','Alloy']),
 ('APPLICATION & BUILD', ['Python','FastAPI','PostgreSQL','SQLAlchemy','Pydantic','React','TypeScript','NGINX']),
 ('FRONTEND TOOLCHAIN & TESTING', ['Node.js','pnpm','Vite','Tailwind CSS','ESLint','Vitest','pytest','Ruff']),
 ('BASE IMAGES & UI LIBRARIES', ['Redis','Debian','Alpine Linux','React Router','TanStack Query','Lucide','Testing Library','Prettier']),
 ('BUILD, PLATFORM & ENGINEERING SUPPORT', ['PostCSS','Autoprefixer','OpenAI Codex','CoreDNS','Kustomize','Alembic','HTTPX','Docker Compose'])]
for row,(title,names) in enumerate(groups):
 y=1060+row*139;c.text(60,y+19,title,15,MUTED,700)
 for i,name in enumerate(names):
  x=60+i*313;c.rect(x,y+35,292,70);c.logo(name,x+16,y+51,36);c.text(x+65,y+79,name,18,INK,600)
c.rect(60,2070,2480,300,'white');c.text(84,2111,'SUPPORTING COMPONENTS, PROTOCOLS & VALIDATION',16,BLUE,700)
c.text(84,2152,'GitHub Container Registry (GHCR) · Buildx · Uvicorn · psycopg · Argon2 · Recharts · cloud-init · QEMU Guest Agent · SMB/CIFS · SSH · TLS · UFW · systemd · SQLite',18,INK)
c.text(84,2188,'metrics-server · local-path provisioner · ServiceLB · kube-state-metrics · node exporter · Prometheus Operator · Alertmanager · Dex · Notifications controller',18,INK)
c.text(84,2234,'Metrics: discovered targets healthy; Grafana CPU / memory history verified. Controlled rule: pending → firing → received by Alertmanager → cleared.',18,INK)
c.text(84,2270,'Prometheus Pod replacement preserved historical metrics and the same PVC. No external notification receiver configured. Helm chart 92.18.0 / Helm 4.3.1.',18,INK)
c.text(84,2320,'Upstream logos embedded offline; text monograms are used only where an upstream SVG could not be obtained. Product marks belong to their respective owners.',16,MUTED)
c.text(84,2348,'Inventory covers directly configured project tools and libraries, not every transitive dependency. No secret values or private source code are embedded.',16,MUTED)
c.save('02-delivery-recovery-technologies.svg')

SOURCES['documentation']='Based on current repository and chat-confirmed operations through 2026-11-07; no fresh remote inspection.'
(OUT/'logo-sources.json').write_text(json.dumps(SOURCES,indent=2),encoding='utf-8')
missing=[k for k,v in LOGOS.items() if not v]
print('Generated diagrams. Logos unavailable:',missing)
(OUT/'index.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><title>Hearth · HomeLab architecture</title><style>body{margin:0;background:#14283f;color:#fff;font:16px Segoe UI,Arial}header{padding:20px 30px;position:sticky;top:0;background:#14283fee;display:flex;align-items:center;gap:20px;z-index:2}button,a{color:white;background:#294861;border:1px solid #587086;padding:10px 16px;border-radius:8px;text-decoration:none;cursor:pointer}button.active{background:#326ce5}main{overflow:auto;padding:20px}img{display:block;width:100%;min-width:1200px;max-width:none;box-shadow:0 10px 50px #0006}span{margin-left:auto;color:#b6cddd}</style><header><b>HEARTH / ARCHITECTURE</b><button class="active" onclick="show(0,this)">Infrastructure</button><button onclick="show(1,this)">Delivery & technologies</button><button onclick="zoom(0.2)">Zoom +</button><button onclick="zoom(-0.2)">Zoom −</button><span>07 Nov 2026 · As built</span></header><main><img id="diagram" src="01-infrastructure.svg"></main><script>let z=1;const files=['01-infrastructure.svg','02-delivery-recovery-technologies.svg'];function show(i,b){document.getElementById('diagram').src=files[i];document.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active')}function zoom(d){z=Math.max(.5,z+d);document.getElementById('diagram').style.width=(z*100)+'%'}</script></html>''',encoding='utf-8')
