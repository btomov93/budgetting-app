"""Generate the standalone source for the revised Hearth topology."""
from pathlib import Path

directory = Path(__file__).resolve().parent
source = (directory / "build_connected.py").read_text(encoding="utf-8")
source = source.split("(P/'index.html').write_text", 1)[0]
source = source.replace("03-connected-infrastructure.svg", "06-hearth-topology.svg")
source = source.replace("hearth-infrastructure.drawio", "hearth-topology.drawio")
source = source.replace("Hearth connected infrastructure", "Hearth home lab topology")
source = source.replace("32,INK,True)", "42,INK,True)", 1)
source = source.replace("as built 07 Nov 2026 · arrows show request, deployment, metrics and backup relationships",
                        "System topology  /  November 2026  /  Network, deployment, observability and recovery")
source = source.replace("TrueNAS · separate physical host", "TrueNAS · storage and LAN services")
source = source.replace("VM 202 · k3s-worker-01',BLUE,'white',sub='.250 · Ubuntu 24.04 · 4 vCPU / 8 GiB / 32 GiB'",
                        "Cluster workloads',BLUE,'white',sub='Logical view · scheduling spans the K3s cluster'")
source = source.replace("K3s agent / containerd','containerd',['Worker runtime · local PVCs']",
                        "VM 202 · K3s worker','containerd',['192.168.0.250 · Ubuntu','containerd · local PVCs']")
source = source.replace("Manual K3s archive", "Daily K3s archive").replace("manual K3s archive", "Daily K3s archive")

# Rounded boundaries and compact color tags keep the nesting visible at fit-to-page.
source = source.replace('rx="6" fill="{fill}"', 'rx="12" fill="{fill}"')
source = source.replace("rounded=0;fillColor={fill}", "rounded=1;arcSize=4;fillColor={fill}")
source = source.replace("stroke-width=\"1.8\"", "stroke-width=\"2.2\"")
source = source.replace("Pending: full K3s and Grafana restores, retention expiry tests, Telegram.",
                        "Recovery scope: full K3s and Grafana restores deferred. Alerts stay local.")

# Stack labels sit on the same baseline and occupy the same width.
source = source.replace("w=270)\nnode('user',760,155", "w=270)\nnode('user',760,175")
source = source.replace("node('operator',60,180", "node('operator',60,175")
source = source.replace("node('dump',1975,1110", "node('dump',1975,1100")
source = source.replace("node('argo',1230,1135", "node('argo',1230,1130")
source = source.replace("node('api',720,1120", "node('api',720,1130")
source = source.replace("node('front',1255,795", "node('front',1255,805")
source = source.replace("node('back',1530,795", "node('back',1530,805")
source = source.replace("node('traefik',790,760", "node('traefik',790,805")
source = source.replace("[(445,835),(780,835)]", "[(445,835),(880,835)]")

# Put short connector labels above the center of their straight runs.
source = source.replace("lw=max(100,len(label)*7.7)", "lw=max(25,len(label)*7.3)")
source = source.replace("edge('front','back',[(1505,855),(1523,855)],TEAL)",
                        "edge('front','back',[(1435,835),(1615,835)],TEAL,'/api',(1505,826))")
source = source.replace("edge('back','db',[(1800,855),(1968,855)]",
                        "edge('back','db',[(1730,835),(2065,835)]")
source = source.replace("edge('traefik','front',[(1055,807),(1248,807)]",
                        "edge('traefik','front',[(965,835),(1345,835)]")
source = source.replace("'Ingress → Service',(1064,798)", "'Ingress → Service',(1050,826)")

output = directory / "hearth_topology.py"
output.write_text(
    '"""Hearth topology. Run this file to export SVG and editable draw.io XML."""\n'
    + source,
    encoding="utf-8",
)
