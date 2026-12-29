# AI Business Command Center: server version

Ek hi Node.js server poori app chalata hai: website, login, API, database aur RT POS sync.

## 1. Kya chahiye

- VPS (Ubuntu 22.04 ya 24.04, kam az kam 2 GB RAM). Aam shared hosting (sirf PHP) par yeh nahi chalegi.
- Ek domain ya subdomain jis ka A record server ke IP par ho.
- Docker, ya phir Node.js 20+ aur ffmpeg.

## 2. Docker se live karna (aasaan tareeqa)

```bash
unzip ai-business-command-center.zip
cd ai-business-command-center
cp .env.example .env
nano .env        # DOMAIN, PUBLIC_URL, ADMIN_EMAIL, ADMIN_PASSWORD, DB_PASSWORD, APP_SECRET bharein
docker compose up -d --build
docker compose logs -f app
```

`https://aapka-domain` kholein aur ADMIN_EMAIL aur ADMIN_PASSWORD se sign in karein. HTTPS certificate Caddy khud banata hai.

Agar server par pehle se Nginx hai to `docker compose up -d --build app db` chalayein aur `nginx.example.conf` istemal karein.

## 3. Docker ke baghair

```bash
sudo apt install ffmpeg
npm ci --omit=dev
cp .env.example .env && nano .env
node server.js
```

- `DATABASE_URL=postgres://user:pass@localhost:5432/bcc` dein to PostgreSQL istemal hoga.
- `DATABASE_URL` na dein to database `data/db` folder mein khud ban jata hai. Is halat mein sirf ek process chalayein (PM2 cluster mode nahi).
- Nginx ke peeche ho to `.env` mein `TRUST_PROXY=1` likhein.
- Hamesha chalu rakhne ke liye: `npx pm2 start server.js --name command-center`, phir `pm2 save` aur `pm2 startup`.

`.env` mein PUBLIC_URL `https://` se shuru ho to login sirf HTTPS par chalega. Local test ke liye use khali rakhein aur `http://localhost:3000` kholein.

## 4. RT POS se data

App mein **Integrations** kholein. Teen raaste hain, jo mil jaye woh istemal karein.

**API:** RT POS support se yeh maangein:

> Please give us read-only API access for our stores: the API documentation, an API key, the endpoint for daily sales by store, and the endpoint for products with stock on hand. If there is no API, can you schedule a daily CSV export by SFTP?

Address aur key daal kar **Test sales** dabayein, columns match karein, save karein, phir **Sync automatically** on karein. JSON aur CSV dono chalte hain. Address mein `{from}`, `{to}` aur `{page}` likh sakte hain. OAuth jaisa login wala API ho to `lib/rtpos.js` mein `fetchAll` badalna hoga.

**Folder:** CSV `data/inbox` mein aaye to ek minute mein load ho jati hai. File ke naam mein `sales` ya `products` hona chahiye. Docker mein:

```bash
docker compose cp daily-sales.csv app:/app/data/inbox/
```

**Store ke PC se bhejna:** Integrations mein sending key banayein, phir Windows Task Scheduler se:

```bash
curl -X POST https://aapka-domain/api/ingest/sales -H "Authorization: Bearer KEY" --data-binary @daily-sales.csv
```

Har dafa poore din ka data bhejein: naya total us store aur din ke purane total ki jagah le leta hai. POS ka stock app ke stock par ghalib aata hai. App RT POS mein kuch nahi likhti.

## 5. Cameras

1. **Camera Management** mein camera add karein.
2. Us ke menu se **Add stream address** chunein aur RTSP address daalein. Address encrypted save hota hai aur browser ko kabhi nahi jata.
3. H.265 camera ho to **Convert video** on karein. Is mein CPU zyada lagta hai.

Server ko camera tak pahunch chahiye. Doosri jagah ke cameras ke liye WireGuard ya Tailscale VPN lagayein. Camera ke ports internet par na kholein. Har doosre minute camera ka online ya offline status khud update hota hai.

AI detection is package mein nahi hai. Aap ka detection system (Frigate, NVR waghera) events yahan bhej sakta hai:

```bash
curl -X POST https://aapka-domain/api/ingest/events -H "Authorization: Bearer KEY" \
  -d '{"id":"unique-1","camera":"Northgate entrance","category":"Person detection","severity":"High","confidence":88,"time":"2026-12-22T21:15:00Z"}'
```

## 6. Mobile

Chrome: menu, phir **Install app**. iPhone: Safari mein Share, phir **Add to Home Screen**. Phir Settings page par **Turn on alerts** dabayein.

## 7. Demo data

Pehli dafa demo data nazar aata hai. RT POS sync hote hi, ya **Settings** se, band ho jata hai. Automations aur agents demo data band hone ke baad khud chalte hain.

## 8. Backup aur update

```bash
docker compose exec -T db pg_dump -U bcc bcc | gzip > backup-$(date +%F).sql.gz
```

Backup rozana cron se chalayein aur `.env` ki copy alag mehfooz rakhein. `APP_SECRET` ke baghair RT POS key aur camera addresses dobara daalne honge. Update ke liye nayi files copy kar ke `docker compose up -d --build` chalayein.

## 9. Files

| File | Kaam |
|---|---|
| `server.js` | Login, roles, records API, scheduler |
| `lib/db.js` | PostgreSQL ya embedded database |
| `lib/engine.js` | Role rules, automations aur imports, browser wale hi rules |
| `lib/rtpos.js` | RT POS connector |
| `lib/cams.js` | RTSP se browser video |
| `lib/ai.js` | Claude ya OpenAI |
| `public/` | App ka frontend (plain JavaScript, build step nahi) |

## 10. Hadein

- Roles poori company par lagte hain. Branch Manager tamam branches dekhta hai.
- Password bhool jaye to owner Users page se naya password set karta hai. Email se reset nahi hai.
- Ek waqt mein ek hi app process chalayein.
