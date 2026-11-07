# K3s SQLite backups

## Current setup

- Control plane: k3s-control-01 / 192.168.0.54
- K3s version at verification: v1.36.5+k3s1
- Datastore: SQLite
- Local archives: /var/backups/k3s
- NAS share: //192.168.0.10/k3s-backups
- Mount point: /mnt/k3s-backups
- Schedule: daily at 02:30 UTC, with up to five minutes of jitter
- Persistent timer catches missed scheduled runs after startup
- Completed archives older than 30 days are removed after successful backups

Each backup briefly stops and restarts K3s. The control plane is
unavailable during the archive operation. This is intended for this
single-control-plane HomeLab.

## Included

- /var/lib/rancher/k3s/server/db
- /var/lib/rancher/k3s/server/token
- /etc/rancher/k3s
- K3s systemd service and environment file

Archives contain sensitive cluster data and credentials.
Never commit archives or NAS credentials to Git.

## NAS mount

Install cifs-utils and create the mount point:

```bash
sudo apt install cifs-utils
sudo mkdir -p /mnt/k3s-backups /etc/samba
```

Create /etc/samba/k3s-backups.credentials locally, owned by root
with mode 600:

```text
username=YOUR_NAS_USER
password=YOUR_NAS_PASSWORD
```

Add this single line to /etc/fstab:

```fstab
//192.168.0.10/k3s-backups /mnt/k3s-backups cifs credentials=/etc/samba/k3s-backups.credentials,uid=0,gid=0,file_mode=0600,dir_mode=0700,vers=3.1.1,_netdev,nofail,x-systemd.mount-timeout=15s 0 0
```

Then:

```bash
sudo systemctl daemon-reload
sudo mount /mnt/k3s-backups
findmnt --mountpoint /mnt/k3s-backups
```

## Install

Run on the control VM from a directory containing this folder's files:

```bash
sudo install -o root -g root -m 750 \
  k3s-backup /usr/local/sbin/k3s-backup

sudo install -o root -g root -m 644 \
  systemd/k3s-backup.service /etc/systemd/system/

sudo install -o root -g root -m 644 \
  systemd/k3s-backup.timer /etc/systemd/system/

sudo systemd-analyze verify \
  /etc/systemd/system/k3s-backup.service \
  /etc/systemd/system/k3s-backup.timer

sudo systemctl daemon-reload
sudo systemctl start k3s-backup.service &&
sudo systemctl enable --now k3s-backup.timer
```

## Behaviour

The script:
1. Prevents overlapping executions with flock.
2. Checks that the expected NAS share is mounted and K3s is active.
3. Stops K3s and archives the database, token and configuration locally.
4. Restarts K3s before transferring the archive.
5. Checks archive readability and compares the NAS copy byte-for-byte.
6. Removes completed archives older than 30 days.

An exit trap attempts to restart K3s if the archive operation fails.
It cannot protect against power loss or forced termination with SIGKILL.
A local archive remains available if NAS copying fails after local creation.

## Checks

```bash
sudo journalctl -u k3s-backup.service -n 25 --no-pager
sudo systemctl list-timers --all k3s-backup.timer --no-pager
sudo systemctl is-active k3s
sudo k3s kubectl get nodes
```

## Verification status — 6 November 2026

- Manual script execution and NAS byte comparison passed.
- Systemd service execution passed.
- K3s restarted and both nodes returned Ready.
- On 7 November 2026, the timer triggered at 19:18:40 UTC and the service verified the TrueNAS archive at 19:18:51 UTC.
- Retention syntax checked; aged-file deletion not yet exercised.
- Earlier manual archive passed SQLite integrity checking.
- Full cluster restoration remains untested.

## Recovery boundaries

The server token must accompany the matching database backup.
Keep a record of the K3s version associated with each recovery archive.

These archives exclude:
- PostgreSQL, which has separate backups
- Persistent-volume contents, including monitoring and logging data
- VM operating system and K3s executable

Test restoration only in an isolated environment.
Never start a restored clone on the live cluster network.
Archive readability and matching copies do not prove full recoverability.
