# HomeLab monitoring

- Helm chart: prometheus-community/kube-prometheus-stack
- Chart version: 92.18.0
- Release and namespace: monitoring
- Configuration: values.yaml
- Managed manually through Helm; not managed by Argo CD.

## Access

- Grafana: http://192.168.0.54:30300
- Prometheus: http://192.168.0.54:30090
- Prometheus has no authentication. Keep access within the trusted LAN.

## Install or upgrade

From the repository root in WSL:

```bash
scp infrastructure/monitoring/values.yaml \
  ubuntu@192.168.0.54:~/monitoring-values.yaml
```

On k3s-control-01, with Helm installed:

```bash
sudo helm repo add prometheus-community \
  https://prometheus-community.github.io/helm-charts
sudo helm repo update

sudo helm upgrade --install monitoring \
  prometheus-community/kube-prometheus-stack \
  --version 92.18.0 \
  --namespace monitoring \
  --create-namespace \
  --kubeconfig /etc/rancher/k3s/k3s.yaml \
  -f "$HOME/monitoring-values.yaml" \
  --wait \
  --timeout 10m
```

## Storage and retention

Prometheus: 5Gi volume, 3-day retention, 2GB retention target.
Grafana: 1Gi volume.
Alertmanager: 1Gi volume.

These use local-path storage on k3s-worker-01.
Volumes survive Pod replacement but do not provide recovery from worker disk loss.
The requested volume sizes are not guaranteed filesystem quotas.

## Verified

- Monitoring Pods running and PVCs bound.
- Grafana displays cluster CPU and memory metrics.
- No discovered scrape targets failing during verification.
- Controlled test alert fired, reached Alertmanager, and cleared after removal.
- External notifications are not configured; Telegram is deferred.


## Centralised logging

Managed manually through Helm in the monitoring namespace.

| Component | Chart version | Application version | Values file |
|---|---|---|---|
| Loki | grafana-community/loki 21.0.0 | 3.7.9 | loki-values.yaml |
| Alloy | grafana/alloy 1.15.0 | v1.21.3 | alloy-values.yaml |

### Architecture

Kubernetes container logs → Alloy → Loki → Grafana Explore.

- One Alloy Deployment on k3s-worker-01 collects Pod logs from both nodes through the Kubernetes API.
- Host operating-system logs and the dedicated PostgreSQL VM logs are not collected.
- Loki runs on k3s-worker-01 with a 5Gi local-path PVC.
- Log retention is configured for 72 hours.
- Loki remains internal: http://loki.monitoring.svc.cluster.local:3100
- Grafana has a manually configured Loki data source.
- Logs survive Loki Pod replacement; worker-disk loss is not protected.
- Alloy collector state is ephemeral; lossless delivery across restarts is not guaranteed.

### Search logs

In Grafana → Explore, select the Loki data source:

```logql
{namespace="budget", container="backend"}
```

### Verified on 6 November 2026

- Loki and Alloy installed and Ready.
- Grafana successfully connected to Loki.
- Backend logs visible in Grafana.
- Historical logs remained accessible after Loki Pod replacement.

After startup on 7 November 2026, Loki and Alloy returned Ready, Loki’s volume remained bound, and Grafana returned backend logs from before and after the reboot. Log retention expiry remains untested.


## Grafana database recovery

On 7 November 2026, we used SQLite's `.backup` command on
k3s-worker-01 to copy `grafana.db` while Grafana was running.
The backup passed `PRAGMA integrity_check`.

A manual copy is stored in the `grafana/` directory of the
TrueNAS `k3s-backups` share. Its SHA-256 checksum matched the
worker copy. A fresh download passed the SQLite integrity check
and contained three data sources and zero saved dashboards.

This backup covers the Grafana database only. Keep copies
private. The remaining volume files, Prometheus metrics,
Alertmanager state and Loki logs are outside its scope.
Recurring Grafana backups and a full restore remain unverified.
