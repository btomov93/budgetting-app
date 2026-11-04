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
