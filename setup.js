// usage: node setup.js <pc-lan-ip> [hdmi-input-number] [port]
const fs = require('fs'), crypto = require('crypto');
const [ip, hdmi = '0', port = '8766'] = process.argv.slice(2);
if (!ip) { console.log('usage: node setup.js <pc-lan-ip> [hdmi-input-number] [port]'); process.exit(1); }
const token = crypto.randomBytes(12).toString('hex');
fs.writeFileSync(__dirname + '/app/config.js', `window.CFG = ${JSON.stringify({ server: `http://${ip}:${port}`, token, hdmi: +hdmi, debug: false })};\n`);
fs.writeFileSync(__dirname + '/server/config.json', JSON.stringify({ port: +port, token }, null, 2) + '\n');
console.log('Wrote app/config.js and server/config.json. Next: python pack.py, install HdmiRemote.wgt on the TV, node server/server.js');
