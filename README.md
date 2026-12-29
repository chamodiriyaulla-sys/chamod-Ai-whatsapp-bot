# Chamod AI — Sinhala WhatsApp Group Bot v1.1

Experimental Node.js project. Responds only when an incoming text message in an explicitly enabled group starts with Chamod AI. Sinhala and Singlish inputs supported.

For Railway deployment, see **RAILWAY-SETUP.md**.

## Important

- This uses **unofficial WhatsApp Web automation**, not the Meta Cloud API. It can break and may violate WhatsApp's terms or cause suspension. Do not use without understanding the risk; official options should be preferred.
- Use only groups whose administrators and members have agreed to this AI bot. Do not add it to public/unsolicited groups.
- Google Gemini receives the actual question text after the trigger, not the entire group conversation. Group members must know and agree to this before enabling. Do not share sensitive data. Google handles requests according to its applicable API terms and privacy policy.
- This code stores no group message history. The browser's linked WhatsApp session and allowed group IDs are stored on your computer. Keep them private.
- Live connection and live AI requests have not been tested by the project author. The included tests use simulated messages and HTTP.
- No automatic group joining, bulk messages, forwarding, media downloads, private chat replies or account-creation automation.

## 1. Requirements

- Windows/Mac/Linux PC with Node.js 22 or newer: https://nodejs.org/
- A dedicated number you control, activated normally via the official WhatsApp phone app.
- A Google Gemini API key (optional for initial local test): https://aistudio.google.com/apikey
- Internet connection. The computer must be on while the bot is running.

## 2. Run in VS Code

Extract the ZIP, open the Chamod-AI-Group-Bot folder in VS Code, then Terminal > New Terminal.

```sh
npm install
```

Copy .env.example to .env. Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```sh
cp .env.example .env
```

Open .env in VS Code. Put your Gemini API key after GEMINI_API_KEY=, and keep it private. Leave the key empty for a local test. GEMINI_MODEL is configurable; use a model available to your API key. Google quota, availability and pricing can change.

```sh
npm start
```

## 3. Connect

When the QR appears, on the dedicated number's phone, open WhatsApp > Settings/menu > Linked devices > Link a device, and scan the terminal QR yourself. Do not send the QR to anyone. Wait for "Chamod AI connected". The session is saved locally under data/auth; future runs may not need a QR.

## 4. Enable a group

After group consent, add the dedicated number to your test group with its admin's permission.
From the **dedicated number itself** (not your personal number), type in the group:

```
!chamod enable
```

The bot posts a notice about AI processing. Then from another member's number try:

```
Chamod AI kohomada?
චමෝද් AI ඔයා කවුද?
@Chamod AI: joke ekak kiyanna
```

Ordinary messages such as "Hi everyone" and private chats are ignored. Only messages beginning with the bot's name are processed. A name-only message gets a greeting.

From the dedicated bot account:
- !chamod status — check group activation.
- !chamod disable — turn off replies in that group.

The bot ignores its own messages to prevent reply loops. Group enable state is saved locally. A global single-request limit, per-group 12-second cooldown and default 100 AI calls per UTC day limit accidental overuse. The daily count is in memory and resets when restarted; it is not a billing guarantee.

## 5. Stop / troubleshoot

- Press Ctrl+C in terminal to stop.
- npm install requires network and downloads browser dependencies; use the library troubleshooting guide if it errors: https://wwebjs.dev/guide/
- If QR doesn't appear, check the saved linked session or phone linked devices. Remove the linked device on the phone to revoke access. Never copy data/auth to a shared machine.
- API errors: verify key, selected model, quota and billing in Google AI Studio.
- For cloud hosting follow RAILWAY-SETUP.md. Free hosting cannot guarantee 24/7 uptime. Do not upload .env, data or .wwebjs_auth to GitHub.
- Don't post group identifiers, QR images, or session files when asking for help.

## 6. Test locally

```sh
npm test
npm run check
```

No API key is needed for the unit tests. The project includes eight automated test cases; live WhatsApp and real Gemini calls require your own credentials and manual testing.
