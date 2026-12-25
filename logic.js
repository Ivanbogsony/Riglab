import { db } from './assets.js'
export function inspect(ids) {
  const [cpu, cool, mb, gpu, ram, ssd, psu, cs] = ids.map((n, k) => db[k][n])
  const rows = [],
    add = (keys, level, title, note) => rows.push({ keys, level, title, note })
  const watts = Math.round(cpu.w * 1.35 + gpu.w + 42 + ram.a * 3 + 5)
  const power = Math.max(500, Math.ceil((watts * 1.2) / 50) * 50)
  add(
    [0, 2],
    cpu.apu || cpu.name.includes('PRO') || !mb.name.endsWith('M K') ? 1 : 0,
    'Процессор и плата',
    'Сокет AM4 подходит. ' +
      (mb.name.endsWith('M K') && !cpu.apu && !cpu.name.includes('PRO')
        ? 'Для выбранной ревизии проверьте версию BIOS перед установкой.'
        : 'Сверьте точную модель процессора и версию BIOS со списком поддержки платы.'),
  )
  add(
    [2, 7],
    0,
    'Плата и корпус',
    'Плата формата microATX помещается в ' +
      cs.name +
      '. Блок питания серии PF имеет стандартный формат ATX.',
  )
  add(
    [1, 0],
    cool.w < cpu.w ? 2 : cool.w < cpu.w * 1.2 ? 1 : 0,
    'Охлаждение CPU',
    'Крепление AM4. TDP процессора ' +
      cpu.w +
      ' Вт, заявленная мощность охлаждения ' +
      cool.w +
      ' Вт. Сравнение ориентировочное.',
  )
  function clearance(k, title, used, max) {
    let d = Math.round((max - used) * 10) / 10
    add(
      [k, 7],
      d < 0 ? 2 : d < 5 ? 1 : 0,
      title,
      used +
        ' мм при лимите ' +
        max +
        ' мм. ' +
        (d < 0
          ? 'Не хватает ' + -d + ' мм.'
          : d < 5
            ? 'Зазор ' + d + ' мм. Проверьте допуски и крепления.'
            : 'Запас ' + d + ' мм.'),
    )
  }
  clearance(1, 'Высота кулера', cool.h, cs.h)
  clearance(3, 'Длина видеокарты', gpu.l, cs.l)
  add(
    [4, 2],
    ram.a > mb.s || ram.a * ram.b > mb.m || ram.a * ram.b > (cpu.apu ? 64 : 128) ? 2 : 0,
    'Слоты и объём памяти',
    ram.a +
      ' × ' +
      ram.b +
      ' ГБ DDR4. На плате ' +
      mb.s +
      ' слота, до ' +
      mb.m +
      ' ГБ.' +
      (ram.a > mb.s
        ? ' Для комплекта не хватает слотов.'
        : ram.a * ram.b > (cpu.apu ? 64 : 128)
          ? 'Превышен лимит памяти процессора.'
          : ''),
  )
  let max = cpu.apu ? 2933 : 3200
  add(
    [4, 0, 2],
    ram.speed > max ? 1 : 0,
    'Частота памяти',
    ram.speed +
      ' МТ/с при штатном пределе CPU ' +
      max +
      ' МТ/с. Может потребоваться профиль XMP. Стабильность на заявленной скорости зависит от BIOS и контроллера памяти.',
  )
  if (/IS-|207|620|720/.test(cool.name))
    add(
      [1, 4],
      1,
      'Зазор над памятью',
      'Проверьте, не заденет ли радиатор высокие планки и соседние слоты.',
    )
  if (mb.name.endsWith('B450MHC'))
    add(
      [2, 5],
      2,
      'Нет слота M.2',
      'У B450MHC доступны SATA. Для выбранного SSD нужна плата со слотом M.2 NVMe.',
    )
  else
    add(
      [5, 2],
      ssd.g > 3 ? 1 : 0,
      'Накопитель',
      'M.2 2280 NVMe, PCIe ' +
        ssd.g +
        '.0 x4. ' +
        (ssd.g > 3
          ? 'На B450 доступна скорость до PCIe 3.0.'
          : 'Интерфейс соответствует основному слоту M.2.'),
    )
  add(
    [3, 6, 2],
    gpu.pins ? 0 : 1,
    'Видеокарта и питание',
    'Слот PCIe x16. ' +
      (gpu.pins
        ? 'Нужно ' + gpu.pins + ' pin. Доступно 2 × 6+2 pin.'
        : 'Уточните разъёмы питания для этой ревизии карты. Доступно 2 × 6+2 pin.'),
  )
  add(
    [6, 3, 0],
    watts > psu.w ? 2 : psu.w < power ? 1 : 0,
    'Мощность блока питания',
    'Оценка нагрузки ' +
      watts +
      ' Вт из ' +
      psu.w +
      ' Вт. ' +
      (watts > psu.w ? 'Недостаточно мощности. ' : '') +
      'Ориентир для RX 580 с запасом — от ' +
      power +
      ' Вт.',
  )
  return { watts, power, rows, level: Math.max(...rows.map((r) => r.level)) }
}
