# 📱 Local Phone Testing (no deploy)

Run the PWA on your PC and load it from your phone over WiFi.
The dev server uses a self-signed HTTPS cert so `getUserMedia`
(camera + mic) works on Chrome for Android.

## One-time setup

```bash
cd "C:\Users\HI-ROHAN\Desktop\Ai cluade code projects\Anroid apps or game\Teleprompter"
npm install                 # already done if you've been building
```

## Start the server

```bash
npm run dev
```

Vite will print three addresses. Use the **Network** one that matches
your laptop's WiFi adapter — on this machine it is:

```
https://192.168.0.179:5173
```

## On your phone

1. Make sure the phone is on the **same WiFi** as the PC
   (`www.syrotechwifi.com` here).
2. Open **Chrome** on the phone and navigate to:
   ```
   https://192.168.0.179:5173
   ```
3. Chrome will warn **"Your connection is not private"** because
   the cert is self-signed.
   → Tap **Advanced** → **Proceed to 192.168.0.179 (unsafe)**
   (or "Allow this time"). You only have to do this once per
   cert. The cert rotates every time the dev server restarts.
4. You should now see the TeleFlow home screen. The PWA install
   banner won't fire on plain http-from-LAN, so use the green
   "Install" icon in Chrome's address bar (or ⋮ → "Add to Home
   screen") to install it as a real standalone app.

## When you're done

Press `Ctrl+C` in the terminal running `npm run dev`.

## Troubleshooting

| Problem                                | Fix                                                                 |
| -------------------------------------- | ------------------------------------------------------------------- |
| Phone can't reach the URL              | Check phone + PC are on the same WiFi. Disable mobile data.         |
| Page won't load / connection refused   | Windows Firewall is blocking 5173. Run `npm run dev` as admin, or:  |
|                                        | `netsh advfirewall firewall add rule name="Vite" dir=in action=allow protocol=TCP localport=5173` |
| Camera still blocked                   | Make sure you opened the **https** URL (not http). The "unsafe"      |
|                                        | warning is expected for a self-signed cert.                          |
| Vite prints no Network address         | You're probably on Ethernet only — plug into WiFi.                  |
| Mirror / camera / recorder misbehaves  | Refresh the phone tab; HMR sometimes keeps stale MediaStream refs.  |
