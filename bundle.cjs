const fs = require('fs'),
  read = (n) => fs.readFileSync(n, 'utf8'),
  uri = (f, m) => 'data:' + m + ';base64,' + fs.readFileSync(f).toString('base64')
const { icons } = require('./assets.js')
const font = ['latin', 'cyrillic']
  .map(
    (t) =>
      '@font-face{font-family:Manrope;font-weight:200 800;src:url(' +
      uri(
        'node_modules/@fontsource-variable/manrope/files/manrope-' + t + '-wght-normal.woff2',
        'font/woff2',
      ) +
      ') format("woff2");unicode-range:' +
      (t === 'latin' ? 'U+0000-00FF,U+2000-206F,U+20BD,U+2100-22FF' : 'U+0400-052F,U+20BD') +
      '}',
  )
  .join('')
let js = require('esbuild')
  .buildSync({
    stdin: { resolveDir: process.cwd(), contents: read('app.js') + '\n' },
    minify: true,
    target: 'es2020',
    bundle: true,
    write: false,
  })
  .outputFiles[0].text.replaceAll('</script', '<\\/script')
  .replace('FALLBACK', () => uri('fallback.webp', 'image/webp'))
let html = read('index.html')
  .replace(/!([a-z0-9-]+)/g, (_, n) => icons[n])
  .replace('STYLE', () => font + read('style.css'))
  .replace('SCRIPT', () => js)
const licenses = ['three', '@tabler/icons', '@fontsource-variable/manrope']
  .map((p) => read('node_modules/' + p + '/LICENSE'))
  .join('\n')
fs.writeFileSync('RigLab.html', html + '\n<!--\n' + licenses.replaceAll('--', '—') + '\n-->')
