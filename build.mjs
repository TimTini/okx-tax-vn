import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const css = read('style.css');
const script = read('okx.js').replace('export async function loadSpot','async function loadSpot') + '\n' + read('app.js').replace(/^import .*okx\.js.*$/m,'');
const page = read('index.html').replace(/<meta name="client-hash" content="[^"]*">/, '<meta name="client-hash" content="">');
const html = page.replace("connect-src 'self' https://api.coingecko.com", "connect-src 'self' https://www.okx.com https://api.coingecko.com")
  .replace("script-src 'self'", "script-src " + hash(script))
  .replace("style-src 'self'", "style-src " + hash(css))
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>'+css+'</style>')
  .replace('<script type="module" src="./app.js"></script>', () => '<script type="module">'+script+'</script>');
if (!html.includes('<style>') || !html.includes('<script type="module">') || /^import /m.test(script)) throw Error('Unexpected input');
writeFileSync('okx-local.html', html);
writeFileSync('okx-local.txt', html);
const digest = createHash('sha256').update(html).digest('hex');
writeFileSync('index.html', page.replace('name="client-hash" content=""', 'name="client-hash" content="'+digest+'"'));
