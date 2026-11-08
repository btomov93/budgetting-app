from pathlib import Path
import base64,html,xml.etree.ElementTree as E

P=Path(__file__).resolve().parent
W,H=2460,2200
INK='#24384A';GRAY='#607587';BLUE='#326CE5';TEAL='#008A80';PURPLE='#8257B2';AMBER='#B66B16'
parts=[f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="100%" height="100%" fill="white"/><defs>']
for i,col in enumerate([GRAY,BLUE,TEAL,PURPLE,AMBER]):parts.append(f'<marker id="arr{i}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="{col}"/></marker>')
parts+=['</defs>']
mx=E.Element('mxfile',host='app.diagrams.net',version='24.0.0');dia=E.SubElement(mx,'diagram',name='Hearth connected infrastructure',id='hearth');model=E.SubElement(dia,'mxGraphModel',dx='2460',dy='2060',grid='1',gridSize='10',page='1',pageWidth=str(W),pageHeight=str(H));root=E.SubElement(model,'root');E.SubElement(root,'mxCell',id='0');E.SubElement(root,'mxCell',id='1',parent='0')
counter=0
def cell(value,style,x,y,w,h):
 global counter
 counter+=1;ident='c'+str(counter)
 c=E.SubElement(root,'mxCell',id=ident,value=value,style=style,vertex='1',parent='1');E.SubElement(c,'mxGeometry',x=str(x),y=str(y),width=str(w),height=str(h),attrib={'as':'geometry'});return ident
def txt(x,y,text,size=18,color=INK,bold=False,anchor='start'):
 parts.append(f'<text x="{x}" y="{y}" font-family="Segoe UI,Arial,sans-serif" font-size="{size}" fill="{color}" font-weight="{700 if bold else 400}" text-anchor="{anchor}">{html.escape(text)}</text>')
 cell(text,f'text;html=0;align={"center" if anchor=="middle" else "left"};verticalAlign=middle;whiteSpace=wrap;fontFamily=Helvetica;fontSize={size};fontColor={color};fontStyle={1 if bold else 0};',x-160 if anchor=='middle' else x,y-size,320 if anchor=='middle' else 1400,size+8)
def box(x,y,w,h,title,color=BLUE,fill='none',dash=False,sub=''):
 parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{fill}" stroke="{color}" stroke-width="1.7"'+(' stroke-dasharray="9 6"' if dash else '')+'/>')
 cell('',f'rounded=0;fillColor={fill};strokeColor={color};strokeWidth=2;dashed={int(dash)};',x,y,w,h)
 txt(x+18,y+30,title,20,color,True)
 if sub:txt(x+18,y+55,sub,15,GRAY)
def data(slug):
 if slug=='users':
  svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="none" stroke="#24384A" stroke-width="3"><circle cx="32" cy="15" r="9"/><path d="M15 57v-9a17 17 0 0134 0v9z"/><circle cx="10" cy="22" r="6"/><circle cx="54" cy="22" r="6"/><path d="M1 46v-5a10 10 0 0116-8M63 46v-5a10 10 0 00-16-8"/></g></svg>'
  return 'data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()
 f=P/'logos'/(slug+'.svg')
 return 'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() if f.exists() else ''
nodes={}
def node(key,x,y,title,slug,lines=(),w=220):
 # Icon-centred components, no dashboard-style cards.
 uri=data(slug)
 if uri:parts.append(f'<image x="{x+w/2-27}" y="{y}" width="54" height="54" xlink:href="{uri}"/>')
 else:parts.append(f'<rect x="{x+w/2-25}" y="{y}" width="50" height="50" rx="8" fill="#EAF0F8"/>')
 ident=cell('',f'shape=image;imageAspect=1;aspect=fixed;image={uri};',x+w/2-27,y,54,54)
 txt(x+w/2,y+79,title,19,INK,True,'middle')
 for i,line in enumerate(lines):txt(x+w/2,y+105+i*23,line,15,GRAY,False,'middle')
 nodes[key]=(x,y,w,115+len(lines)*23,ident)
def edge(a,b,points,color=GRAY,label='',labelxy=None,dash=False):
 idx=[GRAY,BLUE,TEAL,PURPLE,AMBER].index(color)
 d='M'+' L'.join(f'{x},{y}' for x,y in points)
 parts.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.8" marker-end="url(#arr{idx})" stroke-linejoin="round"'+(' stroke-dasharray="6 5"' if dash else '')+'/>')
 global counter
 counter+=1
 c=E.SubElement(root,'mxCell',id='e'+str(counter),value=label,edge='1',parent='1',source=nodes[a][4] if a in nodes else '',target=nodes[b][4] if b in nodes else '',style=f'edgeStyle=orthogonalEdgeStyle;rounded=1;html=0;endArrow=block;strokeColor={color};strokeWidth=2;dashed={int(dash)};fontSize=14;labelBackgroundColor=#FFFFFF;')
 g=E.SubElement(c,'mxGeometry',relative='1',attrib={'as':'geometry'});arr=E.SubElement(g,'Array',attrib={'as':'points'})
 for x,y in points[1:-1]:E.SubElement(arr,'mxPoint',x=str(x),y=str(y))
 if label and labelxy:
  x,y=labelxy;lw=max(100,len(label)*7.7)
  parts.append(f'<rect x="{x-8}" y="{y-18}" width="{lw+16}" height="25" rx="3" fill="white"/>');txt(x,y,label,15,color)

txt(50,52,'HEARTH / HOMELAB INFRASTRUCTURE',32,INK,True)
txt(50,85,'Connected architecture · as built 07 Nov 2026 · arrows show request, deployment, metrics and backup relationships',18,GRAY)

# Outer boundaries first, so connectors/components remain legible.
box(45,425,2370,1440,'PRIVATE HOME NETWORK · 192.168.0.0/24',GRAY,'#FCFDFE')
box(75,505,490,1120,'TrueNAS · separate physical host',TEAL,'#F5FBFA',sub='192.168.0.10 · DNS / reverse proxy / backups')
box(610,505,1770,1120,'Proxmox VE · home-lab',GRAY,'#F9FAFC',sub='192.168.0.155:8006 · vmbr0 · local-lvm disks · single physical failure domain')
box(645,590,1230,995,'K3s cluster · v1.36.5+k3s1',BLUE,'#F4F8FE',True)
box(675,665,480,610,'VM 201 · k3s-control-01',BLUE,'white',sub='.54 · Ubuntu 24.04 · 2 vCPU / 4 GiB / 32 GiB')
box(1200,665,640,610,'VM 202 · k3s-worker-01',BLUE,'white',sub='.250 · Ubuntu 24.04 · 4 vCPU / 8 GiB / 32 GiB')
box(1905,665,440,610,'VM 300 · postgres-01',TEAL,'white',sub='.115 · Ubuntu 24.04 · 2 vCPU / 4 GiB / 32 GiB')
box(1220,735,600,330,'namespace: budget',TEAL,'#F5FBFA',True)
box(1220,1095,300,170,'namespace: argocd',BLUE,'#F8FAFE',True)
box(675,1310,1165,245,'namespace: monitoring · Helm-managed · persistent services on worker',AMBER,'#FFFCF7',True)

node('operator',60,180,'Developer / operator','ubuntu',['Windows + Ubuntu WSL','Git · Docker / Compose · SSH'],w=270)
node('user',760,155,'LAN users','users',['Browser · trusted local CA'],w=220)
node('github',1250,175,'Private GitHub repository','github',['btomov93/budgetting-app','PR / main / release manifest'],w=270)
node('actions',1630,175,'GitHub Actions','githubactions',['Lint → tests → Docker build','Create release PR'],w=260)
node('ghcr',2045,175,'Private GHCR images','docker',['backend + frontend','sha-<Git commit SHA>'],w=260)
edge('operator','github',[(330,205),(460,205),(460,125),(1385,125),(1385,168)],BLUE,'Git push / application PR',(620,117))
edge('github','actions',[(1520,205),(1620,205)],BLUE,'CI',(1555,197))
edge('actions','ghcr',[(1890,205),(2035,205)],BLUE,'push images',(1908,197))
edge('actions','github',[(1760,333),(1760,365),(1450,365),(1450,333)],BLUE,'Release PR → human review / merge',(1480,357),True)

node('dns',200,585,'Pi-hole DNS','pihole',['b2mov-finances.home → .10',':53 · admin :20720'],w=240)
node('npm',200,805,'NGINX Proxy Manager','nginxproxymanager',['HTTPS :443 · HTTP → HTTPS','TLS terminates here · admin :30020'],w=240)
node('tfstate',200,1080,'Terraform state share','terraform',['SMB project-tfstate','WSL mount: /mnt/tfstate'],w=240)
node('nasbackup',200,1365,'TrueNAS backup shares','truenas',['budget-db-backups / k3s-backups','DB dumps + cluster archive'],w=240)

node('traefik',790,760,'Traefik / Ingress','traefikproxy',['b2mov-finances.home','HTTP :80 · ServiceLB on both nodes'],w=260)
node('argo',1230,1135,'Argo CD','argo',['Auto-sync ON · HTTPS :30443'],w=270)
node('platform',790,967,'Cluster services','kubernetes',['CoreDNS · metrics-server','local-path storage provisioner'],w=260)
node('api',720,1120,'K3s API + SQLite','k3s',['API :6443 · state.db + WAL','Token required for recovery'],w=260)
node('front',1255,795,'Frontend','react',['NGINX :80 · /api → backend','Service: budget-frontend'],w=250)
node('back',1530,795,'Backend','fastapi',['FastAPI :8000 · Python / Uvicorn','Service: budget-backend-test'],w=270)
node('migration',1420,955,'Alembic migration Job','python',['PreSync · same backend image tag'],w=290)
node('agent',1540,1130,'K3s agent / containerd','containerd',['Worker runtime · local PVCs'],w=280)
node('db',1975,805,'PostgreSQL 16','postgresql',['budget database · TLS + SCRAM','UFW :5432 from .54 and .250 only'],w=290)
node('dump',1975,1110,'pg_dump + systemd timer','systemd',['02:00 UTC + jitter; catch-up','30-day retention · mount guard'],w=290)
node('prom',680,1380,'Prometheus','prometheus',['NodePort :30090','5Gi PVC · retention 3d'],w=220)
node('graf',910,1380,'Grafana','grafana',['NodePort :30300','1Gi PVC · Explore'],w=220)
node('alert',1140,1380,'Alertmanager','prometheus',['Internal :9093','1Gi PVC · local alerts'],w=220)
node('loki',1370,1380,'Loki','grafana',['Internal :3100 · 5Gi PVC','72h log retention'],w=220)
node('alloy',1600,1380,'Alloy','grafana',['Reads Pod logs via API','Both K3s nodes'],w=220)

# Explicit, routed connections. Network, delivery and monitoring use distinct lanes.
edge('user','dns',[(825,284),(825,365),(320,365),(320,578)],TEAL,'DNS lookup → private .10 address',(355,357))
edge('user','npm',[(870,285),(870,465),(585,465),(585,880),(445,880)],TEAL,'HTTPS :443',(600,457))
edge('npm','traefik',[(445,835),(780,835)],TEAL,'HTTP :80 · Host preserved',(570,827))
edge('traefik','front',[(1055,807),(1248,807)],TEAL,'Ingress → Service',(1064,798))
edge('front','back',[(1505,855),(1523,855)],TEAL)
edge('back','db',[(1800,855),(1968,855)],TEAL,'TLS :5432',(1838,846))
edge('migration','db',[(1710,1025),(1870,1025),(1870,955),(2070,955)],TEAL,'alembic upgrade head',(1905,1017))
edge('github','argo',[(1385,330),(1385,390),(1180,390),(1180,1162),(1223,1162)],BLUE,'Read-only Git / Kustomize',(1150,411),True)
edge('argo','migration',[(1500,1190),(1530,1190),(1530,1090)],BLUE,'1 · migrate',(1545,1105),True)
edge('argo','front',[(1227,1210),(1190,1210),(1190,970),(1360,970),(1360,951)],BLUE,'2 · apply specs',(1215,962),True)
edge('agent','ghcr',[(1815,1160),(1858,1160),(1858,445),(2170,445),(2170,332)],BLUE,'containerd pulls private images · imagePullSecret',(1655,437),True)
edge('agent','api',[(1680,1260),(1680,1285),(990,1285),(990,1220)],BLUE,'agent ↔ API',(1050,1277),True)
edge('prom','api',[(790,1375),(790,1306),(750,1306),(750,1270)],AMBER,'scrape nodes / kubelet / API / exporters',(688,1302),True)
edge('prom','agent',[(860,1380),(860,1300),(1800,1300),(1800,1265)],AMBER,'scrape worker / exporters',(1420,1292),True)
edge('graf','prom',[(988,1407),(824,1407)],AMBER,'metrics query',(854,1398))
edge('graf','loki',[(1020,1378),(1020,1373),(1480,1373),(1480,1378)],AMBER,'log query',(1230,1367))
edge('alloy','loki',[(1678,1407),(1514,1407)],AMBER,'push logs',(1550,1398))
edge('prom','alert',[(790,1518),(790,1541),(1250,1541),(1250,1518)],AMBER,'firing alerts',(970,1534))
edge('db','dump',[(2120,970),(2120,1103)],PURPLE,'custom-format dump',(2138,1057))
edge('dump','nasbackup',[(2265,1185),(2360,1185),(2360,1680),(455,1680),(455,1440),(443,1440)],PURPLE,'SMB :445 · daily PostgreSQL backups',(1360,1671))
edge('api','nasbackup',[(720,1220),(590,1220),(590,1410),(447,1410)],PURPLE,'Daily K3s archive',(603,1210),True)
edge('operator','tfstate',[(175,330),(65,330),(65,1150),(195,1150)],PURPLE,'SMB state',(79,1040),True)

# Management/physical notes do not imply an additional cluster or deployed log platform.
txt(95,1588,'TrueNAS UI :8080 / :8443 · authenticated SMB shares',15,GRAY)
txt(665,1607,'CoreDNS · metrics-server · local-path provisioner · node exporter per node · kube-state-metrics',15,GRAY)
box(85,1740,730,95,'OPERATIONS',GRAY,'white')
txt(105,1801,'Terraform → Proxmox API  |  Ansible → SSH :22  |  Helm → K3s API',17,GRAY)
box(850,1740,790,95,'RECOVERY STATUS',PURPLE,'white')
txt(870,1801,'PostgreSQL restore tested · K3s timer and Grafana NAS copy verified',17,GRAY)
box(1675,1740,700,95,'ISOLATED TEST VM 401',GRAY,'white',True)
txt(1695,1801,'k3s-restore-test · stopped · NIC disconnected · no auto-start',17,GRAY)
txt(60,1911,'CONNECTION LEGEND',17,INK,True)
for x,col,label in [(60,TEAL,'Application / DNS'),(560,BLUE,'GitOps / management'),(1120,AMBER,'Metrics / logs / alerts'),(1660,PURPLE,'State / backups')]:
 parts.append(f'<line x1="{x}" y1="1940" x2="{x+65}" y2="1940" stroke="{col}" stroke-width="3"/>');txt(x+80,1947,label,18,INK)
txt(60,1990,'Solid = direct flow  ·  dashed = logical control / collection relationship  ·  arrows indicate initiator or data direction as labelled',16,GRAY)
txt(60,2024,'Pending: full K3s and Grafana restores, retention expiry tests, Telegram.  TLS terminates at NPM; backend → PostgreSQL uses TLS.',16,GRAY)
txt(60,2070,'TECHNOLOGY MARKS · full application and tooling inventory on the companion sheet',16,INK,True)
for i,(slug,label) in enumerate([('proxmox','Proxmox'),('truenas','TrueNAS'),('kubernetes','Kubernetes'),('k3s','K3s'),('terraform','Terraform'),('ansible','Ansible'),('helm','Helm'),('argo','Argo CD'),('docker','Docker'),('nginx','NGINX'),('openssl','OpenSSL'),('sqlite','SQLite'),('react','React'),('typescript','TypeScript'),('vite','Vite'),('postgresql','PostgreSQL')]):
 x=100+i*149
 uri=data(slug)
 parts.append(f'<image x="{x-21}" y="2093" width="42" height="42" xlink:href="{uri}"/>')
 cell('',f'shape=image;imageAspect=1;image={uri};',x-21,2093,42,42)
 txt(x,2158,label,14,GRAY,False,'middle')
parts.append('</svg>');(P/'03-connected-infrastructure.svg').write_text('\n'.join(parts),encoding='utf-8')
E.ElementTree(mx).write(P/'hearth-infrastructure.drawio',encoding='utf-8',xml_declaration=True)
(P/'index.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><title>Hearth · Connected architecture</title><style>body{margin:0;background:#14283f;color:#fff;font:16px Segoe UI,Arial}header{padding:16px 24px;position:sticky;top:0;background:#14283ff5;display:flex;flex-wrap:wrap;align-items:center;gap:12px;z-index:2}button,a{color:white;background:#294861;border:1px solid #587086;padding:10px 14px;border-radius:6px;text-decoration:none;cursor:pointer}button.active{background:#326ce5}main{overflow:auto;padding:20px}img{display:block;width:100%;min-width:1100px;max-width:none;background:white}span{margin-left:auto;color:#b6cddd}</style><header><b>HEARTH / ARCHITECTURE</b><button class="active" onclick="show(0,this)">Connected map</button><button onclick="show(1,this)">Runtime details</button><button onclick="show(2,this)">CI/CD &amp; technologies</button><button onclick="zoom(.25)">Zoom +</button><button onclick="zoom(-.25)">Zoom −</button><a href="hearth-infrastructure.drawio" download>Editable diagram</a><span>07 Nov 2026</span></header><main><img id="diagram" alt="Hearth HomeLab infrastructure diagram" src="03-connected-infrastructure.svg"></main><script>let z=1;const files=['03-connected-infrastructure.svg','01-infrastructure.svg','02-delivery-recovery-technologies.svg'];function show(i,b){document.getElementById('diagram').src=files[i];document.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active')}function zoom(d){z=Math.max(.5,z+d);document.getElementById('diagram').style.width=(z*100)+'%'}</script></html>''',encoding='utf-8')
print('Wrote connected SVG and editable diagrams.net document')
