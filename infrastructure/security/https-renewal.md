# LAN HTTPS certificate renewal

Hostname: b2mov-finances.home
TLS endpoint: NGINX Proxy Manager on 192.168.0.10:443
Issuer: Bobby HomeLab Root CA

Current certificate expires: 26 October 2027, 20:55 UTC.
Plan renewal by September 2027.

Private CA material is stored outside the repository in ~/homelab-pki.
Keep a separate protected backup of the CA key and its passphrase.
Never commit private keys, passphrases or Kubernetes backup archives.

## Create a replacement certificate

Run in WSL. This creates new files without overwriting the active certificate.

```bash
cd ~/homelab-pki
umask 077
RENEWAL_DIR=$(mktemp -d "$HOME/homelab-pki/renewal-XXXXXX")

openssl req -new -newkey rsa:3072 -noenc \
  -keyout "$RENEWAL_DIR/b2mov-finances.home.key" \
  -out "$RENEWAL_DIR/b2mov-finances.home.csr" \
  -subj "/CN=b2mov-finances.home"
```

Create the extension file:

```bash
cat > "$RENEWAL_DIR/b2mov-finances.home.ext" <<'EOF'
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=DNS:b2mov-finances.home
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EOF
```

Sign using the existing CA. Enter its passphrase when prompted:

```bash
openssl x509 -req \
  -in "$RENEWAL_DIR/b2mov-finances.home.csr" \
  -CA homelab-root-ca.crt \
  -CAkey homelab-root-ca.key \
  -set_serial "0x$(openssl rand -hex 16)" \
  -days 365 -sha256 \
  -extfile "$RENEWAL_DIR/b2mov-finances.home.ext" \
  -out "$RENEWAL_DIR/b2mov-finances.home.crt"
```

Verify before uploading:

```bash
openssl verify \
  -CAfile homelab-root-ca.crt \
  -purpose sslserver \
  -verify_hostname b2mov-finances.home \
  "$RENEWAL_DIR/b2mov-finances.home.crt"

openssl x509 \
  -in "$RENEWAL_DIR/b2mov-finances.home.crt" \
  -noout -subject -issuer -dates -ext subjectAltName
```

## Replace in NGINX Proxy Manager

1. Import the new leaf certificate and matching leaf private key
   as a custom certificate.
2. Select it for the b2mov-finances.home proxy host.
3. Keep Force SSL enabled and save.
4. Never upload the root CA private key.
5. Retain the previous certificate for rollback until validation succeeds.

Clients already trusting the unchanged root CA should trust the replacement.

## Verify the live endpoint

```bash
openssl s_client \
  -connect 192.168.0.10:443 \
  -servername b2mov-finances.home \
  -CAfile ~/homelab-pki/homelab-root-ca.crt \
  -verify_hostname b2mov-finances.home \
  -verify_return_error </dev/null
```

Confirm verification succeeds and the served certificate has the new dates.

```bash
curl --cacert ~/homelab-pki/homelab-root-ca.crt \
  --resolve b2mov-finances.home:443:192.168.0.10 \
  -i https://b2mov-finances.home/api/health/ready

curl --resolve b2mov-finances.home:80:192.168.0.10 \
  -I http://b2mov-finances.home/
```

Expect readiness HTTP 200 and an HTTP-to-HTTPS redirect.
Also verify browser login and logout.

## Verification status

On 6 November 2026, the existing live certificate passed CA and hostname
verification. HTTPS readiness returned 200; HTTP redirected to HTTPS.

The renewal procedure above is documented but has not been exercised.
Renewal is manual; no automatic renewal or reminder is configured.
