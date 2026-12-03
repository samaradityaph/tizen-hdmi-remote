// Receives TV remote keys from the Tizen app over HTTP and presses keys on this PC.
// Windows (PowerShell keybd_event) and Linux/X11 (xdotool). No dependencies.
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return {}; } };
const KM = path.join(__dirname, 'keymap.json');
const cfg = Object.assign({ port: 8766, token: '', doubleMs: 350 }, readJSON(path.join(__dirname, 'config.json')));
if (process.env.PORT) cfg.port = +process.env.PORT;

const VK = { Space: 32, Enter: 13, Escape: 27, Tab: 9, Backspace: 8, Delete: 46, Left: 37, Up: 38, Right: 39, Down: 40, PageUp: 33, PageDown: 34, End: 35, Home: 36, Shift: 16, Ctrl: 17, Alt: 18 };
for (let i = 1; i <= 12; i++) VK['F' + i] = 111 + i;
const XK = { Space: 'space', Enter: 'Return', Backspace: 'BackSpace', PageUp: 'Prior', PageDown: 'Next', Shift: 'shift', Ctrl: 'ctrl', Alt: 'alt' };
const vk = n => VK[n] || (/^[A-Za-z0-9]$/.test(n) ? n.toUpperCase().charCodeAt(0) : 0);
const xk = n => XK[n] || (/^[A-Za-z]$/.test(n) ? n.toLowerCase() : n);

let send; // send(act 'd'|'u', keyName)
if (process.platform === 'win32') {
  const ps = spawn('powershell', ['-NoProfile', '-Command', `Add-Type -Namespace K -Name W -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte b, byte s, uint f, UIntPtr e);'
while(($l=[Console]::In.ReadLine()) -ne $null){$p=$l.Split(' ');$vk=[byte][int]$p[1];$f=0;if(($vk -ge 33 -and $vk -le 40) -or $vk -eq 46){$f=1};if($p[0] -eq 'u'){$f=$f -bor 2};[K.W]::keybd_event($vk,0,$f,[UIntPtr]::Zero)}`], { stdio: ['pipe', 'ignore', 'ignore'] });
  send = (a, n) => { const v = vk(n); if (v) ps.stdin.write(`${a} ${v}\n`); };
} else {
  send = (a, n) => { try { execFileSync('xdotool', [a === 'd' ? 'keydown' : 'keyup', xk(n)]); } catch (e) { console.error('xdotool:', e.message); } };
}
const press = (combo, a) => { const k = combo.split('+'); (a === 'd' ? k : k.reverse()).forEach(n => send(a, n)); };
const tap = c => { press(c, 'd'); press(c, 'u'); };

const DEF = { 37: 'Left', 38: 'Up', 39: 'Right', 40: 'Down' };
const state = {}, recent = [];
function handle(code, t) {
  const a = readJSON(KM)[code] || DEF[code];
  if (t === 'd') { recent.unshift(code); recent.length = Math.min(recent.length, 12); }
  if (!a) return;
  if (typeof a === 'string') return press(a, t); // held while the remote key is held
  if (t !== 'd') return;
  const s = state[code] || (state[code] = {});
  if (a.double && s.timer) { clearTimeout(s.timer); s.timer = 0; tap(a.double); }
  else if (a.double) s.timer = setTimeout(() => { s.timer = 0; tap(a.press); }, cfg.doubleMs);
  else tap(a.press);
}

const PAGE = `<!doctype html><meta charset=utf-8><title>Remote keymap</title><body style="font:14px sans-serif;max-width:640px;margin:2em auto">
<h3>Remote keymap</h3><p>Recent TV key codes (press a remote key): <b id=r>-</b></p>
<textarea id=t style="width:100%;height:260px;font:13px monospace"></textarea><p><button onclick="save()">Save</button> <span id=m></span></p>
<p>"code": "Key" (held while pressed) or {"press":"Key","double":"Key"}. Keys: A-Z 0-9 F1-F12 Space Enter Escape Tab Backspace Delete Left Right Up Down PageUp PageDown Home End, combine with Shift+ Ctrl+ Alt+.</p>
<script>fetch('/keymap').then(r=>r.text()).then(x=>t.value=x);
setInterval(()=>fetch('/recent').then(r=>r.text()).then(x=>r.textContent=x||'-'),1000);
function save(){fetch('/keymap',{method:'POST',body:t.value}).then(r=>r.text()).then(x=>m.textContent=x)}</script>`;

require('http').createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*');
  const u = new URL(q.url, 'http://x');
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(q.socket.remoteAddress);
  if (u.pathname === '/key' || u.pathname === '/log') { // from the TV: needs the token
    if (cfg.token && u.searchParams.get('k') !== cfg.token) { r.statusCode = 403; return r.end('bad token'); }
    if (u.pathname === '/key') handle(u.searchParams.get('c'), u.searchParams.get('t') === 'u' ? 'u' : 'd');
    else { let b = ''; q.on('data', d => b += d); q.on('end', () => console.log('app:', b)); }
    return r.end('ok');
  }
  if (!local) { r.statusCode = 403; return r.end('editor is localhost-only'); }
  if (u.pathname === '/recent') return r.end(recent.join(', '));
  if (u.pathname === '/keymap' && q.method === 'GET') return r.end(fs.readFileSync(KM, 'utf8'));
  if (u.pathname === '/keymap') { let b = ''; q.on('data', d => b += d); q.on('end', () => { try { JSON.parse(b); fs.writeFileSync(KM, b); r.end('Saved'); } catch (e) { r.end('Invalid JSON: ' + e.message); } }); return; }
  r.setHeader('Content-Type', 'text/html'); r.end(PAGE);
}).listen(cfg.port, '0.0.0.0', () => console.log(`relay on :${cfg.port}, editor at http://localhost:${cfg.port}/`));
