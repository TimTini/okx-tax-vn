import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const css = read('style.css');
const script = read('okx.js').replace('export async function loadSpot','async function loadSpot') + '\n' + read('app.js').replace(/^import .*okx\.js.*$/m,'');
const html = read('index.html')
  .replace("script-src 'self'", "script-src " + hash(script))
  .replace("style-src 'self'", "style-src " + hash(css))
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>'+css+'</style>')
  .replace('<script type="module" src="./app.js"></script>', () => '<script type="module">'+script+'</script>');
if (!html.includes('<style>') || !html.includes('<script type="module">') || /^import /m.test(script)) throw Error('Unexpected input');
writeFileSync('okx-local.html', html);
