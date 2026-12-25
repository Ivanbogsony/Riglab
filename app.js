import { db, pics, icons, urls } from './assets.js'
import { viewer } from './view.js'
import { inspect } from './logic.js'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  ic = (s) => icons[s] || '',
  fmt = (n) => n.toLocaleString('ru-RU') + ' ₽',
  esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    )
const cats = [
    'Процессор',
    'Кулер процессора',
    'Материнская плата',
    'Видеокарта',
    'Оперативная память',
    'SSD-накопитель',
    'Блок питания',
    'Корпус',
  ],
  tones = ['#ff5816', '#3886ff', '#9e5aff', '#20c997', '#f44381', ''],
  toneNames = ['Оранжевый', 'Синий', 'Фиолетовый', 'Мятный', 'Розовый', 'Выключить подсветку']
const sources = [
  'https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-3000-series/amd-ryzen-5-3600.html',
  db[1][0].url,
  'https://www.gigabyte.com/Motherboard/B450M-K-rev-10/sp',
  'https://www.sapphiretech.com/en/consumer/nitro-rx-580-8g-g5',
  'https://www.xpg.com/index.php/us/xpg/dram-modules-gammix-d35-ddr4?tab=spec',
  'https://us-shop.adata.com/products/legend-710-pcie-gen3-x4-m-2-2280-solid-state-drive',
  'https://deepcool.com/products/PowerSupplyUnits/powersupplyunits/PF500D-230V-Power-Supply-Unit/2021/15140.shtml',
  db[7][0].url,
]
const zero = () => ({ name: 'Моя сборка', ids: Array(8).fill(0), prices: {}, tone: 0 }),
  levels = ['good', 'warn', 'bad'],
  signals = ['check', 'alert-triangle', 'circle-x'],
  labels = ['Всё совместимо', 'Есть замечания', 'Есть конфликты']
const get = (key, init) => {
  try {
    return JSON.parse(localStorage.getItem('riglab1.' + key)) ?? init
  } catch {
    return init
  }
}
const put = (key, v) => {
  try {
    localStorage.setItem('riglab1.' + key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
function clean(v) {
  if (
    typeof v?.name !== 'string' ||
    !Array.isArray(v.ids) ||
    v.ids.length !== 8 ||
    !v.ids.every((x, k) => Number.isInteger(x) && db[k][x])
  )
    throw Error()
  let t = zero()
  t.name = v.name.trim().slice(0, 40) || t.name
  t.ids = v.ids.slice()
  if (Number.isInteger(v.tone) && tones[v.tone] !== undefined) t.tone = v.tone
  for (let [k, p] of Object.entries(v.prices || {}))
    if (/^\d-\d{1,3}$/.test(k) && Number.isInteger(p) && p >= 0 && p <= 999999) t.prices[k] = p
  return t
}
const builtin = db.map((list) => list.length)
const extras = []
function customPart(k, v) {
  let variant = String(v.variant || '').trim()
  if (!/^[a-zа-яё0-9+.\-/ ()_]{1,48}$/i.test(variant)) throw Error('Укажите модель буквами и цифрами')
  function number(key, min, max, arr) {
    let x = +v[key]
    if (!Number.isInteger(x) || x < min || x > max || (arr && !arr.includes(x)))
      throw Error('Проверьте параметры')
    return x
  }
  const p = number('p', 0, 999999)
  if (k === 3) {
    let w = number('w', 60, 360),
      l = number('l', 100, 400),
      size = number('size', 4, 8, [4, 8]),
      pins = v.pins
    if (!['6', '8', '8 + 6', '8 + 8'].includes(pins)) throw Error()
    let fields = { variant, w, l, size, pins, p }
    return {
      name: variant + ' RX 580 ' + size + ' ГБ',
      spec: 'GDDR5 · ' + l + ' мм · ' + w + ' Вт · ' + pins + ' pin · своя модель',
      p,
      l,
      w,
      v: size,
      pins,
      fields,
    }
  }
  if (k === 4) {
    let a = number('a', 1, 4, [1, 2, 4]),
      b = number('b', 4, 32, [4, 8, 16, 32]),
      speed = number('speed', 1600, 5200)
    let fields = { variant, a, b, speed, p }
    return {
      name: 'XPG GAMMIX ' + variant + ' ' + a * b + ' ГБ ' + speed,
      spec: 'ADATA · DDR4 · ' + a + ' × ' + b + ' ГБ · ' + speed + ' МТ/с · свой комплект',
      p,
      a,
      b,
      speed,
      color: 'Black',
      fields,
    }
  }
  throw Error()
}
function register(k, v) {
  let obj = customPart(k, v),
    id = db[k].findIndex((x) => x.fields && JSON.stringify(x.fields) === JSON.stringify(obj.fields))
  if (id < 0) {
    db[k].push(obj)
    extras.push({ k, v: obj.fields })
    id = db[k].length - 1
  }
  return id
}
function createPart(k) {
  let gpu = k === 3
  const inp = (title, id, val, lo, hi) =>
    '<label>' +
    title +
    '<input required name="' +
    id +
    '" ' +
    (lo === undefined
      ? 'type="text" maxlength="48" placeholder="' + val + '"'
      : 'type="number" step="1" min="' + lo + '" max="' + hi + '" value="' + val + '"') +
    '></label>'
  const sel = (title, id, values) =>
    '<label>' +
    title +
    '<select name="' +
    id +
    '">' +
    values.map((x) => '<option>' + x + '</option>').join('') +
    '</select></label>'
  let controls = gpu
    ? sel('Видеопамять, ГБ', 'size', [8, 4]) +
      inp('Длина, мм', 'l', 260, 100, 400) +
      inp('Потребление, Вт', 'w', 185, 60, 360) +
      sel('Питание, pin', 'pins', ['8', '6', '8 + 6', '8 + 8'])
    : sel('Модулей', 'a', [1, 2, 4]) +
      sel('Один модуль, ГБ', 'b', [16, 8, 4, 32]) +
      inp('Скорость, МТ/с', 'speed', 3200, 1600, 5200)
  modal(
    gpu ? 'Своя RX 580' : 'Своя GAMMIX DDR4',
    '<p class="dim">Сверьте значения с паспортом детали. При сохранении модель появится в каталоге и заменит текущую позицию.</p><form class="scroll" id="customForm">' +
      inp(
        gpu ? 'Производитель и серия без RX 580' : 'Серия без XPG GAMMIX',
        'variant',
        gpu ? 'Например, Sapphire Pulse' : 'Например, D35',
      ) +
      '<div class="fields">' +
      controls +
      inp('Цена, ₽', 'p', gpu ? 5500 : 3000, 0, 999999) +
      '</div><p class="bad" role="alert"></p><div class="actions"><button type="button" class="outline" data-do="pick:' +
      k +
      '">Назад</button><button type="submit" class="primary">Добавить</button></div></form>',
  )
  $('#customForm').onsubmit = (e) => {
    e.preventDefault()
    try {
      let i = register(k, Object.fromEntries(new FormData(e.target)))
      put('custom', extras)
      acts.select(k, i)
    } catch (err) {
      $('#customForm p').textContent = err.message || 'Проверьте значения'
    }
  }
}
function share() {
  let custom = {}
  build.ids.forEach((i, k) => {
    if (i >= builtin[k]) custom[k] = db[k][i].fields
  })
  return { riglab: 1, ...build, custom, components: parts.map((d) => d.name + ' · ' + d.spec) }
}
function restore(v) {
  if (v.riglab !== 1 || !Array.isArray(v.components) || !Array.isArray(v.ids) || v.ids.length !== 8)
    throw Error()
  let adds = []
  v.ids.forEach((i, k) => {
    if (!Number.isInteger(i) || i < 0) throw Error()
    let extra = i >= builtin[k],
      d = extra ? customPart(k, v.custom[k]) : db[k][i]
    if (d.name + ' · ' + d.spec !== v.components[k]) throw Error()
    if (extra) adds.push([k, i, d.fields])
  })
  let temp = clean({ ...v, ids: Array(8).fill(0) })
  temp.ids = v.ids.slice()
  for (let [k, i, fields] of adds) {
    let id = register(k, fields)
    temp.ids[k] = id
    let p = temp.prices[k + '-' + i]
    delete temp.prices[k + '-' + i]
    if (p !== undefined) temp.prices[k + '-' + id] = p
  }
  put('custom', extras)
  return temp
}

try {
  for (let { k, v } of get('custom', [])) register(k, v)
} catch {}
let build = zero(),
  saved = [],
  dark = get('dark', false),
  report,
  parts,
  view,
  timer,
  old
try {
  build = clean(get('draft', build))
  saved = get('saved', []).map(clean)
} catch {}
const price = (k, i = build.ids[k]) => build.prices[k + '-' + i] ?? db[k][i].p,
  total = () => build.ids.reduce((a, i, k) => a + price(k, i), 0)
const dialog = $('dialog')
function btn(act, i, t) {
  return (
    '<button class="icon" title="' +
    t +
    '" aria-label="' +
    t +
    '" data-do="' +
    act +
    '">' +
    ic(i) +
    '</button>'
  )
}
function row(act, i, t, n = '') {
  return (
    '<button class="pick" data-do="' +
    act +
    '">' +
    ic(i) +
    '<span>' +
    t +
    (n ? '<small>' + n + '</small>' : '') +
    '</span>' +
    ic('chevron-right') +
    '</button>'
  )
}
function modal(title, html) {
  $('#modal').innerHTML =
    '<div class="top"><h2 style="flex:1">' +
    title +
    '</h2>' +
    btn('close', 'x', 'Закрыть') +
    '</div>' +
    html
  if (!dialog.open) dialog.showModal()
}
function toast(msg) {
  clearTimeout(timer)
  $('#toast').textContent = msg
  $('#toast').className = 'show'
  timer = setTimeout(() => ($('#toast').className = ''), 2600)
}
function change(t, msg) {
  old = build
  build = t
  dialog.close()
  update()
  if (msg) toast(msg)
}
function theme() {
  document.documentElement.classList.toggle('dark', dark)
  $('#theme').innerHTML = ic(dark ? 'sun' : 'moon')
  put('dark', dark)
}
function colors() {
  $('#palette').innerHTML =
    ic('bulb') +
    tones
      .map(
        (c, i) =>
          '<button data-do="tone:' +
          i +
          '" class="' +
          (c ? 'color' : 'off') +
          '" style="--swatch:' +
          c +
          '" aria-pressed="' +
          (build.tone === i) +
          '" title="' +
          toneNames[i] +
          '" aria-label="' +
          toneNames[i] +
          '">' +
          (c ? '' : ic('power')) +
          '</button>',
      )
      .join('')
  view?.tint(tones[build.tone])
}
const thumbs = {}
function update(model = true) {
  put('draft', build)
  parts = build.ids.map((i, k) => db[k][i])
  report = inspect(build.ids)
  $('#name').textContent = build.name
  $('#list').innerHTML = parts
    .map((d, k) => {
      let level = Math.max(0, ...report.rows.filter((v) => v.keys.includes(k)).map((v) => v.level))
      let pic =
        build.ids[k] === 0 || thumbs[k + '-' + build.ids[k]]
          ? '<img alt="" src="' + (build.ids[k] === 0 ? pics[k] : thumbs[k + '-' + build.ids[k]]) + '">'
          : '<span class="rep" title="Условное изображение">' +
            ic(
              [
                'cpu',
                'rotate-360',
                'layout-board',
                'device-gamepad-2',
                'circuit-resistor',
                'device-sd-card',
                'bolt',
                'device-desktop',
              ][k],
            ) +
            '</span>'
      return (
        '<button class="part" title="' +
        esc(d.spec) +
        '" data-do="pick:' +
        k +
        '">' +
        pic +
        '<span><small>' +
        cats[k] +
        (level ? '<span class="' + levels[level] + '">' + ic(signals[level]) + '</span>' : '') +
        '</small><strong>' +
        esc(d.name) +
        '</strong></span><b>' +
        fmt(price(k)) +
        '</b>' +
        ic('chevron-right') +
        '</button>'
      )
    })
    .join('')
  $('#sum').innerHTML =
    '<small>Примерная цена ' + ic('info-circle') + '</small><b>' + fmt(total()) + '</b>'
  let n = report.level,
    c = levels[n]
  $('#health').innerHTML =
    '<button data-do="report"><span class="signal ' +
    c +
    '">' +
    ic(n ? 'alert-triangle' : 'shield-check') +
    '</span><span><small>Совместимость</small><b class="' +
    c +
    '">' +
    labels[n] +
    '</b></span>' +
    ic('chevron-right') +
    '</button><button data-do="power"><span class="signal watts">' +
    ic('bolt') +
    '</span><span><small>Потребление</small><b>≈ ' +
    report.watts +
    ' <em>/ ' +
    parts[6].w +
    ' Вт</em></b></span>' +
    ic('chevron-right') +
    '</button>'
  if (model)
    try {
      view?.build(parts)
      colors()
      if (view)
        parts.forEach((v, k) => {
          if (!build.ids[k]) return
          let id = k + '-' + build.ids[k]
          let el = $('[data-do="pick:' + k + '"] .rep')
          if (!el) return
          thumbs[id] ??= view.thumb(k)
          let img = new Image()
          img.src = thumbs[id]
          img.alt = ''
          img.title = '3D-эскиз'
          el.replaceWith(img)
        })
    } catch (e) {
      fallback(e)
    }
}
function health(power) {
  let rows = report.rows.slice().sort((a, b) => b.level - a.level)
  if (power) rows = rows.filter((v) => v.keys.includes(6))
  modal(
    power ? 'Питание' : 'Совместимость',
    '<div class="scroll"><div class="box">' +
      (power
        ? '<b>≈ ' +
          report.watts +
          ' Вт из ' +
          parts[6].w +
          ' Вт</b><p>Процессор ≈ ' +
          Math.round(parts[0].w * 1.35) +
          ' Вт, видеокарта ≈ ' +
          parts[3].w +
          ' Вт, остальное ≈ ' +
          (47 + parts[4].a * 3) +
          ' Вт.</p><small>Учитываем 1,35 × TDP процессора, лимит или типичную нагрузку видеокарты, 42 Вт на плату и вентиляторы, 5 Вт на SSD и по 3 Вт на модуль ОЗУ. Реальные пики могут быть выше. Ориентир учитывает 20% запаса и минимум 500 Вт для этой серии.</small>'
        : '<b class="' +
          levels[report.level] +
          '">' +
          labels[report.level] +
          '</b><small>По данным каталога. Перед покупкой сверьте ревизию, BIOS, кабели и зазоры с установленными вентиляторами.</small>') +
      '</div>' +
      rows
        .map(
          (v) =>
            '<div class="entry"><div class="' +
            levels[v.level] +
            '">' +
            ic(signals[v.level]) +
            '</div><span><b>' +
            v.title +
            '</b><small>' +
            v.note +
            '</small></span>' +
            btn('pick:' + v.keys[0], 'chevron-right', 'Заменить деталь') +
            '</div>',
        )
        .join('') +
      '</div><div class="actions"><button class="outline" data-do="about">Данные и ограничения</button><button class="primary" data-do="close">Готово</button></div>',
  )
}
function catalog(k = -1) {
  modal(
    k < 0 ? 'Каталог' : cats[k],
    '<div class="search"><input id="query" type="search" aria-label="Поиск" placeholder="Поиск по каталогу"><select aria-label="Категория" id="category"><option value="-1">Все категории</option>' +
      cats
        .map(
          (v, i) => '<option value="' + i + '" ' + (i === k ? 'selected' : '') + '>' + v + '</option>',
        )
        .join('') +
      '</select></div><div class="top"><label class="filter"><input type="checkbox" id="compat">Только без конфликтов</label><small id="count"></small></div><div id="options" class="scroll"></div><div class="actions" id="customBtn"></div><small>Цены указаны для примера. Нажмите на итоговую сумму, чтобы ввести свои.</small>',
  )
  const plain = (s) =>
    s
      .toLowerCase()
      .replace(/гигабайт/g, 'gigabyte')
      .replace(/гинзуу|ginzuu|гинззу/g, 'ginzzu')
      .replace(/нитро/g, 'nitro')
      .replace(/райзен/g, 'ryzen')
      .replace(/рх/g, 'rx')
      .replace(/гб/g, 'gb')
      .replace(/[^a-zа-я0-9+]/g, '')
  function filter() {
    let type = +$('#category').value,
      words = $('#query').value.split(/\s+/).map(plain).filter(Boolean),
      only = $('#compat').checked,
      items = []
    $('#modal h2').textContent = cats[type] || 'Каталог'
    db.forEach((list, k) => {
      if (type >= 0 && type !== k) return
      list.forEach((d, i) => {
        let text = plain([cats[k], d.name, d.spec].join(' '))
        if (!words.every((w) => text.includes(w))) return
        let ids = build.ids.slice()
        ids[k] = i
        let test = inspect(ids),
          issues = test.rows
            .filter((r) => r.keys.includes(k) && r.level)
            .sort((a, b) => b.level - a.level)
        if (only && issues.some((x) => x.level === 2)) return
        let sel = build.ids[k] === i,
          problem = issues[0]
        items.push(
          '<button class="pick ' +
            (sel ? 'selected' : '') +
            '" data-do="select:' +
            k +
            ':' +
            i +
            '"><span>' +
            esc(d.name) +
            '<small>' +
            esc(d.spec) +
            '</small>' +
            (problem
              ? '<small class="' +
                levels[problem.level] +
                '">' +
                (problem.level === 2 ? 'Конфликт' : 'Проверьте') +
                ' · ' +
                problem.title +
                '</small>'
              : '') +
            '</span><b>' +
            fmt(price(k, i)) +
            '</b>' +
            ic(sel ? 'check' : 'chevron-right') +
            '</button>',
        )
      })
    })
    let custom = [3, 4].filter((i) => type < 0 || type === i)
    $('#customBtn').style.display = custom.length ? 'flex' : 'none'
    $('#customBtn').innerHTML = custom
      .map(
        (i) =>
          '<button class="outline" data-do="create:' +
          i +
          '">' +
          ic('plus') +
          (i === 3 ? 'Своя RX 580' : 'Своя GAMMIX') +
          '</button>',
      )
      .join('')
    $('#count').textContent = 'Найдено ' + items.length
    $('#options').innerHTML =
      items.join('') ||
      '<p class="box">Ничего не найдено. Попробуйте другую модель или сбросьте фильтр.</p>'
    $('#options').scrollTop = 0
  }
  $('#query').oninput = filter
  $('#compat').onchange = filter
  $('#category').onchange = filter
  filter()
  if (innerWidth > 750) $('#query').focus()
}

function edit(title, save) {
  modal(
    title,
    '<label>Название сборки<input style="margin-top:8px" id="buildName" maxlength="40" value="' +
      esc(build.name) +
      '"></label>' +
      (save
        ? '<p class="dim">Сборки хранятся в этом браузере. Для переноса используйте экспорт JSON.</p>'
        : '') +
      '<div class="actions"><button class="outline" data-do="close">Отмена</button><button class="primary" id="accept">Сохранить</button></div>',
  )
  let el = $('#buildName')
  el.focus()
  el.select()
  el.onkeydown = (e) => {
    if (e.key === 'Enter') $('#accept').click()
  }
  $('#accept').onclick = () => {
    let name = el.value.trim()
    if (!name) {
      el.focus()
      return
    }
    let t = clean({ ...build, name })
    function done() {
      if (save) {
        let list = [t, ...saved.filter((x) => x.name !== name)]
        if (!put('saved', list)) {
          modal(
            'Не удалось сохранить',
            '<p>Хранилище браузера недоступно. Скачайте сборку в файл.</p>' +
              row('json', 'download', 'Скачать JSON'),
          )
          return
        }
        saved = list
      }
      build = clean(t)
      update(false)
      dialog.close()
      if (save) toast('Сборка сохранена')
    }
    if (save && saved.some((x) => x.name === name)) {
      confirmAction('Обновить «' + esc(name) + '»?', 'Старая версия будет заменена.', done, 'Обновить')
    } else done()
  }
}
function confirmAction(title, text, go, label) {
  modal(
    title,
    '<p>' +
      text +
      '</p><div class="actions"><button class="outline" data-do="close">Отмена</button><button class="primary" id="accept">' +
      label +
      '</button></div>',
  )
  $('#accept').onclick = go
}
function collection() {
  modal(
    'Мои сборки',
    '<div class="scroll">' +
      (saved.length
        ? saved
            .map(
              (v, i) =>
                '<div class="top"><button class="pick" data-do="open:' +
                i +
                '"><span>' +
                esc(v.name) +
                '<small>' +
                db[0][v.ids[0]].name +
                ' · ' +
                db[3][v.ids[3]].name +
                '</small></span>' +
                ic('chevron-right') +
                '</button>' +
                btn('remove:' + i, 'trash', 'Удалить') +
                '</div>',
            )
            .join('')
        : '<p class="box">Здесь появятся сохранённые конфигурации. Текущая сборка автоматически хранится как черновик.</p>') +
      '</div><div class="actions"><button class="outline" data-do="import">Импорт JSON</button><button class="primary" data-do="save">Сохранить текущую</button></div>',
  )
}
function prices() {
  modal(
    'Цены комплектующих',
    '<p class="dim">Стартовые цены условные и не обновляются из магазинов. Укажите стоимость каждой позиции в рублях.</p><div class="scroll">' +
      parts
        .map(
          (d, k) =>
            '<label class="entry"><span>' +
            d.name +
            '</span><input type="number" min="0" max="999999" step="1" value="' +
            price(k) +
            '"></label>',
        )
        .join('') +
      '</div><div class="actions"><button class="outline" id="defaults">Сбросить цены</button><button id="apply" class="primary">Применить</button></div>',
  )
  let inputs = $$('#modal input')
  $('#defaults').onclick = () => inputs.forEach((el, k) => (el.value = parts[k].p))
  $('#apply').onclick = () => {
    for (let el of inputs) {
      el.required = true
      if (!el.reportValidity()) return
    }
    inputs.forEach((el, k) => (build.prices[k + '-' + build.ids[k]] = +el.value))
    update(false)
    dialog.close()
  }
}
function download(type) {
  let s =
    type === 'json'
      ? JSON.stringify(share(), null, 2)
      : [
          build.name,
          '',
          ...parts.map((d, k) => cats[k] + ' — ' + d.name + ' · ' + d.spec + ' · ' + fmt(price(k))),
          '',
          'Примерная стоимость — ' + fmt(total()),
          'Цены указаны для примера или введены вручную.',
          '',
          labels[report.level] + ' по базовым проверкам',
          ...report.rows.map((r) => ['✓', '!', '×'][r.level] + ' ' + r.title + ' — ' + r.note),
          '',
          'Перед покупкой уточните BIOS, ревизии деталей и размеры у производителей. Нагрузка оценочная.',
        ].join('\r\n')
  let a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([s], { type: type === 'json' ? 'application/json' : 'text/plain;charset=utf-8' }),
  )
  a.download = build.name.replace(/[<>:"/\\|?*]/g, '_') + '.' + type
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  dialog.close()
}
function about() {
  modal(
    'О конфигураторе',
    '<div class="scroll"><div class="box">RigLab · ' +
      db.flat().length +
      ' вариантов<p class="dim">Базовый корпус повторяет дизайн SL200. Для остальных используются общие формы с поправкой на размеры. Подсветка условная. Ревизии могут отличаться. Проверки охватывают типовые ограничения, без гарантии посадки и стабильности. Расчёт потребления и цены примерные.</p></div><p style="margin:15px 0">Характеристики базовой конфигурации</p>' +
      sources
        .map(
          (s, k) =>
            '<div class="entry"><span><a target="_blank" rel="noopener" href="' +
            s +
            '">' +
            db[k][0].name +
            '</a></span><a target="_blank" rel="noopener" class="dim" href="' +
            esc(urls[k]) +
            '">Фото</a></div>',
        )
        .join('') +
      '<p class="dim" style="padding-top:12px">Каталог дополнен данными <a href="https://github.com/docyx/pc-part-dataset" target="_blank" rel="noopener">PC Part Dataset</a> и спецификациями производителей. Некоторые параметры обобщены для линейки. Цвета и суффиксы моделей могут обозначать разные ревизии.</p></div><button class="outline" data-do="close">Закрыть</button>',
  )
}
function full(force) {
  let stage = $('#stage')
  let b = force ?? !stage.classList.contains('big')
  stage.classList.toggle('big', b)
  $('#expand').innerHTML = ic(b ? 'minimize' : 'maximize')
  $('#expand').title = b ? 'Свернуть' : 'На весь экран'
}
function explode(b) {
  $('[data-do="whole"]').classList.toggle('chosen', !b)
  $('[data-do="explode"]').classList.toggle('chosen', b)
  view?.explode(b)
}
const acts = {
  create: createPart,
  home() {
    full(false)
    dialog.close()
    window.scrollTo(0, 0)
  },
  catalog: () => catalog(),
  pick: (k) => catalog(k),
  select(k, i) {
    let ids = build.ids.slice()
    ids[k] = i
    change({ ...build, ids })
    if (report.level === 2) health(false)
  },
  close: () => dialog.close(),
  theme() {
    dark = !dark
    theme()
  },
  plus: () => view?.scale(1.13),
  minus: () => view?.scale(1 / 1.13),
  reset: () => view?.reset(),
  explode: () => explode(true),
  whole: () => explode(false),
  expand: () => full(),
  tone(i) {
    build.tone = i
    colors()
    put('draft', build)
  },
  prices,
  about,
  save: () => edit('Сохранить сборку', true),
  rename: () => edit('Название сборки', false),
  report: () => health(false),
  power: () => health(true),
  saved: collection,
  open: (i) => change(clean(saved[i]), 'Сборка открыта'),
  remove: (i) =>
    confirmAction(
      'Удалить «' + esc(saved[i].name) + '»?',
      'Текущий черновик останется на месте.',
      () => {
        saved.splice(i, 1)
        put('saved', saved)
        collection()
      },
      'Удалить',
    ),
  actions() {
    modal(
      'Действия со сборкой',
      '<div class="scroll">' +
        (old ? row('undo', 'arrow-back-up', 'Отменить последнее изменение') : '') +
        row('prices', 'pencil', 'Изменить цены') +
        row('base', 'restore', 'Вернуть стартовую сборку') +
        row('import', 'folder', 'Открыть файл JSON') +
        row('about', 'info-circle', 'Данные и ограничения') +
        '</div>',
    )
  },
  undo() {
    change(old)
    old = null
  },
  base() {
    change(zero(), 'Стартовая сборка восстановлена')
    explode(false)
  },
  export() {
    modal(
      'Экспорт сборки',
      '<div>' +
        row(
          'txt',
          'file-text',
          'Список комплектующих',
          'TXT · цены, характеристики и результаты проверок',
        ) +
        row(
          'json',
          'file-download',
          'Файл сборки',
          'JSON · можно открыть в RigLab на другом устройстве',
        ) +
        '</div>',
    )
  },
  txt: () => download('txt'),
  json: () => download('json'),
  import() {
    let file = document.createElement('input')
    file.type = 'file'
    file.accept = '.json'
    file.onchange = async () => {
      if (!file.files[0]) return
      try {
        if (file.files[0].size > 100000) throw Error()
        let v = JSON.parse(await file.files[0].text())
        change(restore(v), 'Сборка загружена')
      } catch {
        modal(
          'Не удалось открыть файл',
          '<p>Выберите JSON, сохранённый в этой версии RigLab.</p>' +
            row('import', 'folder', 'Другой файл'),
        )
      }
    }
    file.click()
  },
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-do]')
  if (!b) return
  let [act, ...p] = b.dataset.do.split(':')
  acts[act](...p.map(Number))
})
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open) full(false)
})
function fallback(e) {
  console.warn(e)
  view = null
  $('#fallback').hidden = false
  $('#fallback').innerHTML =
    '<img alt="Ginzzu SL200" src="FALLBACK"><p>Для интерактивной модели включите WebGL 2.</p>'
  $$('.seg,.zoom,.swatches,.hint').forEach((el) => (el.style.display = 'none'))
}
theme()
try {
  view = viewer($('canvas'), (k) => catalog(k))
} catch (e) {
  fallback(e)
}
update()
