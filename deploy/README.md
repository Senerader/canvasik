# Canvasik Deployment

Canvasik is a static Vite app. Build it locally or in CI, then publish `dist/` to the VPS and serve it with Caddy.

## DNS

Create this record in Cloudflare for `puzoapps.com`:

```text
Type: A
Name: canvasik
Content: your VPS public IP
Proxy status: Proxied
TTL: Auto
```

The included Caddyfile uses `tls internal` so Cloudflare can connect to the origin over HTTPS while the DNS record is proxied. Use Cloudflare SSL/TLS mode `Full` for this setup.

For stricter origin validation:

1. Create a Cloudflare Origin Certificate from a CSR.
2. Set `DEPLOY_HOST=root@your-server-ip` in `deploy/.env` or the shell.
3. Install it with `./deploy/install-origin-cert.sh /path/to/cloudflare-origin-certificate.pem`.
4. Switch Cloudflare SSL/TLS mode to `Full (strict)`.

## VPS Baseline

Install the server packages:

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y caddy ufw fail2ban unattended-upgrades
```

Create the deployment directory:

```bash
sudo mkdir -p /srv/apps/canvasik/releases
sudo chown -R deploy:deploy /srv/apps/canvasik
```

Copy `deploy/Caddyfile.canvasik` into `/etc/caddy/Caddyfile` or merge its site block into the existing multi-app Caddyfile:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## Firewall

Hetzner Cloud Firewall inbound rules:

```text
TCP 22   your own IP only
TCP 80   0.0.0.0/0 and ::/0
TCP 443  0.0.0.0/0 and ::/0
```

UFW on the VPS:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow from YOUR_HOME_IP to any port 22 proto tcp
sudo ufw enable
```

Disable SSH passwords and root login in `/etc/ssh/sshd_config`:

```text
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
```

Then reload SSH:

```bash
sudo systemctl reload ssh
```

## Deploy

From the repository root:

```bash
cp deploy/.env.example deploy/.env
$EDITOR deploy/.env
./deploy/deploy.sh
```

Override defaults when needed:

```bash
DEPLOY_HOST=deploy@your-server-ip REMOTE_ROOT=/srv/apps/canvasik ./deploy/deploy.sh
```

Keep `deploy/.env` out of git. It can contain server usernames, IPs, custom paths, and other machine-specific deployment settings.
