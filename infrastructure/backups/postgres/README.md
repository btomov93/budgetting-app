# PostgreSQL backups to TrueNAS

## Current setup

- Database VM: postgres-01 / 192.168.0.115
- PostgreSQL database and owner: budget
- NAS share: //192.168.0.10/budget-db-backups
- Mount point: /mnt/budget-db-backups
- Schedule: daily at 02:00 UTC, with up to five minutes of jitter
- Missed scheduled runs are triggered after startup
- Completed backups older than 30 days are removed during successful runs

## NAS mount

Install cifs-utils and create the mount point:

```bash
sudo apt install cifs-utils
sudo mkdir -p /mnt/budget-db-backups
```

Create /etc/samba/budget-backups.credentials as root with mode 600.
Enter the NAS username and password locally. Never commit this file.

```text
username=YOUR_NAS_USER
password=YOUR_NAS_PASSWORD
```

Current /etc/fstab entry:

```fstab
//192.168.0.10/budget-db-backups /mnt/budget-db-backups cifs credentials=/etc/samba/budget-backups.credentials,uid=1000,gid=1000,file_mode=0600,dir_mode=0700,vers=3.1.1,_netdev,nofail,x-systemd.mount-timeout=15s 0 0
```

UID/GID 1000 match the current db account. Verify them before using
this configuration on another machine. NAS permissions must allow writing.

After editing fstab:

```bash
sudo systemctl daemon-reload
sudo mount /mnt/budget-db-backups
findmnt --mountpoint /mnt/budget-db-backups
```

## Install the backup files

Run on postgres-01 from a directory containing the files in this folder:

```bash
sudo install -o root -g root -m 750 \
  budget-db-backup /usr/local/sbin/budget-db-backup

sudo install -o root -g root -m 644 \
  systemd/budget-db-backup.service /etc/systemd/system/

sudo install -o root -g root -m 644 \
  systemd/budget-db-backup.timer /etc/systemd/system/

sudo systemctl daemon-reload
sudo systemctl start budget-db-backup.service &&
sudo systemctl enable --now budget-db-backup.timer
```

Inspect execution and scheduling:

```bash
sudo journalctl -u budget-db-backup.service -n 20 --no-pager
sudo systemctl list-timers --all budget-db-backup.timer --no-pager
```

## Backup behaviour

The script checks the mounted share's source, writes a custom-format
pg_dump to a .partial file, checks its archive listing and renames it
to .dump. On failure, it attempts to remove the partial file.

Archive listing is not a substitute for a restore test.

## Restore test

Use a new, disposable database. Never target the live budget database.

Replace BACKUP_FILENAME.dump with an existing completed backup.
The budget role must already exist.

```bash
sudo -u postgres createdb \
  --template=template0 --owner=budget budget_restore_check

sudo -u postgres pg_restore \
  --exit-on-error --single-transaction \
  --dbname=budget_restore_check \
  < /mnt/budget-db-backups/BACKUP_FILENAME.dump

sudo -u postgres psql -d budget_restore_check \
  -c 'SELECT version_num FROM alembic_version;'

sudo -u postgres psql -d budget_restore_check -c "
SELECT 'users' AS table_name, COUNT(*) FROM users
UNION ALL SELECT 'accounts', COUNT(*) FROM accounts
UNION ALL SELECT 'transactions', COUNT(*) FROM transactions;
"
```

Compare with the expected contents at backup time. Row counts alone
do not prove full application recovery.

## Verified

- Backup creation through the script and systemd service
- Restore from a NAS dump into a separate database
- Missing-mount guard refuses to write into the local mount directory
- Persistent mount and scheduled backup execution after startup

## Limitations

- Database dumps exclude cluster roles and role passwords.
- Credentials must be recovered separately.
- These backups cover PostgreSQL, not K3s or persistent volumes.
- NAS copies alone do not provide an off-site backup.
