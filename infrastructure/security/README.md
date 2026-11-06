# Database VM firewall

Host: postgres-01 / 192.168.0.115

UFW is enabled at startup with:
- Default incoming: deny
- Default outgoing: allow
- TCP 22: allowed from 192.168.0.0/24
- TCP 5432: allowed from 192.168.0.54 and 192.168.0.250

PostgreSQL additionally requires TLS and SCRAM authentication
for remote budget-user connections to the budget database.

## Reproduce

Run on the database VM. Keep the existing SSH session open
and confirm the management subnet before enabling UFW.

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 192.168.0.0/24 to any port 22 proto tcp
sudo ufw allow from 192.168.0.54 to any port 5432 proto tcp
sudo ufw allow from 192.168.0.250 to any port 5432 proto tcp
sudo ufw show added
sudo ufw enable
sudo ufw status verbose
```

Review existing rules before enabling; these commands do not
remove any pre-existing broader permissions.

## Verified — 6 November 2026

- UFW active with only the three documented allow rules.
- New SSH connection from the management PC succeeded.
- Application readiness endpoint returned HTTP 200.
- Direct PostgreSQL TCP connection from the management PC failed.

Firewall configuration is currently maintained manually.
