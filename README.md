# tizen-hdmi-remote

Use a Samsung (Tizen) TV remote to control the PC connected to it over HDMI.

A small TV app shows the HDMI input full screen (`tizen.tvwindow`) while staying in the foreground, so it receives the remote's keys. It forwards each key over your LAN to a relay on the PC, which presses the mapped keys. No cloud, no extra hardware.

```
Remote -> TV app (HDMI shown inside it) --HTTP on LAN--> server.js on PC -> keypress
```

## Setup

1. PC: Node.js 16+. Windows works out of the box; Linux needs X11 and `xdotool`.
2. `node setup.js <pc-lan-ip> [hdmi-input-number]` writes `app/config.js` and `server/config.json` (with a random token).
3. `python pack.py` builds `HdmiRemote.wgt`.
4. Sign and install the wgt on the TV (TV in developer mode; Tizen Studio or `sdb`, with your own Samsung certificate). This step is not automated here.
5. `node server/server.js`, then open the HDMI Remote app on the TV.

## Keymap

Open `http://localhost:8766/` on the PC: it lists the TV key codes of recent remote presses and edits `server/keymap.json`. Changes apply immediately.

```json
{ "13": "Space", "10252": { "press": "Shift+N", "double": "Shift+P" } }
```

A string is held while the remote key is held. `{press, double}` fires on a single or double press. Key names: A-Z, 0-9, F1-F12, Space, Enter, Escape, Tab, Backspace, Delete, arrows, PageUp/PageDown, Home, End, with `Shift+`, `Ctrl+`, `Alt+`.

## HDMI source

Hold Play/Pause for 0.7 s to open the HDMI source picker (Up/Down, OK, Back to close). The choice is remembered. Tap behaves as mapped in the keymap.

## Notes and limits

- The app must be in the foreground; Tizen gives background apps no key events. Back exits the app.
- The relay accepts remote keys only with the token; the editor is localhost-only. The traffic is plain HTTP on your LAN.
- Set `"hdmi"` in `app/config.js` to pick a specific HDMI input; 0 uses the first connected one.
- Tested on one Samsung TV only. Other Tizen versions may differ.
- Windows keys are sent with `keybd_event`; some elevated or fullscreen-exclusive windows ignore them.
