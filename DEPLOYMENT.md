# Swadista Masala Co. — External Hosting & Deployment Guide

This project is a full-stack **Node.js (Express) + React (Vite) + PostgreSQL (Drizzle ORM)** application. Both the storefront frontend and `/api/*` backend run together from a single server (`server.ts`).

---

## Requirements
- **Node.js 20 or 22 LTS**
- **PostgreSQL 14+** database (managed Postgres on Render, Railway, Neon, Supabase, DigitalOcean, or self-hosted)
- Optional: **Razorpay** API credentials for live online card/wallet payments
- Optional: **Firebase Authentication** (add your custom domain under *Firebase Console → Authentication → Settings → Authorized domains* for Google Sign-In)

---

## Required Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git) and configure these variables in your host's dashboard:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NODE_ENV` | Yes | Set to `production` |
| `PORT` | Yes | Port assigned by your host (defaults to `3000`) |
| `SQL_HOST` | Yes | PostgreSQL hostname or IP |
| `SQL_PORT` | No | PostgreSQL port (default `5432`) |
| `SQL_USER` | Yes | PostgreSQL app username |
| `SQL_PASSWORD` | Yes | PostgreSQL app password |
| `SQL_DB_NAME` | Yes | PostgreSQL database name |
| `SQL_SSL` | No | Set to `true` for managed cloud PostgreSQL hosts (Render, Neon, DigitalOcean, etc.) |
| `SQL_ADMIN_USER` | Schema push | PostgreSQL admin username (for `drizzle-kit push`) |
| `SQL_ADMIN_PASSWORD` | Schema push | PostgreSQL admin password (for `drizzle-kit push`) |
| `ADMIN_PASSCODE` | Recommended | Strong server-side password for the `/admin` dashboard |
| `WHATSAPP_NUMBER` | No | WhatsApp number with country code, digits only (e.g. `919819046555`) |
| `RAZORPAY_KEY_ID` | Optional | Live Razorpay Key ID |
| `RAZORPAY_KEY_SECRET` | Optional | Live Razorpay Key Secret |

---

## Option 1: Render.com (Recommended — Free Tier Available)
1. Push this project to a private GitHub repository.
2. In Render, create a **PostgreSQL** database and note its Host, Port, User, Password, and Database Name.
3. Click **New → Blueprint** and select your repo (`render.yaml` is already included!).
4. Fill in the `SQL_*` values (`SQL_SSL=true`) and set a strong `ADMIN_PASSCODE`.
5. Deploy! Render will run `npm install && npm run build`, start the app with `npx tsx server.ts`, and monitor `/api/health`.
6. Once deployed, push the schema once from Render's Shell (or locally pointing at the new DB):
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```

---

## Option 2: Railway / Fly.io / Docker
A production multi-stage **`Dockerfile`** and **`.dockerignore`** are included.

```bash
docker build -t swadista-masala .
docker run -p 3000:3000 --env-file .env swadista-masala
```

Health check endpoint: `GET /api/health` → `{"status":"ok","service":"swadista-masala-co"}`.

---

## Option 3: VPS / Ubuntu (Hostinger, DigitalOcean, AWS EC2)
1. Install Node.js 22 LTS, PostgreSQL, Nginx, and PM2:
   ```bash
   npm install -g pm2
   ```
2. Upload/clone the repository to `/var/www/swadista`, create `.env`, then install & build:
   ```bash
   npm install
   npm run build
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
3. Start with PM2:
   ```bash
   pm2 start "npx tsx server.ts" --name swadista-masala
   pm2 save
   pm2 startup
   ```
4. Configure **Nginx** reverse proxy to `http://127.0.0.1:3000`:
   ```nginx
   server {
     listen 80;
     server_name yourdomain.com www.yourdomain.com;

     location / {
       proxy_pass http://127.0.0.1:3000;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }
   ```
5. Enable free HTTPS with Certbot:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## Option 4: cPanel Shared Hosting (with Node.js Selector)
1. Open **Setup Node.js App** in cPanel and choose **Node.js 20 or 22**.
2. Upload project files (excluding `node_modules`) and run **Run NPM Install**.
3. Run `npm run build` in cPanel Terminal.
4. Set Application Startup File to `server.ts` (or run `npx tsx server.ts` on Node 20), and add all environment variables from `.env.example`.
5. Note: If your shared host only provides **MySQL** (no PostgreSQL), open the footer link **MySQL 8+ Reference Schema & Guide** inside the website to download `swadista_mysql8_schema.sql`.

---

## Safe Database Backup & Restore
Always back up before updates:
```bash
# Backup PostgreSQL
pg_dump -h "$SQL_HOST" -U "$SQL_USER" -d "$SQL_DB_NAME" -F c -f "backup_$(date +%F).dump"

# Restore PostgreSQL
pg_restore -h "$SQL_HOST" -U "$SQL_USER" -d "$SQL_DB_NAME" --no-owner backup_YYYY-MM-DD.dump
```

---

## Custom Domain Checklist
- [ ] Point DNS `A` / `CNAME` record to your host
- [ ] Enable HTTPS / SSL certificate
- [ ] Add your new domain to **Firebase Console → Authentication → Settings → Authorized domains** (for Google Sign-In)
- [ ] Set `ADMIN_PASSCODE` in host environment variables
- [ ] Switch Razorpay keys to live mode when ready to accept real online payments
