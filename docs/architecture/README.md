# Hearth HomeLab architecture

As-built documentation snapshot: **7 November 2026**.

## View and export

- [Interactive viewer](index.html): open in a browser; switch sheets and zoom.
- [Connected infrastructure map — SVG](03-connected-infrastructure.svg)
- [Connected infrastructure map — PNG](03-connected-infrastructure.png)
- [Editable connected map — diagrams.net](hearth-infrastructure.drawio): open or import in diagrams.net.
- [Infrastructure and runtime — SVG](01-infrastructure.svg)
- [Infrastructure and runtime — PNG](01-infrastructure.png)
- [Delivery, recovery and technologies — SVG](02-delivery-recovery-technologies.svg)
- [Delivery, recovery and technologies — PNG](02-delivery-recovery-technologies.png)

SVG exports are self-contained and scalable, with embedded logos. PNG exports are high resolution. No network connection is required to view either format.

## Scope and accuracy

The diagrams combine inspected repository configuration with runtime evidence provided by the operator in this chat. They are documentation, not a fresh live audit. Earlier memory records contain obsolete VM IP addresses; the diagrams use the newer, verified .54 / .250 / .115 topology.

The main connected map uses nested physical-host, VM, cluster and namespace boundaries with routed arrows. Two companion sheets preserve the detailed inventory:

1. Physical hosts, VM sizing, namespaces, network addresses, application traffic, observability and storage.
2. CI/CD, recovery, operating constraints, technology marks and supporting components.

Monitoring and logging are managed through Helm. Loki and Alloy returned Ready after reboot, and Grafana could query backend logs from before and after startup. The K3s timer completed its scheduled catch-up backup to TrueNAS. A separate Grafana SQLite copy was retrieved from TrueNAS and passed an integrity check. Full cluster and Grafana restores, retention expiry tests and Telegram remain pending.

The database VM runs UFW, with SSH allowed from the LAN and PostgreSQL restricted to the two K3s nodes. GitHub branch protection is saved but not enforced by the account plan. Local persistent volumes are not replicated or included in the K3s archive. The PostgreSQL dump does not include role globals.

Pod placement is a last-observed/configured snapshot. Only the monitoring components with explicit node selectors are pinned to the worker. Other eligible Pods may move between nodes.

## Logo assets

Assets come from Devicon, Simple Icons, CNCF artwork and upstream project repositories. Exact successful URLs are recorded in [logo-sources.json](logo-sources.json). Marks remain the property of their owners. OpenAI's mark labels Codex; Prometheus's mark identifies the related Alertmanager component. Kustomize and Alembic are clearly named text tiles because a suitable upstream SVG was not obtained; no substitute vendor logo is presented as theirs.

The inventory includes directly configured infrastructure, application and developer tooling. It does not claim to enumerate every transitive dependency. Supporting tools without a dedicated mark are listed by name.

## Updating

`build_diagrams.py` generates the two companion SVG diagrams. Existing logo files are reused offline; missing logos are downloaded from the URLs in that script. Run `build_connected.py` afterwards to generate the connected SVG, editable diagrams.net document and updated viewer. `render.cjs` uses Playwright with locally installed Chrome to export all three PNGs and check text against canvas boundaries. Its Playwright module path reflects the authoring environment and can be changed to a local installation.

Before publishing a new snapshot, verify changed IPs, deployment ownership, retention, resource settings and recovery status. The diagrams contain private LAN addressing but no credentials. No deployment, commit or push is performed by the generator.
