/* Bundle everything into ONE self-contained HTML file that works offline,
   can be AirDropped / sent to a phone, and needs no local folder. */
const fs = require('fs');
const path = require('path');
const R = __dirname;
const read = p => fs.readFileSync(path.join(R, p), 'utf8');
/* The committed bundle is LF-only. Sources checked out with CRLF (the Windows
   default without .gitattributes) would otherwise produce a build that differs
   from HEAD on every line, making the diff useless. Normalise as we read. */
const lf = s => s.replace(/\r\n/g, '\n');

let html = lf(read('index.html'));
const css = lf(read('src/style.css'));
const three = lf(read('vendor/three.min.js'));
const shaders = lf(read('src/shaders.js'));
const audio = lf(read('src/audio.js'));
const backdrop = lf(read('src/backdrop.js'));
const weather = lf(read('src/weather.js'));
const app = lf(read('src/app.js'));

for (const [n, s] of [['three.min.js', three], ['shaders.js', shaders], ['audio.js', audio], ['backdrop.js', backdrop],
                      ['weather.js', weather], ['app.js', app]]) {
  if (/<\/script/i.test(s)) throw new Error(n + ' contains a literal </script> tag, cannot inline safely');
}

/* Each replacement must actually match, otherwise a renamed file / edited
   <head> would silently produce a "standalone" page with a dead reference. */
function mustReplace(src, pattern, replacement, label) {
  const out = src.replace(pattern, replacement);
  if (out === src) throw new Error('build-standalone: ' + label + ' pattern not found in index.html (build would emit a broken page)');
  return out;
}

html = mustReplace(html, '<link rel="stylesheet" href="src/style.css">', '<style>\n' + css + '\n</style>', 'stylesheet link');
html = html.replace(/<script src="[^"]+"><\/script>\s*/g, '');
// the archive fallback only exists in the folder edition
html = html.replace(
  /<a href="archive\/rainfall-as-rain-realistic\.html">[^<]*<\/a>/,
  '<span style="color:#8fd6ff">请使用归档目录中的 Canvas 2D 版本 / use the Canvas 2D edition</span>'
);
const bundle = [
  '<script>\n' + three + '\n</script>',
  '<script>\n' + shaders + '\n</script>',
  '<script>\n' + audio + '\n</script>',
  '<script>\n' + backdrop + '\n</script>',
  '<script>\n' + weather + '\n</script>',
  '<script>\n' + app + '\n</script>'
].join('\n');
html = html.replace('</body>', bundle + '\n</body>');

const out = path.join(R, 'Rainform-Ultimate-standalone.html');
fs.writeFileSync(out, html, 'utf8');
console.log('written:', out);
console.log('size:', (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1), 'KB');
const external = (html.match(/(?:src|href)="(?!#)[^"]+"/g) || []).length;
console.log('external refs:', external);
if (external > 0) throw new Error('build-standalone: ' + external + ' external reference(s) left in the bundle');

module.exports = { html, out };
