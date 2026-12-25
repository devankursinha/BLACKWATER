'use strict';
// Puts the phone app together. api is empty when the server hands it out itself, or the server's address when it is served from somewhere that never sleeps.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PUB = path.join(__dirname, 'public'), TY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
module.exports = function (A, api) {
  const V = { ...A, api, cats: JSON.stringify(A.cats).replace(/</g, '\\u003c'), tints: JSON.stringify(A.tints), own: JSON.stringify(fs.readdirSync(PUB).filter(f => f.startsWith(A.theme + '-') && !f.endsWith('.png')).map(f => '/' + f)), rules: '' }, fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => String(V[k])), files = {};
  const inline = crypto.createHash('sha256').update((fill(fs.readFileSync(path.join(PUB, 'index.html'), 'utf8')).match(/<script>([^]*?)<\/script>/) || [])[1] || '').digest('base64');
  const csp = "default-src 'self'; connect-src 'self' " + api + "; script-src 'self' 'sha256-" + inline + "'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'self'";
  if (api) V.rules = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">';
  for (const f of fs.readdirSync(PUB)) { if (/^(troubles|itch)-/.test(f) && !f.startsWith(A.theme + '-')) continue; let b = fs.readFileSync(path.join(PUB, f)); const skin = path.join(__dirname, 'skins', A.theme + '.css'); if (f === 'look.css' && fs.existsSync(skin)) b = Buffer.concat([b, fs.readFileSync(skin)]); if (/\.(html|js|css)$/.test(f)) b = Buffer.from(fill(b.toString('utf8'))); files['/' + f] = { b, t: TY[path.extname(f)] || 'application/octet-stream' }; }
  files['/manifest.json'] = { t: 'application/json', b: Buffer.from(JSON.stringify({ id: '/', name: A.name, short_name: A.short, description: A.line, start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait', background_color: A.color, theme_color: A.color, icons: [['any', 192], ['any', 512], ['maskable', 512]].map(([p, n]) => ({ src: `/${A.theme}-${p === 'any' ? n : 'mask'}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p })) })) };
  return { files, csp };
};
if (require.main === module) {
  const kinds = require('./kinds'), A = kinds[process.env.APP || 'troubles'], out = path.join(__dirname, process.env.OUT || 'dist'); if (!/^https?:\/\/[\w.:-]+$/.test(process.env.API || '')) throw new Error('API must be the server address, with no slash at the end');
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); for (const [n, f] of Object.entries(module.exports(A, process.env.API).files)) fs.writeFileSync(path.join(out, n), f.b); console.log(A.name + ' is ready in ' + out);
}
