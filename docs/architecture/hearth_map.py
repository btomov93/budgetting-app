"""Generate the Hearth infrastructure map. Run with Python 3."""
from base64 import b64encode
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
W, H = 1920, 1280
COLORS = {"app": "#08776c", "git": "#285db4", "obs": "#a95312", "backup": "#7849a0"}
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Segoe UI,Arial,sans-serif"><title>Hearth home lab infrastructure</title><defs>']
for key, color in COLORS.items():
    svg.append(f'<marker id="{key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="{color}"/></marker>')
svg.append('</defs>')


def rect(x, y, w, h, fill, stroke="none", radius=10, dash=""):
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="1.5" stroke-dasharray="{dash}"/>')


def text(x, y, value, size=15, color="#475a72", weight=400, anchor="start"):
    svg.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}" text-anchor="{anchor}">{escape(value)}</text>')


def icon(x, y, slug, size=30):
    data = b64encode((HERE / "logos" / f"{slug}.svg").read_bytes()).decode()
    svg.append(f'<image x="{x}" y="{y}" width="{size}" height="{size}" href="data:image/svg+xml;base64,{data}"/>')


def zone(x, y, w, h, title, fill, stroke, dash=""):
    rect(x, y, w, h, fill, stroke, 12, dash)
    text(x+16, y+26, title, 15, "#263c59", 700)


def node(x, y, title, detail, extra, slug, w=205):
    rect(x, y, w, 84, "#fff", "#b9c9db", 9)
    if slug:
        icon(x+12, y+10, slug, 25)
    text(x+(45 if slug else 13), y+29, title, 16, "#172c46", 700)
    text(x+13, y+53, detail, 13)
    text(x+13, y+72, extra, 12)


def wire(kind, points, caption="", at=None, dashed=False):
    assert all(a[0] == b[0] or a[1] == b[1] for a, b in zip(points, points[1:]))
    color = COLORS[kind]
    coordinates = " ".join(f"{x},{y}" for x, y in points)
    dash = ' stroke-dasharray="6 5"' if dashed else ""
    svg.append(f'<polyline points="{coordinates}" fill="none" stroke="{color}" stroke-width="2.1" stroke-linejoin="round" marker-end="url(#{kind})"{dash}/>')
    if caption:
        x, y = at
        text(x, y, caption, 12, color, 600, "middle")


rect(0, 0, W, H, "#fff", radius=0)
text(48, 42, "HEARTH   /   SYSTEM ARCHITECTURE", 16, "#285db4", 700)
text(48, 94, "From browser to database", 46, "#172c46", 700)
text(48, 124, "Home lab topology  •  Application traffic, GitOps, observability and recovery", 18)
text(1872, 94, "AS BUILT  /  NOV 2026", 15, "#475a72", 700, "end")

zone(48, 146, 430, 140, "LAN CLIENTS", "#f7fafc", "#c2cddd")
zone(502, 146, 1370, 140, "GITHUB  /  PRIVATE DELIVERY", "#f3f7fd", "#b9cbe4")
zone(48, 324, 1824, 790, "PRIVATE HOME NETWORK  •  192.168.0.0/24", "#f8fafc", "#9dadc1")
zone(68, 374, 286, 705, "TRUENAS  •  192.168.0.10", "#eef8f5", "#83b9ac")
zone(380, 374, 1472, 705, "PROXMOX VE  •  HOME-LAB  •  192.168.0.155", "#f0f4fa", "#9bb0cc")
zone(400, 418, 1106, 645, "K3S CLUSTER  •  v1.36.5+k3s1", "#f7faff", "#7197ce", "7 5")
zone(1530, 418, 302, 472, "VM 300  •  POSTGRES-01", "#f0f8f5", "#83b9ac")
zone(424, 470, 1058, 136, "INGRESS AND APPLICATION  /  BUDGET NAMESPACE", "#edf8f5", "#a3cbbc")
zone(424, 628, 1058, 136, "GITOPS AND K3S NODES", "#eef4ff", "#9db9df")
zone(424, 810, 1058, 202, "MONITORING NAMESPACE  /  HELM MANAGED", "#fff7ed", "#dab390")

node(72, 188, "LAN browser", "b2mov-finances.home", "Trusts HomeLab Root CA", None, 177)
node(278, 188, "Developer", "Windows / Ubuntu WSL", "Git · Docker · SSH", "ubuntu", 177)
for x, title, detail, extra, slug in [
    (526, "GitHub repository", "Feature branch and code PR", "Human review → merge to main", "github"),
    (860, "GitHub Actions", "Lint, test and build", "PostgreSQL integration tests", "githubactions"),
    (1194, "GHCR", "Private app images", "Backend + frontend · SHA tags", "docker"),
    (1528, "Release PR", "Bot updates Kustomize tags", "Human merge sets live version", "github"),
]:
    node(x, 188, title, detail, extra, slug, 230)

node(94, 423, "Pi-hole DNS", "DNS :53 · returns .10", "Private hostname resolution", "pihole", 234)
node(94, 518, "NGINX Proxy Manager", "HTTPS :443 · HTTP redirect", "TLS termination · local CA", "nginxproxymanager", 234)
node(94, 705, "Terraform state", "SMB project-tfstate", "Mounted from Ubuntu WSL", "terraform", 234)
node(94, 938, "TrueNAS backups", "SMB :445 · separate shares", "PostgreSQL · K3s · Grafana", "truenas", 234)

node(446, 510, "Traefik", "Ingress :80 · app hostname", "ServiceLB on both nodes", "traefikproxy")
node(790, 510, "Frontend", "budget-frontend :80", "React · NGINX · /api proxy", "react")
node(1134, 510, "Backend", "budget-backend-test :8000", "FastAPI · Uvicorn · Python", "fastapi")
node(1570, 510, "PostgreSQL 16", "192.168.0.115:5432 · TLS", "SCRAM · UFW allows K3s nodes", "postgresql", 222)
node(1570, 705, "PostgreSQL backup", "02:00 UTC + jitter · pg_dump", "30-day retention · systemd", "systemd", 222)

node(446, 667, "Argo CD", "Auto-sync main · UI :30443", "Prune and self-heal disabled", "argo")
node(708, 667, "Alembic PreSync", "Matching backend image", "Runs before workload updates", "python")
node(970, 667, "VM 201 · Control", "192.168.0.54 · API :6443", "Ubuntu · SQLite datastore", "k3s")
node(1232, 667, "VM 202 · Worker", "192.168.0.250 · Ubuntu", "containerd · local-path PVCs", "containerd", 226)
for x, title, detail, extra, slug in [
    (446, "Prometheus", ":30090 · 5 GiB PVC", "3-day / 2 GB retention", "prometheus"),
    (650, "Alertmanager", "Internal :9093 · 1 GiB", "Local alerts", "prometheus"),
    (854, "Grafana", ":30300 · 1 GiB PVC", "Dashboards and Explore", "grafana"),
    (1058, "Loki", "Internal :3100 · 5 GiB", "72-hour log retention", "grafana"),
    (1262, "Grafana Alloy", "Reads Kubernetes Pod logs", "Pushes to Loki", "grafana"),
]:
    node(x, 868, title, detail, extra, slug, 179)
text(446, 997, "Node exporters · kube-state-metrics · CoreDNS · metrics-server", 13)
text(440, 1042, "Terraform provisions Proxmox VMs  •  Ansible configures Ubuntu over SSH  •  Helm installs monitoring", 14)
text(1550, 467, "Ubuntu 24.04  /  Dedicated database VM", 13)
text(1550, 833, "PostgreSQL restore tested", 15, COLORS["backup"], 700)
text(1550, 859, "Full K3s and Grafana restores deferred", 13)

wire("app", [(126,272),(126,300),(58,300),(58,465),(94,465)], "DNS :53", (92,295))
wire("app", [(194,272),(194,305),(372,305),(372,620),(211,620),(211,602)], "HTTPS :443", (287,299))
wire("app", [(328,552),(446,552)], "HTTP :80", (386,544))
wire("app", [(651,552),(790,552)], "Ingress", (720,544))
wire("app", [(995,552),(1134,552)], "/api", (1064,544))
wire("app", [(1339,552),(1570,552)], "TLS :5432", (1454,544))
wire("git", [(455,230),(526,230)], "push", (490,222))
wire("git", [(756,230),(860,230)], "CI", (808,222))
wire("git", [(1090,230),(1194,230)], "publish", (1142,222))
wire("git", [(975,272),(975,305),(1643,305),(1643,272)], "After both images are published", (1312,299), True)
wire("git", [(1758,230),(1862,230),(1862,359),(414,359),(414,709),(446,709)], "Argo CD tracks the merged release on main", (1128,351), True)
wire("git", [(651,709),(708,709)], "PreSync", (680,701))
wire("git", [(810,667),(810,616),(892,616),(892,594)], "Rollout after migration", (972,620), True)
wire("app", [(913,724),(935,724),(935,758),(1516,758),(1516,579),(1570,579)], "", dashed=True)
wire("git", [(1376,667),(1376,653),(1494,653),(1494,312),(1309,312),(1309,272)], "", dashed=True)
text(1408, 645, "Pull images", 12, COLORS["git"], 600)
wire("obs", [(510,868),(510,792),(1068,792),(1068,751)], "Scrape cluster metrics", (760,785), True)
wire("obs", [(625,911),(650,911)])
wire("obs", [(943,868),(943,850),(535,850),(535,868)], "Metrics query", (735,844))
wire("obs", [(1033,911),(1058,911)])
wire("obs", [(1262,911),(1237,911)])
wire("backup", [(1680,594),(1680,705)], "pg_dump", (1715,655))
wire("backup", [(1680,789),(1680,1056),(214,1056),(214,1022)], "Daily PostgreSQL dump to SMB", (1320,1050))
wire("backup", [(1088,751),(1088,774),(366,774),(366,960),(328,960)], "Daily SQLite archive + token + config", (720,769), True)
wire("backup", [(943,952),(943,975),(370,975),(370,991),(328,991)], "Verified Grafana SQLite copy", (680,969), True)

for i, (kind, label) in enumerate([("app","Application / DNS"),("git","GitOps / images"),("obs","Metrics / logs / alerts"),("backup","State / backups")]):
    x = 48+i*320
    wire(kind, [(x,1143),(x+38,1143)])
    text(x+50, 1148, label, 15)
text(48, 1185, "IMPLEMENTATION STACK", 14, "#172c46", 700)
for i, (slug, name) in enumerate([("terraform","Terraform"),("ansible","Ansible"),("helm","Helm"),("nginx","NGINX"),("typescript","TypeScript"),("vite","Vite"),("tailwindcss","Tailwind CSS"),("sqlalchemy","SQLAlchemy"),("pytest","pytest"),("vitest","Vitest"),("openssl","OpenSSL")]):
    x = 48+i*166
    icon(x, 1202, slug, 23)
    text(x+31, 1219, name, 14)
text(48, 1255, "Boundaries show physical hosts and logical namespaces. Dashed routes show control, collection or backup relationships.", 14)
svg.append("</svg>")
(HERE / "hearth-system-map.svg").write_text("\n".join(svg), encoding="utf-8")
