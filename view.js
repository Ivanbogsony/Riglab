import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const PI = Math.PI,
  H = PI / 2
export function viewer(canvas, select) {
  const r = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  })
  r.setPixelRatio(Math.min(2, window.devicePixelRatio * 1.35))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 1, 6000)
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  scene.add(new T.HemisphereLight(0xe4eeff, 0xd4cdd0, 1.04))
  function key(x, y, z, c, p) {
    let d = new T.DirectionalLight(c, p)
    d.position.set(x, y, z)
    scene.add(d)
    if (x === -300) {
      d.castShadow = true
      Object.assign(d.shadow.camera, {
        left: -320,
        right: 320,
        top: 320,
        bottom: -320,
        near: 50,
        far: 1400,
      })
      d.shadow.camera.updateProjectionMatrix()
      d.shadow.mapSize.set(1024, 1024)
      d.shadow.bias = -0.00032
      d.shadow.normalBias = 0.7
    }
  }
  key(-300, 520, 280, 0xfffcf6, 2.55)
  key(320, 130, 320, 0xe5edff, 0.95)
  key(250, 300, -400, 0xeaf0ff, 2)
  let root,
    groups,
    layout,
    cords,
    materials,
    bulbs,
    leds,
    glass,
    shadow,
    spill,
    em,
    hot,
    bulbColor,
    mode = 0,
    amount = 0,
    yaw = 0.61,
    pitch = 0.264,
    zoom = 1,
    dirty = false,
    base = 1
  const unit = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 32)
  let texs = []
  function tex(w, h, draw) {
    let c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    let t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    texs.push(t)
    return t
  }
  function group(p, x = 0, y = 0, z = 0) {
    let a = new T.Group()
    p.add(a)
    a.position.set(x, y, z)
    return a
  }
  function mat(c) {
    if (typeof c !== 'string') return c
    if (!materials[c])
      materials[c] = new T.MeshPhongMaterial({ color: c, specular: 0x25262b, shininess: 26 })
    return materials[c]
  }
  function mesh(p, g, c, x, y, z) {
    let a = new T.Mesh(g, mat(c))
    p.add(a)
    a.position.set(x, y, z)
    return a
  }
  function box(p, c, x, y, z, w, h, d, b = 0) {
    let a = mesh(p, b ? new RoundedBoxGeometry(w, h, d, 1, b) : unit, c, x, y, z)
    if (!b) a.scale.set(w, h, d)
    return a
  }
  function cyl(p, c, x, y, z, rad, d, axis = 'z') {
    let a = mesh(p, cylinder, c, x, y, z)
    a.scale.set(rad, d, rad)
    if (axis === 'z') a.rotation.x = H
    if (axis === 'x') a.rotation.z = H
    return a
  }
  function panel(p, c, x, y, z, w, h, axis = 'z') {
    let a = mesh(p, plane, c, x, y, z)
    a.scale.set(w, h, 1)
    if (axis === 'x') a.rotation.y = H
    if (axis === 'y') a.rotation.x = -H
    return a
  }
  function flat(map, alpha = false, opacity = 1) {
    return new T.MeshBasicMaterial({
      map,
      transparent: alpha,
      opacity,
      depthWrite: !alpha,
      side: T.DoubleSide,
    })
  }
  function paint(p, map, x, y, z, w, h, axis = 'z', a = false, o = 1) {
    return panel(p, flat(map, a, o), x, y, z, w, h, axis)
  }
  function label(p, t, x, y, z, w, h, c = '#ddd', axis = 'z', angle = 0, italic = false) {
    let map = tex(512, 96, (ctx, W, Y) => {
      ctx.fillStyle = c
      ctx.font = (italic ? 'italic ' : '') + '900 77px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(t, W / 2, Y * 0.55, W - 10)
    })
    let a = paint(p, map, x, y, z, w, h, axis, true)
    a.rotateZ(angle)
    return a
  }
  function path(p, c, points, width) {
    let curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
    return mesh(p, new T.TubeGeometry(curve, 24, width, 8), c, 0, 0, 0)
  }
  const dark = '#121318',
    black = '#08090c',
    metal = '#393b40',
    gray = '#222329',
    silver = '#888b90'
  function screw(p, x, y, z, size = 2) {
    cyl(p, black, x, y, z, size + 0.5, 1.8)
    cyl(p, '#55585c', x, y, z + 1, size, 1)
    box(p, dark, x, y, z + 1.6, size * 1.5, 0.7, 0.4).rotation.z = 0.6
  }
  function beam(p, c, x1, y1, x2, y2, z, w, d) {
    let a = box(p, c, (x1 + x2) / 2, (y1 + y2) / 2, z, w, Math.hypot(x1 - x2, y1 - y2), d)
    a.rotation.z = -Math.atan2(x2 - x1, y2 - y1)
    return a
  }
  function glow(p, x, y, z, w, h, axis = 'z', opacity = 0.42) {
    let m = flat(spill, true, opacity)
    m.blending = T.AdditiveBlending
    leds.push(m)
    return panel(p, m, x, y, z, w, h, axis)
  }
  function grid(w, h, pitch, c = '#28292c', honey = false) {
    return tex(Math.round(w * 4), Math.round(h * 4), (g, W, Y) => {
      g.fillStyle = c
      g.fillRect(0, 0, W, Y)
      for (let i = 0; i < Y / (4 * pitch); i++)
        for (let j = 0; j < W / (4 * pitch); j++) {
          let x = (j + 0.5 + (i % 2) * 0.5) * pitch * 4,
            y = (i + 0.5) * pitch * 4
          for (let d = 1; d >= 0; d--) {
            g.fillStyle = d ? '#55555a' : '#08090c'
            g.beginPath()
            if (honey) {
              for (let k = 0; k <= 6; k++)
                g.lineTo(
                  x + Math.sin((k * PI) / 3) * pitch * 2,
                  y + Math.cos((k * PI) / 3) * pitch * 2 + d * 2,
                )
            } else g.arc(x, y + d * 1.3, pitch * 1.48, 0, PI * 2)
            g.fill()
          }
        }
    })
  }
  function fan(parent, x, y, z, rad, lit, axis = 'x') {
    let p = group(parent, x, y, z)
    if (axis === 'x') p.rotation.y = H
    if (axis === 'bottom') p.rotation.x = H
    box(p, black, 0, 0, -6, rad * 2, rad * 2, 10, 5)
    cyl(p, '#060608', 0, 0, 0, rad * 0.96, 3)
    for (let i = 0; i < 9; i++) {
      let blade = new T.Shape()
      blade.moveTo(rad * 0.18, 0)
      blade.bezierCurveTo(rad * 0.4, rad * 0.27, rad * 0.67, rad * 0.22, rad * 0.82, rad * 0.15)
      blade.quadraticCurveTo(rad * 0.92, -rad * 0.08, rad * 0.69, -rad * 0.37)
      blade.quadraticCurveTo(rad * 0.57, -rad * 0.1, rad * 0.27, -rad * 0.13)
      blade.closePath()
      let b = group(p)
      b.rotation.z = (i * PI * 2) / 9
      let a = mesh(
        b,
        new T.ExtrudeGeometry(blade, {
          depth: 1,
          bevelSize: 0.6,
          bevelThickness: 0.5,
          bevelSegments: 1,
        }),
        lit ? '#27242a' : gray,
        0,
        0,
        6,
      )
      a.rotation.x = 0.22
    }
    cyl(p, dark, 0, 0, 8, rad * 0.31, 10)
    cyl(p, '#252629', 0, 0, 13, rad * 0.255, 1.5)
    for (let i of [-1, 1]) for (let j of [-1, 1]) screw(p, i * rad * 0.87, j * rad * 0.87, 0)
    mesh(p, new T.TorusGeometry(rad * 0.915, rad * 0.064, 8, 72), lit ? em : metal, 0, 0, 6)
    if (lit) {
      mesh(p, new T.TorusGeometry(rad * 0.914, rad * 0.028, 8, 72), hot, 0, 0, 9)
      glow(p, 0, 0, 9, rad * 3.1, rad * 3.1, 'z', 0.41)
    }
    return p
  }
  function build(parts) {
    if (root) {
      root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose()
        if (m.geometry && ![unit, plane, cylinder].includes(m.geometry)) m.geometry.dispose()
        m.material?.dispose()
      })
      scene.remove(root)
      texs.forEach((t) => t.dispose())
      texs = []
    }
    let [cpu, cool, mb, gpu, ram, ssd, psu, cs] = parts
    let L = cs.l,
      D = L / 2 + 25,
      E = -D,
      F = D - 31
    base = Math.max(1, (L + 80) / 430)
    cords = []
    materials = {}
    leds = []
    bulbs = []
    root = group(scene)
    em = new T.MeshBasicMaterial()
    hot = new T.MeshBasicMaterial()
    spill = tex(128, 128, (g) => {
      let grad = g.createRadialGradient(64, 64, 1, 64, 64, 64)
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.38, '#ffffff95')
      grad.addColorStop(0.7, '#ffffff2c')
      grad.addColorStop(1, '#ffffff00')
      g.fillStyle = grad
      g.fillRect(0, 0, 128, 128)
    })
    let floor = group(root, 0, -207, 0)
    shadow = floor
    for (let [w, d, o] of [
      [D * 3.9, 540, 0.48],
      [D * 3.1, 330, 0.7],
      [D * 2.7, 245, 0.74],
    ]) {
      let a = paint(floor, spill, 0, 0, 0, w, d, 'y', true, o)
      a.material.color.set(0x15161a)
    }
    let body = group(root),
      board = group(root, E + 9, 173, -71),
      proc = group(root, E + 112, 98, -57),
      sink = group(root, E + 112, 98, -53),
      card = group(root, E + 5, 4, -68),
      memory = group(root, E + 162, 96, -68),
      disk = group(root, E + 67, 30, -65),
      power = group(root, E + 5, -149, 6)
    groups = [body, board, proc, sink, card, memory, disk, power]
    box(body, dark, -10, 5, -96, D * 2 - 20, 394, 8, 3)
    box(body, black, -12, 4, -78, D * 2 - 32, 383, 5)
    box(body, gray, -14, 198, 0, 2 * D - 28, 10, 199, 3)
    box(body, dark, -14, -191, 0, 2 * D - 28, 12, 199, 2)
    box(body, dark, E + 3, 4, 0, 6, 386, 195)
    box(body, dark, F - 3, 4, 0, 8, 386, 192)
    for (let y of [-188, 191]) box(body, gray, -14, y, 94, 2 * D - 24, 16, 10, 2)
    for (let x of [E + 5, F - 5]) box(body, gray, x, 2, 94, 13, 389, 11, 2)
    for (let x of [E + 35, F - 6])
      for (let z of [72, -72]) {
        box(body, dark, x, -201, z, 42, 13, 32, 3)
        box(body, black, x, -206, z, 39, 4, 30)
      }
    paint(body, grid(211, 144, 4), E + 135, 203.5, 0, 211, 144, 'y')
    for (let z of [-60, -35, -5, 10, 40, 65]) {
      if (z === 65 || z === 40) {
        cyl(body, black, F - 26, 204, z, z === 65 ? 9 : 5, 3, 'y')
        cyl(body, z === 65 ? em : metal, F - 26, 206, z, z === 65 ? 6 : 3, 1, 'y')
      } else if (z < -10) {
        box(body, black, F - 26, 204, z, 7, 2, 17)
        box(body, z === -35 ? '#2066b5' : silver, F - 25, 205, z, 2, 1, 14)
      } else cyl(body, black, F - 26, 204, z, 4, 3, 'y')
    }
    let rear = group(body, E - 1, 4, 0)
    rear.rotation.y = -H
    paint(rear, grid(120, 116, 6, '#26272a', true), 14, 114, 1.2, 120, 116)
    box(rear, silver, -66, 98, 1, 39, 153, 3)
    for (let j = 0; j < 6; j++) {
      box(rear, black, -66, 38 + j * 23, 3, 29, 17, 3)
      for (let z of [-1, 1])
        box(rear, j === 3 ? '#285689' : metal, -66 + z * 6, 39 + j * 23, 5, 5, 13, 3)
    }
    for (let j = 0; j < 7; j++) paint(rear, grid(125, 12, 4), 2, 2 - j * 15, 1, 125, 12)
    paint(rear, grid(104, 71, 5, '#26272a', true), -21, -148, 1, 104, 71)
    box(rear, black, 57, -149, 2, 47, 38, 5)
    box(rear, gray, 57, -145, 6, 36, 22, 4)
    for (let x of [-84, 84]) for (let y of [-185, -102, 177]) screw(rear, x, y, 1, 2.7)
    let front = group(body, D - 15, 4, 0)
    front.rotation.y = H
    box(front, gray, 0, 0, -1, 199, 398, 33, 4)
    let face = tex(600, 1200, (g, w, h) => {
      let a = g.createLinearGradient(0, 0, 520, 1200)
      a.addColorStop(0, '#424348')
      a.addColorStop(0.62, '#232429')
      a.addColorStop(1, '#15161a')
      g.fillStyle = a
      g.fillRect(0, 0, w, h)
      g.beginPath()
      g.moveTo(597, 0)
      g.lineTo(600, 1200)
      g.lineTo(0, 1200)
      g.lineTo(202, 1040)
      g.closePath()
      g.fillStyle = '#15161a'
      g.fill()
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(39, 0)
      g.lineTo(202, 1040)
      g.lineTo(0, 1200)
      g.closePath()
      g.clip()
      g.fillStyle = '#08090c'
      g.fillRect(0, 0, w, h)
      for (let i = -300; i < 1300; i += 17) {
        g.strokeStyle = '#36373a'
        g.lineWidth = 7
        g.beginPath()
        g.moveTo(0, i)
        g.lineTo(230, i + 180)
        g.stroke()
      }
    })
    paint(front, face, 0, 0, 15.7, 194, 392)
    label(front, 'GiNZZU', -47, 168, 16, 60, 14, '#e1e2e5', 'z', 0, true)
    if (cs.name.includes('CL') || cs.name.includes('S350')) {
      for (let y of [119, 0, -119]) fan(front, 0, y, 28, 54, true, 'z')
      let m = paint(front, grid(184, 378, 4, '#191a20'), 0, 0, 46, 184, 378, 'z', true, 0.38)
    } else if (!/Ginzzu [BAD]/.test(cs.name)) {
      beam(front, black, -32, -144, 94, 194, 16.3, 9, 2)
      beam(front, em, -32, -144, 94, 194, 17.6, 4.7, 1)
      beam(front, hot, -32, -144, 94, 194, 18.3, 1.7, 0.5)
      for (let i = 1; i < 24; i++)
        glow(front, -32 + (126 * i) / 24, -144 + (338 * i) / 24, 19, 53, 60, 'z', 0.43)
    } else paint(front, grid(155, 186, 4), 0, -68, 16, 155, 186)
    box(body, '#1b1c21', -14, -142, 1, 2 * D - 36, 91, 178, 3)
    paint(body, grid(2 * D - 72, 67, 10, '#202126', true), -13, -145, 90.4, 2 * D - 72, 67)
    paint(body, grid(212, 128, 6), 18, -96, 4, 212, 128, 'y')
    for (let i = 0; i < 7; i++) {
      box(body, metal, E + 7, 4 - i * 15, 9, 5, 12, 141)
      for (let z = -49; z < 80; z += 18) box(body, black, E + 10, 4 - i * 15, z, 2, 6, 13)
    }
    for (let x of [E + 262, F - 30])
      for (let y of [114, -36]) box(body, '#050508', x, y, -73, 24, 90, 10, 4)
    let rr = fan(body, E + 25, 119, 14, 57, true)
    for (let j = 0; j < 24; j++)
      glow(rr, 51 * Math.cos((j * PI) / 12), 51 * Math.sin((j * PI) / 12), 12, 33, 33, 'z', 0.51)
    label(rr, 'G', 0, 0, 14, 20, 14, '#bbb', 'z', 0, true)
    for (let y of [71, 13, -41]) box(body, gray, F - 12, y, 2, 10, 45, 177)
    glass = group(body)
    let glassMat = flat(
      tex(256, 256, (g, w, h) => {
        let a = g.createLinearGradient(0, 200, 256, 28)
        a.addColorStop(0, '#0708144a')
        a.addColorStop(0.68, '#b2cdff10')
        a.addColorStop(0.682, '#ccddff33')
        a.addColorStop(1, '#eaf3ff10')
        g.fillStyle = a
        g.fillRect(0, 0, w, h)
      }),
      true,
      0.58,
    )
    panel(glass, glassMat, -14, 2, 101, D * 2 - 28, 387)
    for (let x of [E + 7, F - 6]) for (let y of [-180, 184]) screw(glass, x, y, 102, 4)
    for (let y of [-116, 126]) box(body, black, E, y, 99, 10, 51, 10, 3)
    // Board and traces
    let bw = mb.s === 2 ? 195 : 237
    box(board, '#161719', bw / 2, -116, 0, bw, 232, 4)
    let seed = 23,
      rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    paint(
      board,
      tex(800, 900, (g, w, h) => {
        g.fillStyle = '#17171a'
        g.fillRect(0, 0, w, h)
        for (let j = 0; j < 600; j++) {
          let x = rand() * w,
            y = rand() * h
          g.strokeStyle = j % 3 ? '#3e3b38' : '#4a494b'
          g.lineWidth = 0.9
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x + 60, y + 60)
          g.lineTo(x + 60, y + 120)
          g.stroke()
          g.fillStyle = '#78726d'
          g.fillRect(x, y, 6, 3)
        }
        for (let j = 0; j < 8; j++) {
          g.fillStyle = '#7b7c82'
          g.beginPath()
          g.moveTo(0, 420 + j * 16)
          g.lineTo(0, 427 + j * 16)
          g.lineTo(300, 727 + j * 16)
          g.lineTo(300, 720 + j * 16)
          g.fill()
        }
      }),
      bw / 2,
      -116,
      2.2,
      bw,
      232,
    )
    for (let y of [-14, -116, -222]) for (let x of [6, bw - 6]) screw(board, x, y, 4, 3)
    for (let i = 0; i < 6; i++) box(board, i === 2 ? black : silver, 15, -18 - i * 21, 14, 27, 19, 26, 1)
    for (let j = 0; j < 10; j++) {
      let x = j < 6 ? 52 : 75 + (j - 6) * 14,
        y = j < 6 ? -31 - j * 14 : -16
      box(board, gray, x, y, 8, 10, 11, 12)
      cyl(board, metal, x - 10, y, 10, 4, 16)
      cyl(board, silver, x - 10, y, 19, 3.8, 2)
    }
    for (let i = 0; i < 55; i++) {
      let x = 30 + rand() * (bw - 38),
        y = -132 - rand() * 91
      box(board, i % 3 === 0 ? metal : black, x, y, 4, 4 + rand() * 12, 3, 5)
    }
    for (let i = 0; i < mb.s; i++) box(board, dark, 153 + i * 10, -77, 6, 7, 140, 11)
    for (let i = 0; i < 2; i++) box(board, gray, 78, -164 - i * 42, 8, 105, 8, 13)
    box(board, metal, bw - 38, -186, 11, 47, 38, 12)
    for (let j = 0; j < 9; j++) box(board, dark, bw - 58 + j * 5, -186, 17, 2, 38, 5)
    label(board, mb.name.toUpperCase(), 86, -190, 10, 96, 10)
    box(board, black, 103, -75, 6, 80, 78, 8)
    box(proc, '#155453', 0, 0, 0, 46, 46, 3)
    box(proc, silver, 0, 0, 3, 42, 42, 4, 2)
    label(proc, 'RYZEN', 0, 3, 5.2, 38, 10, '#202123')
    label(proc, cpu.name.slice(12), 0, -7, 5.2, 32, 7, '#333')
    for (let j = 0; j < ram.a; j++) {
      let x = (j % mb.s) * 10,
        z = Math.floor(j / mb.s) * 45
      box(memory, black, x, 0, z + 17, 7, 132, 34, 1)
      box(
        memory,
        ram.color.includes('White') ? '#dbdbde' : ram.color.includes('Red') ? '#971719' : metal,
        x,
        0,
        z + 34,
        7,
        123,
        4,
      )
      for (let i = 0; i < 6; i++) box(memory, dark, x, 42 - i * 16, z + 36, 8, 4, 2).rotation.z = -0.42
      label(memory, 'XPG', x, -17, z + 37.8, 28, 8, '#fff', 'z', H, true)
    }
    box(disk, ssd.g === 3 ? '#094f78' : '#63262b', 0, 0, 0, 80, 22, 4)
    label(disk, ssd.name.split(' ').slice(0, 3).join(' '), 0, 0, 2.3, 72, 9)
    screw(disk, -37, 0, 3)
    box(power, black, 70, 0, 0, 140, 85, 150, 3)
    label(power, 'DeepCool  PF' + psu.w, 70, 0, 76, 121, 23)
    fan(power, 70, 40, 0, 55, false, 'bottom').rotation.x = -H
    let h = cool.h,
      rad = h < 130 ? 46 : 59
    box(sink, metal, 0, 0, 10, 44, 41, 20, 2)
    if (h > 90) {
      let thick = h > 130 ? 54 : 39
      let twin = /A620|A720|207-XT|206-XT/.test(cool.name)
      if (twin) {
        for (let i = 30; i < h - 8; i += 3) box(sink, metal, -53, 0, i, 36, rad * 2 + 4, 1.4)
        fan(sink, -28, 0, h - rad - 6, rad, false)
      }
      for (let i = 0; i < 6; i++) {
        let x = ((i % 2) - 0.5) * 18,
          y = (Math.floor(i / 2) - 1) * 30
        path(
          sink,
          '#ac754e',
          [
            [x, 0, 12],
            [x, y, 23],
            [x, y, h - 4],
          ],
          3,
        )
        cyl(sink, '#c38b63', x, y, h - 3, 3, 6)
      }
      for (let i = 30; i < h - 8; i += 2.6)
        box(sink, i % 3 === 0 ? '#aaa8a8' : '#83858a', 0, 0, i, thick, rad * 2 + 4, 1.45)
      box(sink, metal, 0, 0, h - 8, thick, rad * 2 + 4, 2, 1)
      for (let i = -3; i <= 3; i++) box(sink, gray, 0, i * 3, h - 6.8, thick, 1, 1)
      let f = fan(sink, thick / 2 + 14, 0, h - rad - 6, rad, /RGB/.test(cool.name))
      label(f, 'ID', 0, 0, 14, 24, 14, '#eee', 'z', 0, true)
      for (let i of [-1, 1])
        path(
          sink,
          silver,
          [
            [13, i * (rad - 6), h - 21],
            [28, i * (rad + 1), h - 17],
            [37, i * (rad - 3), h - 11],
          ],
          1,
        )
    } else {
      box(sink, metal, 0, 0, 17, 96, 96, 17)
      fan(sink, 0, 0, h - 14, 51, false, 'z')
    }
    let l = gpu.l
    box(card, black, l / 2, 1, 67, l, 4, 131, 1)
    box(card, '#72747c', l / 2, 4, 67, l - 6, 3, 132, 1)
    for (let j = 0; j < 8; j++) box(card, gray, 37 + j * 4, 5.8, 69, 2, 0.4, 126).rotation.y = -0.33
    for (let x of [10, l - 12, 92, 145]) for (let z of [15, 118]) cyl(card, black, x, 6, z, 3, 1, 'y')
    let plate = tex(800, 400, (g, w, h) => {
      let a = g.createLinearGradient(0, 100, w, h)
      a.addColorStop(0, '#38383e')
      a.addColorStop(0.52, '#909198')
      a.addColorStop(1, '#686970')
      g.fillStyle = a
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = rand() < 0.5 ? '#ffffff09' : '#0000000c'
        g.fillRect(rand() * w, rand() * h, rand() * 150, 1)
      }
      g.fillStyle = '#25262a'
      g.beginPath()
      g.moveTo(20, 0)
      g.lineTo(710, 0)
      g.lineTo(240, 390)
      g.lineTo(168, 390)
      g.lineTo(620, 20)
      g.lineTo(20, 20)
      g.fill()
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#1a1b20'
        g.fillRect(550 + i * 28, 310, 16, 70)
      }
    })
    paint(card, plate, l / 2, 5.6, 67, l - 7, 130, 'y')
    label(
      card,
      gpu.name.includes('NITRO') ? 'NITRO+' : 'RADEON',
      l * 0.62,
      6,
      70,
      90,
      28,
      '#222',
      'y',
      0,
      true,
    )
    box(card, metal, l / 2, -11, 65, l - 4, 23, 123)
    for (let i = 0; i < l - 14; i += 3) box(card, silver, i + 6, -10, 129, 1, 16, 6)
    box(card, black, l / 2, -28, 67, l, 17, 132, 5)
    let faceColor = gpu.name.includes(' SE ') ? '#235997' : dark
    box(card, faceColor, l * 0.46, -15, 134, l * 0.52, 29, 6, 3)
    box(card, faceColor, l * 0.09, -18, 134, l * 0.17, 27, 5, 2)
    label(
      card,
      gpu.name.split(' ')[0].toUpperCase(),
      l * 0.46,
      -14,
      137.3,
      l * 0.41,
      17,
      '#f5f7ff',
      'z',
      0,
      true,
    )
    label(card, 'RX 580', l * 0.095, -16, 137, 37, 9, '#c8c8cc')
    let num = l >= 295 ? 3 : 2
    for (let i = 0; i < num; i++)
      fan(card, ((i + 0.5) * l) / num, -39, 64, Math.min(53, (l / num) * 0.45), false, 'bottom')
    for (let j = 0; j < (gpu.pins && !gpu.pins.includes('+') ? 1 : 2); j++) {
      box(card, black, l - 21 - j * 20, -1, 127, 18, 14, 18)
      for (let i = 0; i < 4; i++) {
        let x = l - 27 - j * 20 + i * 4
        cords.push(
          path(
            card,
            i === 0 ? '#36373d' : '#15161b',
            [
              [x, 0, 135],
              [x, 1, 151 + j * 4],
              [x + 5, -35, 153],
              [x + 19, -75, 141],
              [x + 42, -93, 83],
              [x + 40, -99, 61],
            ],
            2.1,
          ),
        )
      }
    }
    for (let i = 0; i < 11; i++) {
      let y = 69 + i * 4
      path(
        body,
        i % 4 === 0 ? '#3c3d41' : '#17181b',
        [
          [E + bw + 6, y, -41],
          [E + bw + 29, y, -17],
          [E + bw + 49, y - 8, -21],
          [E + bw + 60, y - 15, -70],
        ],
        2.4,
      )
    }
    for (let [x, y, z, intensity] of [
      [E + 85, 115, 53, 39500],
      [F - 20, 3, 65, 14000],
      [-42, -68, 85, 8100],
    ]) {
      let b = new T.PointLight(0xffffff, intensity, 240, 1.96)
      body.add(b)
      b.position.set(x, y, z)
      bulbs.push(b)
    }
    let centers = [
      [0, 0, 0],
      [bw / 2, -116, 0],
      [0, 0, 0],
      [0, 0, h * 0.5],
      [l / 2, -15, 66],
      [0, 0, 17],
      [0, 0, 0],
      [70, 0, 0],
    ]
    let slots = [
      [-211, 38, -55],
      [150, 144, 0],
      [335, 229, 35],
      [356, 89, 80],
      [166, -134, 107],
      [362, -106, 90],
      [131, -25, 137],
      [-172, -281, 35],
    ]
    layout = groups.map((g, i) => {
      g.userData.center = new T.Vector3(...centers[i])
      let [x, y, z] = slots[i]
      let p = new T.Vector3(
        0.82 * x - 0.15 * y + 0.55 * z,
        0.966 * y + 0.26 * z,
        -0.57 * x - 0.214 * y + 0.79 * z,
      )
      return p.sub(g.userData.center).sub(g.position)
    })
    for (let g of groups) batch(g)
    root.traverse((o) => {
      if (o.isMesh && o.material.isMeshPhongMaterial) {
        o.receiveShadow = true
        o.castShadow = true
      }
    })
    tint(bulbColor)
    draw()
  }
  function batch(g) {
    g.updateWorldMatrix(true, true)
    let inv = g.matrixWorld.clone().invert()
    let sets = new Map()
    g.traverse((a) => {
      if (a.isMesh && !a.material.transparent && (a.geometry === unit || a.geometry === cylinder)) {
        let k = a.geometry.id + '-' + a.material.id
        if (!sets.has(k)) sets.set(k, [])
        sets.get(k).push(a)
      }
    })
    for (let set of sets.values()) {
      if (set.length < 3) continue
      let a = new T.InstancedMesh(set[0].geometry, set[0].material, set.length)
      set.forEach((v, i) => {
        a.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, v.matrixWorld))
        v.removeFromParent()
      })
      g.add(a)
    }
  }
  function tint(c) {
    bulbColor = c
    if (!em) return
    em.color.set(c || '#303036')
    hot.color.set(c || '#363639')
    if (c) hot.color.lerp(new T.Color('#fff5cc'), 0.58)
    for (let l of leds) {
      l.color.set(c || 0)
      l.visible = !!c
    }
    for (let b of bulbs) {
      b.color.set(c || 0)
      b.visible = !!c
    }
    draw()
  }
  function frame() {
    dirty = false
    amount += (mode - amount) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.17)
    if (Math.abs(mode - amount) < 0.004) amount = mode
    else draw()
    cords.forEach((c) => (c.visible = amount < 0.2))
    groups.forEach((g, i) => {
      g.userData.start ??= g.position.clone()
      g.position.copy(g.userData.start).addScaledVector(layout[i], amount)
    })
    glass.visible = amount < 0.05
    shadow.visible = amount < 0.1
    let dist =
      (base *
        Math.max(canvas.clientHeight < 560 ? 1610 : 1510, 1540 / camera.aspect) *
        (1 + 0.61 * amount)) /
      zoom
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    )
    camera.lookAt(0, -16, 0)
    r.render(scene, camera)
  }
  function draw() {
    if (!dirty && root) {
      dirty = true
      requestAnimationFrame(frame)
    }
  }
  function size() {
    let w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    r.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    draw()
  }
  new ResizeObserver(size).observe(canvas)
  size()
  function scale(d) {
    zoom = Math.min(3.1, Math.max(0.54, zoom * d))
    draw()
  }
  function reset() {
    yaw = 0.61
    pitch = 0.264
    zoom = 1
    draw()
  }
  const order = [2, 3, 1, 4, 5, 6, 7, 0]
  let points = new Map(),
    pinch = 0,
    start = null
  canvas.onpointerup = (e) => {
    if (!start || Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 5) return
    let b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
      camera,
    )
    for (let hit of ray.intersectObjects(groups, true)) {
      if (hit.object.material.transparent) continue
      let a = hit.object
      while (a && !groups.includes(a)) a = a.parent
      let k = order.indexOf(groups.indexOf(a))
      if (k >= 0) {
        select(k)
        return
      }
    }
  }
  function thumb(k) {
    let g = groups[order[k]],
      sc = new T.Scene(),
      cam = new T.PerspectiveCamera(26, 1.3, 1, 3000)
    let pos = g.position.clone(),
      q = g.quaternion.clone(),
      parent = g.parent
    sc.add(g)
    g.position.set(0, 0, 0)
    if (k === 4) g.rotation.z = -H
    let center = g.userData.center.clone().applyQuaternion(g.quaternion)
    let angles = [
      [0.15, 0.24, 1],
      [1, 0.44, 0.68],
      [0.14, 0.08, 1],
      [0.42, -0.8, 1],
      [1, 0.5, 0.5],
      [0.17, 0.38, 1],
      [0.48, 0.78, 1],
      [0.67, 0.35, 1],
    ]
    let distances = [132, 420, 605, 618, 250, 156, 460, 1250]
    cam.position.copy(new T.Vector3(...angles[k]).normalize().multiplyScalar(distances[k])).add(center)
    cam.lookAt(center)
    sc.add(new T.HemisphereLight(0xffffff, 0x9398a3, 2.4))
    let lamp = new T.DirectionalLight(0xfffaf4, 3.8)
    lamp.position.set(220, 380, 450)
    sc.add(lamp)
    let c = document.createElement('canvas')
    c.width = 208
    c.height = 160
    try {
      r.setViewport(0, 0, 208 / r.getPixelRatio(), 160 / r.getPixelRatio())
      r.render(sc, cam)
      c.getContext('2d').drawImage(canvas, 0, canvas.height - 160, 208, 160, 0, 0, 208, 160)
    } finally {
      r.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight)
      parent.add(g)
      g.position.copy(pos)
      g.quaternion.copy(q)
      draw()
    }
    return c.toDataURL('image/webp', 0.94)
  }

  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId, e)
    start = points.size === 1 ? e : null
    pinch = 0
  }
  canvas.onlostpointercapture = (e) => points.delete(e.pointerId)
  canvas.onpointermove = (e) => {
    let old = points.get(e.pointerId)
    if (!old) return
    points.set(e.pointerId, e)
    if (points.size === 2) {
      let [a, b] = points.values(),
        d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (pinch) scale(d / pinch)
      pinch = d
    } else {
      yaw -= (e.clientX - old.clientX) * 0.009
      pitch = T.MathUtils.clamp(pitch + (e.clientY - old.clientY) * 0.008, -1.48, 1.48)
      draw()
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    scale(Math.exp(-e.deltaY * 0.001))
  }
  canvas.onkeydown = (e) => {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      yaw += { ArrowLeft: 0.13, ArrowRight: -0.13 }[e.key] || 0
      pitch = T.MathUtils.clamp(pitch + ({ ArrowUp: 0.1, ArrowDown: -0.1 }[e.key] || 0), -1.48, 1.48)
      draw()
    }
  }
  return {
    thumb,
    build,
    tint,
    reset,
    scale,
    explode(v) {
      mode = +v
      reset()
    },
  }
}
