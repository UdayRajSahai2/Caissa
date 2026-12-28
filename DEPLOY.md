# Deploying Caissa

How to put Caissa online on one small Linux server, with HTTPS, automatic restarts, and nightly database backups.
The examples use `caissa.udaybuilds.com`. No earlier server experience is needed; copy the commands as they are.

**You need:** a server (2 CPUs, 4 GB of memory, 40 GB of disk, Ubuntu 24.04), a domain, and about an hour.

**What runs there:** everything in [`deploy/compose.yml`](deploy/compose.yml).

| Part | Job |
| --- | --- |
| `caddy` | The only part the internet can reach. Gets and renews the HTTPS certificate |
| `web` | The website |
| `api` | The private API |
| `downloads`, `scoring` | Fetch games from Chess.com, and score them with Stockfish |
| `postgres`, `redis` | The database and the job queue |
| `backup` | Copies the database every night and keeps 7 days |

## 1. Create the server

1. On your own computer, make an SSH key if you have none. In PowerShell: `ssh-keygen -t ed25519`. Press Enter at each
   question, or set a passphrase. Then show the public half: `Get-Content ~\.ssh\id_ed25519.pub`.
2. At your provider, create the server with **Ubuntu 24.04** and paste that public key. Never share the file without `.pub`.
3. In the provider's firewall, allow incoming **TCP 22, 80, 443** and **UDP 443**, and nothing else.
4. Turn on the provider's backups if you can. They cover the case where the whole server is lost.
5. Write down the server's IPv4 address.

## 2. Point the domain at it

In Cloudflare, open `udaybuilds.com`, then **DNS → Records → Add record**:

| Type | Name | IPv4 address | Proxy status |
| --- | --- | --- | --- |
| A | `caissa` | your server's address | **DNS only** (gray cloud) |

Keep the cloud gray: Caddy must be reachable directly to get its certificate.

Check it in PowerShell: `nslookup caissa.udaybuilds.com` must show your server's address.

## 3. Create the sign-in apps

**GitHub:** [Developer settings → OAuth Apps → New OAuth App](https://github.com/settings/developers). Make a new app;
a GitHub app has one callback address, and your current one belongs to your own computer.

- Homepage URL: `https://caissa.udaybuilds.com`
- Authorization callback URL: `https://caissa.udaybuilds.com/api/auth/callback/github`

**Google:** [Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials). Create a new OAuth client
(Web application), or add to the one you have:

- Authorized redirect URI: `https://caissa.udaybuilds.com/api/auth/callback/google`
- Then publish the consent screen. Until you do, only the test users you listed can sign in.

Keep both pages open; step 5 needs the ids and secrets.

## 4. Prepare the server

Connect from PowerShell with `ssh root@YOUR_SERVER_ADDRESS`, then run:

```bash
apt-get update && apt-get upgrade -y

# Docker, from its own install script
curl -fsSL https://get.docker.com | sh

# 2 GB of swap, so building the website does not run out of memory
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

git clone https://github.com/UdayRajSahai2/Caissa.git /opt/caissa
cd /opt/caissa/deploy
```

## 5. Fill in the settings

This makes the settings file and fills in three long random secrets:

```bash
cp .env.example .env
chmod 600 .env
for name in POSTGRES_PASSWORD INTERNAL_TOKEN NEXTAUTH_SECRET; do
  sed -i "s/^$name=$/$name=$(openssl rand -hex 32)/" .env
done
nano .env
```

In the editor, check `SITE_DOMAIN` and fill in the GitHub and Google ids and secrets. Save with Ctrl+O and Enter, leave
with Ctrl+X. This file stays on the server: never commit it, and never send it to anyone.

## 6. Start it

```bash
docker compose up -d --build
sh smoke-test.sh
```

The first start builds everything and takes several minutes. The second command checks the site from the outside in and
ends with `All good`. Then open https://caissa.udaybuilds.com, sign in, and analyze a player.

The live database starts empty; games from your own computer are not copied.

## Everyday tasks

Run these in `/opt/caissa/deploy`.

| Task | Command |
| --- | --- |
| Update to the newest `main` | `git pull && docker compose up -d --build && sh smoke-test.sh` |
| See what is running | `docker compose ps` |
| Read the logs | `docker compose logs --tail 100 -f scoring` (or `web`, `api`, `caddy`, ...) |
| Restart everything | `docker compose restart` |
| Apply a change in `.env` | `docker compose up -d` |
| Free disk space after updates | `docker image prune -f && docker builder prune -f` |

An update takes the site down for a short moment. After a crash or a reboot, everything starts again by itself.

Do not change `POSTGRES_PASSWORD` after the first start: the database keeps the password it was created with.

**Never run `docker compose down -v`.** The `-v` deletes the database.

## Backups

Copies are in `/opt/caissa/deploy/backups`, one per day. They are on the same server, so fetch one now and then. On your
own computer:

```powershell
scp root@YOUR_SERVER_ADDRESS:/opt/caissa/deploy/backups/*.dump .
```

To go back to a copy (this replaces everything saved since):

```bash
docker compose stop web api downloads scoring
docker compose exec -T postgres pg_restore -U caissa -d caissa --clean --if-exists < backups/caissa-2026-12-31.dump
docker compose up -d
```

## Know when it is down

A free monitor such as [UptimeRobot](https://uptimerobot.com/) can open `https://caissa.udaybuilds.com/` every few minutes
and email you when it does not answer.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| No page, or a certificate error | `docker compose logs caddy`. Usually the DNS record is missing or orange, or port 80 or 443 is closed |
| `set it in deploy/.env` | That setting is empty. Do step 5 again |
| GitHub or Google says the redirect address does not match | The callback in step 3 must be exactly the same, with `https` and no slash at the end |
| Google says access is blocked | Publish the consent screen (step 3) |
| Games stay at "Scoring" | `docker compose logs scoring`. If it is only slow, move to a server with more CPUs and raise `SCORING_PROCESSES` |
| The build stops or is "killed" | Out of memory. Check that `free -h` shows the 2 GB of swap from step 4 |
