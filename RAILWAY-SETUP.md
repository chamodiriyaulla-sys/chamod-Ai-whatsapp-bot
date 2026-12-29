# Chamod AI v1.1 — Railway hosting

This is a private, experimental background worker, not a website. It has no public HTTP port or domain. It uses unofficial WhatsApp Web automation; account suspension, breakage and incompatibility remain possible. Use only a dedicated account and groups with explicit consent. The official API is restricted for general-purpose AI and for ordinary groups.

## 1. Prepare a repository

Extract the ZIP. Create a **private** GitHub repository named chamod-ai-bot. Upload the files inside the Chamod-AI-Railway folder so Dockerfile, railway.json and package.json are at the root. Include the dot-prefixed configuration files. Do not upload a .env, data folder, QR, or login session.

## 2. Railway configuration

1. Sign in at https://railway.app/.
2. New project > Deploy from GitHub repo > select your private repository and authorize Railway access.
3. Attach a persistent **Volume** to the bot service and set its exact mount path to **/data**. The initial deployment may fail until the volume is attached; redeploy afterwards. The bot intentionally stops rather than creating an ephemeral login session when this volume is missing.
4. In the service **Variables**, add:
   - GEMINI_API_KEY = your Google key, or leave it empty for a local-style test.
   - GEMINI_MODEL = gemini-3.8-flash (change to a model available to your key if necessary).
   - COOLDOWN_SECONDS = 12
   - DAILY_AI_LIMIT = 100
5. Deploy/redeploy. Railway automatically detects the Dockerfile. Keep replicas at one. Do not generate a public domain, add a port or override the Docker start command.
6. Inspect service deployment logs. When the QR is generated, you will see a private QR notification but not the QR itself.

## 3. Scan the QR privately

Use a computer with Node.js and OpenSSH. Install Railway CLI:

```sh
npm install -g @railway/cli
railway login
railway link
railway ssh
```

Select the private project, environment and bot service. Follow the CLI's SSH-key registration prompts on first connection. Alternatively, use the dashboard service's Copy SSH Command. CLI docs: https://docs.railway.com/cli/ssh

Inside the private service terminal:

```sh
cat /data/login-qr.txt
```

The QR is displayed as a text pattern. Maximize the terminal, then use the dedicated phone's WhatsApp > Linked devices > Link a device to scan it. If it expires, run the cat command again. This file is removed after authentication and on orderly shutdown. If the file does not exist, check the logs: the bot may already be authenticated or the QR may not yet be ready. Do not copy the QR to any chat, paste service or public log.

Look for "Chamod AI connected" in the deployment logs. Once logged in, the Chromium profile is stored on the persistent volume (/data/auth) and allowed group state in /data/enabled-groups.json. If the service restarts, the login may survive; WhatsApp can still require re-linking. The volume also contains web cache and temporary QR data. Treat it like a password.

## 4. Group test

With the permission of everyone in a group, add the dedicated account normally. From that dedicated number send **!chamod enable**. The bot announces itself and its AI processing. Then send **Chamod AI kohomada?** from another account. Ordinary chat will be ignored.

- !chamod status: check enabled status (from bot number).
- !chamod disable: disable this group (from bot number).

## 5. Cost and limitations

Railway Free is limited to 0.5 GB RAM per service, 0.5 GB volume, and a monthly resource allowance; Chromium can exceed either resource limit. The bot may sleep, disconnect, be terminated or run out of free credits. Free is not guaranteed 24/7. Railway Hobby currently starts at $5/month with usage-based charges beyond its included allowance. Review pricing before spending: https://docs.railway.com/pricing/free-plan and https://docs.railway.com/pricing/plans

Because Chrome in a hosted container may not have sandbox capabilities, this Docker image disables the Chromium sandbox and runs the bot as non-root. This weakens browser isolation; dedicate the container only to this bot. The local project does not disable sandbox by default. No Docker container, live Railway deploy, QR link or Gemini call was run in this workspace; automated local logic tests and syntax checks are included.

Do not expose SSH keys, variables, session files or private logs. If a login/session is exposed, revoke the linked device on the phone. If cloud usage is not acceptable, stop/delete the Railway service. No monitoring service or artificial traffic is used to bypass hosting limits.
