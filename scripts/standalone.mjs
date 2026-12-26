// Bundle the production game as a single local file. All fonts, art, and
// audio use data URLs so the copy works even when opened from file://.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname, extname } from 'node:path'
import assert from 'node:assert/strict'

const root = resolve('dist')
const types = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }
async function embed(file) {
  const type = types[extname(file)]
  assert(type && file.startsWith(root))
  return 'data:' + type + ';base64,' + (await readFile(file, 'base64'))
}

let html = await readFile(resolve(root, 'index.html'), 'utf8')
const jsTag = html.match(/<script [^>]*src="([^"]+)"[^>]*><\/script>/)
const cssTag = html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/)
assert(jsTag && cssTag)
const cssPath = resolve(root, cssTag[1])
let css = await readFile(cssPath, 'utf8')
for (const [, url] of css.matchAll(/url\(([^)]+)\)/g)) {
  css = css.replaceAll(url, await embed(resolve(dirname(cssPath), url)))
}
let js = await readFile(resolve(root, jsTag[1]), 'utf8')
const audio = new Set(js.match(/\.\/audio\/[a-z-]+\.mp3/g))
assert(audio.size && js.includes('./letterdrift.svg'))
for (const url of audio) js = js.replaceAll(url, await embed(resolve(root, url)))
const icon = await embed(resolve(root, 'letterdrift.svg'))
js = js.replaceAll('./letterdrift.svg', icon).replaceAll('</script', '<\\/script')
html = html
  .replaceAll('./letterdrift.svg', icon)
  .replace(/^\s*<link rel="preload"[^>]+>/gm, '')
  .replace(cssTag[0], () => '<style>' + css + '</style>')
  .replace(jsTag[0], () => '<script type="module">' + js + '</script>')
const licenses = await readFile(resolve(root, 'licenses.txt'), 'utf8')
html = html.replace('</body>', () => '<script type="text/plain" id="licenses">' + licenses + '</script>\n  </body>')
await writeFile('Letterdrift.html', html)
console.log('Created Letterdrift.html for offline play.')
