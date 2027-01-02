import { build } from 'vite'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'

const { output } = await build({
  base: './',
  build: {
    write: false,
    assetsInlineLimit: 100000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const sources = {}
const notices = await readFile('THIRD-PARTY.txt', 'utf8')
for (const name of await readdir('public')) {
  const type = name.endsWith('.hdr')
    ? 'application/octet-stream'
    : name.endsWith('.mp3')
      ? 'audio/mpeg'
      : name.endsWith('.jpg')
        ? 'image/jpeg'
        : 'image/webp'
  sources[name] = 'data:' + type + ';base64,' + (await readFile('public/' + name)).toString('base64')
}
const css = output
  .find((a) => a.fileName.endsWith('.css'))
  .source.replace(/url\([^)]*?([a-z0-9]+\.(?:webp|jpg))\)/g, (_, name) => 'url(' + sources[name] + ')')
const js = output.find((a) => a.type === 'chunk').code.replaceAll('</script', '<\\/script')
const html = output
  .find((a) => a.fileName === 'index.html')
  .source.replace(
    '</body>',
    () =>
      '<template id="third-party-notices">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
  .replace(/<link rel="preload".+?>/, '')
  .replace(/<link rel="stylesheet".+?>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module".+?<\/script>/,
    () => '<script type="module">window.gameFiles=' + JSON.stringify(sources) + ';' + js + '</script>',
  )
await mkdir('offline', { recursive: true })
await writeFile('offline/Monsoon-Drive.html', html)
