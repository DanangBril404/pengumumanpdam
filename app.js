const form = document.querySelector('#editor')
/* Awalan alamat backend. Kosong bila satu domain; bisa dipaksa lewat ?api=https://...
   Wajib dideklarasikan di paling atas: muatDaftarBacksound() dipanggil saat init,
   dan bila studioApi belum terinisialisasi, fetch audio gagal diam-diam (TDZ). */
const studioApi = new URLSearchParams(location.search).get('api') || ''

/* ---------- Akordion "Detail pengumuman": hanya satu bagian terbuka ---------- */
const daftarAkordion = [...document.querySelectorAll('details.acc')]
function tutupAkordionLain(kecuali) {
  for (const lain of daftarAkordion) if (lain !== kecuali && lain.open) lain.open = false
}
for (const item of daftarAkordion) {
  item.addEventListener('toggle', () => { if (item.open) tutupAkordionLain(item) })
  const judul = item.querySelector('summary')
  judul?.addEventListener('click', () => {
    /* Tunggu browser membuka/menutup, lalu tutup bagian lain (akordion klasik). */
    setTimeout(() => { if (item.open) tutupAkordionLain(item) }, 0)
  })
}
/* ---------- Detail pengumuman: POPUP mengambang di kanan, bisa digeser ---------- */
const gridUtama = document.querySelector('.grid')
const panelDetailEl = document.querySelector('#panel-detail')
const tabDetail = document.querySelector('#detail-tabs')
const tombolDetail = document.querySelector('#toggle-detail')

/* Aset mana menampilkan bagian mana. */
const bagianAset = {
  logo: 'template', title: 'jenis', extra: 'jenis', banner: 'jenis', agency: 'jenis',
  cause: 'penyebab', areas: 'penyebab', schedule: 'mulai', advice: 'imbauan',
  socials: 'sosial', photos: 'media', photos2: 'media'
}

/* Hanya satu bagian yang tampil; chips di kepala popup untuk berpindah bagian. */
function bukaBagian(kunci) {
  const aktif = daftarAkordion.find(item => item.dataset.acc === kunci) || daftarAkordion[0]
  if (!aktif) return
  for (const item of daftarAkordion) {
    const ini = item === aktif
    item.hidden = !ini
    item.open = ini
  }
  if (tabDetail) {
    for (const chip of tabDetail.children) chip.setAttribute('aria-pressed', String(chip.dataset.acc === aktif.dataset.acc))
  }
  const isi = panelDetailEl && panelDetailEl.querySelector('form')
  if (isi) isi.scrollTop = 0
}

function bangunTabDetail() {
  if (!tabDetail) return
  tabDetail.replaceChildren()
  for (const item of daftarAkordion) {
    const judul = item.querySelector('summary span')
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.className = 'chip'
    chip.dataset.acc = item.dataset.acc
    chip.textContent = (judul ? judul.textContent : item.dataset.acc).replace(/^\s*\d+\.\s*/, '')
    chip.addEventListener('click', () => bukaBagian(item.dataset.acc))
    tabDetail.append(chip)
  }
}

function bukaAkordionElemen(elemen) {
  const bagian = elemen && elemen.closest ? elemen.closest('details.acc') : null
  if (bagian) bukaBagian(bagian.dataset.acc)
}

function aturPanelDetail(buka) {
  const state = !!buka
  gridUtama.classList.toggle('detail-terbuka', state)
  tombolDetail?.setAttribute('aria-expanded', String(state))
  if (tombolDetail) tombolDetail.textContent = state ? '☰ Sembunyikan' : '☰ Detail'
  if (state && tabDetail && !tabDetail.children.length) bangunTabDetail()
  requestAnimationFrame(() => render())
  setTimeout(() => render(), 90)
}
tombolDetail?.addEventListener('click', () => aturPanelDetail(!gridUtama.classList.contains('detail-terbuka')))
document.querySelector('#tutup-detail')?.addEventListener('click', () => aturPanelDetail(false))

/* Geser popup lewat kepala panelnya (bisa dipindah agar tidak menutupi aset). */
;(function pasangGeserDetail() {
  const kepala = panelDetailEl && panelDetailEl.querySelector('.head')
  if (!kepala) return
  let geser = null
  kepala.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (event.target.closest && event.target.closest('button'))) return
    const kotak = panelDetailEl.getBoundingClientRect()
    panelDetailEl.style.left = kotak.left + 'px'
    panelDetailEl.style.top = kotak.top + 'px'
    panelDetailEl.style.right = 'auto'
    geser = { id: event.pointerId, dx: event.clientX - kotak.left, dy: event.clientY - kotak.top }
    document.body.classList.add('tarik-detail')
    try { kepala.setPointerCapture(event.pointerId) } catch {}
  })
  kepala.addEventListener('pointermove', event => {
    if (!geser || event.pointerId !== geser.id) return
    const lebar = panelDetailEl.offsetWidth
    const tinggi = panelDetailEl.offsetHeight
    panelDetailEl.style.left = Math.max(4, Math.min(window.innerWidth - lebar - 4, event.clientX - geser.dx)) + 'px'
    panelDetailEl.style.top = Math.max(4, Math.min(window.innerHeight - tinggi - 4, event.clientY - geser.dy)) + 'px'
  })
  const lepas = () => { geser = null; document.body.classList.remove('tarik-detail') }
  kepala.addEventListener('pointerup', lepas)
  kepala.addEventListener('pointercancel', lepas)
  kepala.addEventListener('lostpointercapture', lepas)
})()
/* id unik: crypto.randomUUID() hanya tersedia di secure context (HTTPS/localhost).
   Di akses HTTP biasa (mis. http://192.168.0.20:3003) API itu tidak ada, sehingga
   "Simpan tata letak" gagal tanpa pesan. Fallback di bawah menjaga fitur tetap jalan. */
const uuidAsli = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
  ? crypto.randomUUID.bind(crypto) : null
const buatId = () => (uuidAsli ? uuidAsli()
  : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10))

/* Pilihan font formal untuk setiap blok teks poster. Semua font sistem/web-safe
   agar hasil PNG konsisten tanpa menunggu unduhan font tambahan. */
const formalFonts = {
  dm: { name: 'DM Sans', stack: '"DM Sans", system-ui, sans-serif', group: 'Tanpa kait' },
  manrope: { name: 'Manrope', stack: 'Manrope, system-ui, sans-serif', group: 'Tanpa kait' },
  arial: { name: 'Arial', stack: 'Arial, Helvetica, sans-serif', group: 'Tanpa kait' },
  helvetica: { name: 'Helvetica', stack: 'Helvetica, Arial, sans-serif', group: 'Tanpa kait' },
  tahoma: { name: 'Tahoma', stack: 'Tahoma, Verdana, sans-serif', group: 'Tanpa kait' },
  verdana: { name: 'Verdana', stack: 'Verdana, Geneva, sans-serif', group: 'Tanpa kait' },
  trebuchet: { name: 'Trebuchet MS', stack: '"Trebuchet MS", Tahoma, sans-serif', group: 'Tanpa kait' },
  segoe: { name: 'Segoe UI', stack: '"Segoe UI", Tahoma, sans-serif', group: 'Tanpa kait' },
  georgia: { name: 'Georgia', stack: 'Georgia, "Times New Roman", serif', group: 'Berkait (serif)' },
  times: { name: 'Times New Roman', stack: '"Times New Roman", Times, serif', group: 'Berkait (serif)' },
  cambria: { name: 'Cambria', stack: 'Cambria, Georgia, serif', group: 'Berkait (serif)' },
  garamond: { name: 'Garamond', stack: 'Garamond, "Palatino Linotype", serif', group: 'Berkait (serif)' },
  palatino: { name: 'Palatino', stack: '"Palatino Linotype", "Book Antiqua", Palatino, serif', group: 'Berkait (serif)' },
  bookman: { name: 'Bookman', stack: '"Bookman Old Style", Georgia, serif', group: 'Berkait (serif)' },
  baloo: { name: 'Baloo 2', stack: '"Baloo 2", "Fredoka", system-ui, sans-serif', group: 'Bubble / bulat' },
  fredoka: { name: 'Fredoka', stack: 'Fredoka, "Baloo 2", system-ui, sans-serif', group: 'Bubble / bulat' },
  nunito: { name: 'Nunito', stack: 'Nunito, "DM Sans", system-ui, sans-serif', group: 'Bulat halus' }
}
const fontLabels = {
  title: 'Judul', extra: 'Teks tambahan', note: 'Rincian penyebab',
  area: 'Wilayah terdampak', advice: 'Imbauan pelanggan', adviceTitle: 'Judul imbauan',
  caption1: 'Keterangan media 1', caption2: 'Keterangan media 2'
}
const canvas = document.querySelector('#poster')
const ctx = canvas.getContext('2d')
const status = document.querySelector('#status')

/* Font bubble (Baloo 2/Fredoka/Nunito) diunduh dari server sendiri. Kanvas
   menggambar dengan font yang belum siap akan jatuh ke font cadangan, jadi
   tunggu selesai lalu gambar ulang. */
const fontSiap = (() => {
  if (!document.fonts || !document.fonts.load) return Promise.resolve(false)
  const daftar = ['800 64px "Baloo 2"', '700 64px "Baloo 2"', '600 64px Fredoka',
    '700 64px Fredoka', '700 64px Nunito', '800 64px Nunito']
  return Promise.all(daftar.map(teks => document.fonts.load(teks).catch(() => null)))
    .then(() => true)
    .catch(() => false)
})()
fontSiap.then(ok => { if (ok) { try { render(); showSavedLayouts(tatananAktifId || '') } catch {} } })
let agency = 'Perumda Air Minum Kota Magelang'
/* Identitas dari back office (menu “Identitas & Video”): logo & backsound video. */
let logoKustom = ''
let backsoundUrl = ''
let backsoundNama = ''
/* Gaya huruf per aset/tabel: ukuran (%), warna, dan outline. Disimpan di localStorage. */
let gayaAset = readStorage('kabar-air-gaya-aset', {}) || {}
let gayaAktif = null
const WARNA_OUTLINE_BAWAAN = '#0b2943'
const gayaBawaan = { size: 100, color: '', bg: '', outline: false, outlineColor: WARNA_OUTLINE_BAWAAN, outlineWidth: 2, bubble: false }

function gayaUntuk(id) {
  const simpan = (id && gayaAset[id]) || {}
  return Object.assign({}, gayaBawaan, simpan)
}

function simpanGayaAset() {
  storeLocal('kabar-air-gaya-aset', gayaAset)
}

/* Warna kotak/tabel per aset (kosong = warna bawaan desain). */
function warnaKotak(bawaan) {
  const bg = gayaAktif ? gayaUntuk(gayaAktif).bg : ''
  return /^#[0-9a-f]{6}$/i.test(bg || '') ? bg : bawaan
}

/* Versi yang tidak bergantung konteks gambar (untuk blok di luar renderBlock). */
function warnaKotakAset(id, bawaan) {
  const bg = (gayaAset[id] && gayaAset[id].bg) || ''
  return /^#[0-9a-f]{6}$/i.test(bg) ? bg : bawaan
}

/* Pilih tinta gelap/terang otomatis agar teks tetap terbaca di atas warna kotak. */
function kontrasDi(warna, tinta) {
  const hex = String(warna || '').replace('#', '')
  if (hex.length !== 6) return tinta
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const terang = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return terang < 0.55 ? '#ffffff' : tinta
}

/* Sekali jalan: buang outline bawaan lama pada Wilayah Terdampak. */
if (readStorage('kabar-air-gaya-versi', '') !== '2') {
  if (gayaAset.areas) delete gayaAset.areas.outline
  storeLocal('kabar-air-gaya-versi', '2')
  simpanGayaAset()
}

function skalaHuruf(id) {
  const nilai = Number(gayaUntuk(id).size)
  return Math.max(0.5, Math.min(2, (Number.isFinite(nilai) ? nilai : 100) / 100))
}

/* Huruf gaya "bubble": isi bergradasi, dinding 3D, outline tebal membulat,
   kilau atas, dan bayangan — meniru judul poster balon tanpa aset gambar. */
function gambarBubble(teks, x, y, ukuran, gaya, warna) {
  const isi = /^#[0-9a-f]{6}$/i.test(gaya.color || '') ? gaya.color : warna
  const gelap = gaya.outlineColor || WARNA_OUTLINE_BAWAAN
  const tebal = Math.min(26, Math.max(3, (Number(gaya.outlineWidth) || 3) * ukuran / 12))
  const dinding = Math.max(3, ukuran * 0.12)
  const grad = ctx.createLinearGradient(0, y - ukuran * 0.88, 0, y + ukuran * 0.18)
  grad.addColorStop(0, gaya.grad1 || '#fffdf0')
  grad.addColorStop(0.42, isi)
  grad.addColorStop(1, gaya.grad2 || '#f2994a')
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  /* 1. dinding 3D + bayangan lembut */
  ctx.shadowColor = 'rgba(5, 22, 38, .5)'
  ctx.shadowBlur = Math.max(2, ukuran * 0.1)
  ctx.shadowOffsetY = Math.max(2, ukuran * 0.09)
  ctx.fillStyle = gelap
  for (let i = Math.round(dinding); i >= 1; i--) ctx.fillText(teks, x, y + i)
  ctx.strokeStyle = gelap
  ctx.lineWidth = Math.max(2, tebal * 0.55)
  ctx.strokeText(teks, x, y + dinding)
  /* 2. outline tajam di sekeliling huruf */
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.lineWidth = tebal
  ctx.strokeText(teks, x, y)
  /* 2b. rim terang tipis di dalam outline supaya huruf terpisah tegas */
  ctx.strokeStyle = 'rgba(255, 249, 219, .92)'
  ctx.lineWidth = Math.max(1.5, tebal * 0.32)
  ctx.strokeText(teks, x, y)
  /* 3. isi bergradasi */
  ctx.fillStyle = grad
  ctx.fillText(teks, x, y)
  /* 4. kilau atas ala balon */
  const kilau = ctx.createLinearGradient(0, y - ukuran * 0.74, 0, y - ukuran * 0.06)
  kilau.addColorStop(0, 'rgba(255,255,255,.5)')
  kilau.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = kilau
  ctx.fillText(teks, x, y)
  ctx.restore()
}

function outlineTeks(teks, x, y, gaya) {
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.lineWidth = Math.max(1, Number(gaya.outlineWidth) || 2) * 2
  ctx.strokeStyle = gaya.outlineColor || WARNA_OUTLINE_BAWAAN
  ctx.strokeText(teks, x, y)
}
/* Sosial media: akun, urutan, dan tampil/sembunyi — bisa diedit lewat popup "Sosial media". */
const SOSIAL_BAWAAN = [
  { id: 'instagram', nama: 'Instagram', handle: '@perumdamkotamagelang.official', ikon: 0, warna: '#a92578', tampil: true },
  { id: 'facebook', nama: 'Facebook', handle: 'pdamkotamagelang.official', ikon: 1, warna: '#155ac9', tampil: true },
  { id: 'x', nama: 'X', handle: 'Perumda Air Minum Kota Magelang', ikon: 2, warna: '#131620', tampil: true },
  { id: 'whatsapp', nama: 'WhatsApp', handle: '0857-0047-4001', ikon: 3, warna: '#11854b', tampil: true }
]
const socialKey = 'kabar-air-socials'
function normalSosial(data) {
  if (!Array.isArray(data) || !data.length) return structuredClone(SOSIAL_BAWAAN)
  const peta = new Map(SOSIAL_BAWAAN.map(item => [item.id, item]))
  const hasil = []
  for (const item of data) {
    const dasar = peta.get(item && item.id)
    if (!dasar || hasil.some(entry => entry.id === dasar.id)) continue
    hasil.push({
      ...dasar,
      handle: typeof item.handle === 'string' ? item.handle : dasar.handle,
      tampil: item.tampil !== false
    })
  }
  for (const item of SOSIAL_BAWAAN) if (!hasil.some(entry => entry.id === item.id)) hasil.push({ ...item })
  return hasil
}
let socialAkun = normalSosial(readStorage(socialKey, null))
function simpanSosial() { storeLocal(socialKey, socialAkun) }
function socialTampil() { return socialAkun.filter(item => item.tampil && String(item.handle).trim()) }
const sampleAreas = [
  'Kelurahan Tidar Utara', 'Kelurahan Tidar Selatan', 'Kelurahan Magersari',
  'Kelurahan Jurangombo Utara', 'Kelurahan Jurangombo Selatan', 'Kelurahan Cacaban',
  'Kelurahan Rejowinangun Utara', 'Kelurahan Rejowinangun Selatan', 'Kelurahan Kemirirejo',
  'Melati Purna dan sekitarnya', 'Perum Lembah Hijau', 'RSUD Kota Magelang'
]
const previousCauses = {
  pln: {
    title: 'Gangguan Listrik PLN',
    note: 'Pemeliharaan jaringan listrik oleh ULTG di Gardu Induk Sanggrahan, Kota Magelang, menyebabkan aliran air dari Mata Air Tuk Pecah terganggu sementara.'
  },
  leak: {
    title: 'Kebocoran Pipa',
    note: 'Perbaikan kebocoran pipa distribusi sedang dilakukan. Aliran air di wilayah terdampak dapat berkurang atau terhenti sementara.'
  },
  electrical: {
    title: 'Perbaikan Panel Listrik',
    note: 'Perbaikan panel listrik pada fasilitas distribusi air sedang dilakukan. Aliran air di wilayah terdampak dapat berkurang atau terhenti sementara.'
  },
  other: { title: 'Penyebab Lainnya', note: '' }
}
const example = {
  type: 'Gangguan Aliran Air',
  customTitle: '',
  titleScale: '100',
  causeTitle: '',
  cause: '',
  area: sampleAreas.join('\n'),
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  finishMode: 'scheduled',
  note: '',
  advice: 'Pelanggan di wilayah terdampak diimbau menampung air secukupnya untuk kebutuhan rumah tangga.',
  adviceTitle: 'IMBAUAN PELANGGAN',
  adviceScale: '100',
  docX: '',
  docY: '',
  docX2: '',
  docY2: '',
  photoLayout: '0',
  caption1: '',
  caption2: ''
}
const storageKey = 'kabar-air-studio-draft'
let template = defaultTemplate
let fonts = {}
let baseColor = ''
let activeFont = formalFonts.dm.stack
let customBackground = null
let manualImage = null
let posterScale = 1
let previewZoom = 100
/* Saat bulatan ukuran ditarik: skala/tinggi kanvas dibekukan agar pratinjau tidak melompat. */
let skalaBeku = null
let jadwalRender = 0
/* Ukuran poster: preset + ukuran bebas (lebar & tinggi bisa diatur sendiri). */
const sizePresets = {
  /* Ukuran tetap: isi poster yang menyesuaikan, bukan ukurannya. */
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  custom: { width: 1080 }
}
const WIDTH_MIN = 320, WIDTH_MAX = 2400
const HEIGHT_MIN = 480, HEIGHT_MAX = 4000
/* Toleransi bentuk poster Bebas: tinggi dibatasi 0.8x .. 2.3x lebar supaya banner,
   judul, kotak, dan footer tetap rapi (tidak hancur) saat ukuran diubah. */
const RASIO_TINGGI_MIN = 0.8
const RASIO_TINGGI_MAX = 2.3
function batasTinggi(lebar) {
  const lebarAman = Math.max(WIDTH_MIN, Math.min(WIDTH_MAX, Math.round(Number(lebar) || 1080)))
  return [
    Math.max(HEIGHT_MIN, Math.round(lebarAman * RASIO_TINGGI_MIN)),
    Math.min(HEIGHT_MAX, Math.round(lebarAman * RASIO_TINGGI_MAX))
  ]
}
function tinggiDalamBatas(nilai, lebar) {
  const [bawah, atas] = batasTinggi(lebar)
  const angka = Math.round(Number(nilai))
  if (!Number.isFinite(angka)) return bawah
  return Math.max(bawah, Math.min(atas, angka))
}
let posterSize = 'portrait'
let posterWidth = 1080
let posterHeight = 1350
let posterHeightAuto = false
let docBounds = null
let docBoundsList = []
const photoDrag = document.querySelector('#photo-drag')
const photoDrag2 = document.querySelector('#photo-drag-2')
const documentationWidth = 840
const photos = [null, null]
/* Slot foto yang sedang memutar video (dipakai saat merekam video). */
const videoSlots = []
/* Alamat MP3 terpilih untuk backsound video (kosong = tanpa backsound). */
let backsoundDipilih = ''
let backsoundDipilihNama = ''
let daftarBacksound = []
const posterWrap = document.querySelector('#poster-wrap')
const iconPaths = socialIcons.map(icon => new Path2D(icon.data))
let draft = null
try { draft = JSON.parse(localStorage.getItem(storageKey)) } catch {}
if (typeof draft?.backsound === 'string') backsoundDipilih = draft.backsound
if (typeof draft?.backsoundDipilihNama === 'string') backsoundDipilihNama = draft.backsoundDipilihNama
fonts = draft?.fonts && typeof draft.fonts === 'object' ? { ...draft.fonts } : {}
baseColor = typeof draft?.baseColor === 'string' ? draft.baseColor : ''
/* Warna banner: 'asli' (bawaan template), 'latar' (ikut warna latar + memudar), 'custom' (pilih sendiri). */
let warnaBanner = typeof draft?.warnaBanner === 'string' ? draft.warnaBanner : ''
let bannerMode = ['asli', 'latar', 'custom'].includes(draft?.bannerMode)
  ? draft.bannerMode
  : (warnaBanner ? 'custom' : 'asli')
/* Gradasi banner: 'menyatu' (dari warna latar), 'auto' (warna backend), 'manual'. */
let gradasiMode = ['menyatu', 'auto', 'manual'].includes(draft?.gradasiMode) ? draft.gradasiMode : 'menyatu'
let gradasiAtas = typeof draft?.gradasiAtas === 'string' ? draft.gradasiAtas : ''
let gradasiBawah = typeof draft?.gradasiBawah === 'string' ? draft.gradasiBawah : ''
/* Opsi warna untuk paintBackdrop: tanpa warna latar selalu ikut warna backend. */
function opsiGradasi(backdrop) {
  const mode = baseColor ? gradasiMode : 'auto'
  return {
    mode,
    atas: gradasiAtas || (backdrop?.colors?.[0] || ''),
    bawah: gradasiBawah || (backdrop?.colors?.[1] || '')
  }
}
let blockPositions = draft?.blockPositions || {}
/* Posisi awal tiap preset. `square` = susunan tetap Master (dua kolom: rincian/jadwal/imbauan
   di kiri, wilayah terdampak di kanan). Nilai x dalam ruang 1080, y dalam satuan logika render. */
const presetPositions = {
  square: {
    cause: { x: 57, y: 590 },
    schedule: { x: 57, y: 807 },
    areas: { x: 571, y: 635 },
    advice: { x: 56, y: 1048 }
  }
}
let blockPositionsByPreset = draft?.blockPositionsByPreset && typeof draft.blockPositionsByPreset === 'object'
  ? draft.blockPositionsByPreset : {}
function applyPresetPositions(size) {
  const saved = blockPositionsByPreset[size] ?? presetPositions[size] ?? {}
  blockPositions = structuredClone(saved)
}
/* Atur ulang: buang geseran pengguna, kembali ke posisi awal bawaan preset. */
function resetPresetPositions(size) {
  delete blockPositionsByPreset[size]
  blockPositions = structuredClone(presetPositions[size] || {})
}
const hiddenLayers = new Set(draft?.hiddenLayers || [])
const decorationNames = {
  waves: 'Kran Krom & Arus Air', ripples: 'Menara Air & Katup', drops: 'Percikan Air Jernih',
  river: 'Kran Kuningan', pipes: 'Jaringan Pipa PDAM'
}
const legacyDecoration = draft?.values?.waterSilhouette || 'waves'
let decorationLayers = draft?.decorationLayers ?? (legacyDecoration === 'none' ? [] : [{
  id: 'silhouette', type: legacyDecoration, width: Number(draft?.values?.decorationWidth) || 100,
  ...(legacyDecoration === 'custom' ? { sourceKey: 'kabar-air-custom-decoration', name: 'Hiasan sendiri' } : {})
}])
let selectedDecorationId = decorationLayers.at(-1)?.id
const ornamentGalleryKey = 'kabar-air-ornament-gallery'
let ornamentTemplates = readStorage(ornamentGalleryKey, [
  ...Object.keys(decorationNames).map(type => ({ id: type, type, name: decorationNames[type] })),
  ...decorationLayers.filter(layer => layer.type === 'custom').map(layer => ({
    id: layer.id, type: layer.type, name: layer.name, sourceKey: layer.sourceKey
  }))
])
const savedLayoutsKey = 'kabar-air-poster-layouts'
let savedLayouts = readStorage(savedLayoutsKey, [])

const magnetButton = document.querySelector('#magnet')
const snapX = document.querySelector('#snap-x')
const snapY = document.querySelector('#snap-y')
let magnetEnabled = draft?.magnetEnabled === true
magnetButton.setAttribute('aria-pressed', String(magnetEnabled))

function clearSnapGuides() {
  snapX.hidden = snapY.hidden = true
}

magnetButton.addEventListener('click', () => {
  magnetEnabled = !magnetEnabled
  magnetButton.setAttribute('aria-pressed', String(magnetEnabled))
  clearSnapGuides()
  save()
})

function snapAxis(position, size, targets, threshold, min, max) {
  let result = position
  let guide = null
  let distance = threshold
  for (const target of targets) {
    for (const anchor of [0, size / 2, size]) {
      const candidate = target - anchor
      const difference = Math.abs(candidate - position)
      if (candidate < min || candidate > max || difference >= distance) continue
      result = candidate
      guide = target
      distance = difference
    }
  }
  return { position: result, guide }
}

function snapPosterPosition(id, x, y, box, limits) {
  if (!magnetEnabled) return { x, y }
  const width = layoutWidth
  const height = canvas.height / posterScale
  const horizontal = [0, 64, width / 2, width - 64, width]
  const vertical = [0, 64, height / 2, height - 64, height]
  const others = [...posterBlocks.entries()].filter(([key, entry]) => key !== id && entry.bounds)
    .map(([, entry]) => entry.bounds)
  if (id !== 'photos') for (const kotak of docBoundsList) others.push(kotak)
  for (const item of others) {
    horizontal.push(item.x, item.x + item.width / 2, item.x + item.width)
    vertical.push(item.y, item.y + item.height / 2, item.y + item.height)
  }
  const threshold = 8 * canvas.width / (canvas.getBoundingClientRect().width * posterScale)
  const sx = snapAxis(x, box.width, horizontal, threshold, limits.minX, limits.maxX)
  const sy = snapAxis(y, box.height, vertical, threshold, limits.minY, limits.maxY)
  snapX.hidden = sx.guide === null
  snapY.hidden = sy.guide === null
  if (!snapX.hidden) snapX.style.left = ((canvas.width - width * posterScale) / 2 + sx.guide * posterScale) / canvas.width * 100 + '%'
  if (!snapY.hidden) snapY.style.top = sy.guide * posterScale / canvas.height * 100 + '%'
  return { x: sx.position, y: sy.position }
}

const posterBlocks = new Map()
const blockSizeKey = 'kabar-air-block-size'
const lockedKey = 'kabar-air-locked-layers'
let blockSizes = readStorage(blockSizeKey, {})
let lockedLayers = new Set(readStorage(lockedKey, []))

/* Lebar/tinggi kotak aset terpilih (persen dari ukuran aslinya). Hanya kotak
   aset yang berubah; ukuran huruf tetap karena tidak ada penskalaan kanvas. */
function ukuranBlok(id) {
  const nilai = blockSizes[id] || {}
  const lebar = Number(nilai.w)
  const tinggi = Number(nilai.h)
  return {
    w: lebar >= 30 && lebar <= 220 ? lebar : 100,
    h: tinggi >= 30 && tinggi <= 220 ? tinggi : 100
  }
}

function aturUkuranBlok(id, sumbu, nilai) {
  const batas = Math.max(30, Math.min(220, Number(nilai) || 100))
  const next = { ...ukuranBlok(id), [sumbu]: batas }
  if (next.w === 100 && next.h === 100) delete blockSizes[id]
  else blockSizes[id] = next
  storeLocal(blockSizeKey, blockSizes)
}

function kotakBlok(id, w, h) {
  const ukuran = ukuranBlok(id)
  return { w: Math.round(w * ukuran.w / 100), h: Math.round(h * ukuran.h / 100) }
}

function simpanKunci() {
  storeLocal(lockedKey, [...lockedLayers])
}

/* Bekukan skala + tinggi kanvas selama tarik supaya pratinjau tidak melompat. */
function mulaiTarikUkuran() {
  skalaBeku = { scale: posterScale, height: canvas.height, width: canvas.width, layoutWidth }
}
function akhiriTarikUkuran() {
  if (jadwalRender) { cancelAnimationFrame(jadwalRender); jadwalRender = 0 }
  skalaBeku = null
  render()
}
function jadwalkanRender() {
  if (jadwalRender) return
  jadwalRender = requestAnimationFrame(() => { jadwalRender = 0; render() })
}
function skalaTarik() {
  const rect = canvas.getBoundingClientRect()
  return rect.width ? canvas.width / (rect.width * posterScale) : 1
}

/* Tarik bulatan ukuran: delta piksel layar diubah jadi persen dari ukuran asli blok. */
function pasangGrip(id, grip) {
  let tarik = null
  function terapkan(dw, dh) {
    if (!tarik) return
    const pctW = Math.round(tarik.awalW * Math.max(8, tarik.w + dw) / tarik.w)
    const pctH = Math.round(tarik.awalH * Math.max(8, tarik.h + dh) / tarik.h)
    if (pctW === tarik.akhirW && pctH === tarik.akhirH) return
    tarik.akhirW = pctW
    tarik.akhirH = pctH
    if (tarik.hiasan) tarik.hiasan.width = Math.max(20, Math.min(130, pctW))
    else aturUkuranBlok(id, 'w', pctW)
    aturUkuranBlok(id, 'h', pctH)
    jadwalkanRender()
  }
  function selesai() {
    if (!tarik) return
    tarik = null
    document.body.classList.remove('tarik-ukuran')
    akhiriTarikUkuran()
    if (typeof syncLayerSize === 'function') syncLayerSize()
    save()
  }
  grip.addEventListener('pointerdown', event => {
    const entry = posterBlocks.get(id)
    const bounds = entry && entry.bounds
    if (!bounds || event.button !== 0 || lockedLayers.has(id) || !bisaAturUkuran(id)) return
    event.preventDefault()
    event.stopPropagation()
    const hiasan = decorationLayers.find(layer => layer.id === id)
    const ukuran = ukuranBlok(id)
    mulaiTarikUkuran()
    tarik = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      w: Math.max(24, bounds.width), h: Math.max(12, bounds.height),
      awalW: hiasan ? Number(hiasan.width) || 100 : ukuran.w,
      awalH: ukuran.h, hiasan,
      skala: skalaTarik(), akhirW: -1, akhirH: -1
    }
    document.body.classList.add('tarik-ukuran')
    try { grip.setPointerCapture(event.pointerId) } catch {}
  })
  grip.addEventListener('pointermove', event => {
    if (!tarik || event.pointerId !== tarik.id) return
    terapkan((event.clientX - tarik.x) * tarik.skala, (event.clientY - tarik.y) * tarik.skala)
  })
  grip.addEventListener('pointerup', selesai)
  grip.addEventListener('pointercancel', selesai)
  grip.addEventListener('lostpointercapture', selesai)
  /* Keyboard: panah membesarkan/mengecilkan 5% per tekan (Shift = 15%). */
  grip.tabIndex = 0
  grip.addEventListener('keydown', event => {
    const langkah = event.shiftKey ? 15 : 5
    const arah = { ArrowRight: [langkah, 0], ArrowLeft: [-langkah, 0], ArrowDown: [0, langkah], ArrowUp: [0, -langkah] }[event.key]
    if (!arah || lockedLayers.has(id) || !bisaAturUkuran(id)) return
    event.preventDefault()
    const hiasan = decorationLayers.find(layer => layer.id === id)
    const ukuran = ukuranBlok(id)
    if (hiasan) hiasan.width = Math.max(20, Math.min(130, (Number(hiasan.width) || 100) + arah[0]))
    else aturUkuranBlok(id, 'w', ukuran.w + arah[0])
    aturUkuranBlok(id, 'h', ukuran.h + arah[1])
    render()
    save()
  })
}
const movableLabels = {
  logo: 'Logo Perumda', agency: 'Nama perusahaan',
  banner: 'Label informasi layanan air', title: 'Judul pengumuman',
  extra: 'Teks tambahan judul', cause: 'Penyebab gangguan', schedule: 'Jadwal pekerjaan',
  areas: 'Wilayah terdampak', advice: 'Imbauan pelanggan', socials: 'Media sosial'
}
function registerPosterBlock(id, name, decorative = false) {
  const handle = document.createElement('button')
  handle.type = 'button'
  handle.className = 'poster-handle' + (decorative ? ' decor' : '')
  handle.hidden = true
  handle.setAttribute('aria-label', 'Pindahkan ' + name + ' dengan menarik atau tombol panah')
  posterWrap.append(handle)
  /* Bulatan kecil di sudut kanan-bawah kotak: ditarik untuk membesarkan/mengecilkan aset. */
  const grip = document.createElement('span')
  grip.className = 'poster-resize'
  grip.hidden = true
  grip.setAttribute('role', 'button')
  grip.setAttribute('aria-label', 'Ubah ukuran ' + name)
  posterWrap.append(grip)
  posterBlocks.set(id, { handle, grip, bounds: null })
  pasangGrip(id, grip)
  let drag = null
  let bergerak = false
  function move(x, y) {
    blockPositions[id] = { x: x * 1080 / layoutWidth, y }
    render()
  }
  handle.addEventListener('pointerdown', event => {
    const bounds = posterBlocks.get(id).bounds
    if (!bounds || drag || event.button !== 0) return
    bergerak = false
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds }
    handle.setPointerCapture(event.pointerId)
  })
  handle.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return
    if (Math.abs(event.clientX - drag.x) > 3 || Math.abs(event.clientY - drag.y) > 3) bergerak = true
    const scale = canvas.width / (canvas.getBoundingClientRect().width * posterScale)
    const position = snapPosterPosition(id, drag.bounds.x + (event.clientX - drag.x) * scale,
      drag.bounds.y + (event.clientY - drag.y) * scale, drag.bounds,
      posterBlockLimits(drag.bounds.width, drag.bounds.height))
    move(position.x, position.y)
  })
  /* Klik (tanpa geser) memilih layer aset ini dan menggulir panel kiri ke kolom editnya. */
  handle.addEventListener('click', () => { if (!bergerak) pilihAset(id) })
  handle.addEventListener('lostpointercapture', () => {
    drag = null
    clearSnapGuides()
    save()
  })
  handle.addEventListener('keydown', event => {
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    const bounds = posterBlocks.get(id).bounds
    if (!direction || !bounds) return
    event.preventDefault()
    const step = event.shiftKey ? 32 : 8
    move(bounds.x + direction[0] * step, bounds.y + direction[1] * step)
    save()
  })
}

for (const [id, name] of Object.entries(movableLabels)) registerPosterBlock(id, name)
for (const layer of decorationLayers) registerPosterBlock(layer.id, layer.name || decorationNames[layer.type], true)

/* Blok Media pekerjaan tidak lewat renderBlock, jadi bulatan ukurannya dibuat terpisah.
   Dua media = dua bulatan: masing-masing mengubah ukuran medianya sendiri. */
function buatGripMedia(label) {
  const grip = document.createElement('span')
  grip.className = 'poster-resize'
  grip.hidden = true
  grip.setAttribute('role', 'button')
  grip.setAttribute('aria-label', 'Ubah ukuran ' + label)
  grip.tabIndex = 0
  posterWrap.append(grip)
  return grip
}
const mediaGrip = buatGripMedia('media pekerjaan 1')
const mediaGrip2 = buatGripMedia('media pekerjaan 2')
let mediaGripInfo = [null, null]
function pasangGripMedia(grip, index) {
  const kunci = index === 0 ? 'photos' : 'photos2'
  let tarik = null
  const selesai = () => {
    if (!tarik) return
    tarik = null
    document.body.classList.remove('tarik-ukuran')
    akhiriTarikUkuran()
    if (typeof syncLayerSize === 'function') syncLayerSize()
    save()
  }
  grip.addEventListener('pointerdown', event => {
    const info = mediaGripInfo[index]
    if (!info || event.button !== 0 || lockedLayers.has(kunci)) return
    event.preventDefault()
    event.stopPropagation()
    mulaiTarikUkuran()
    tarik = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      w: info.w, h: info.h, awalW: info.awalW, awalH: info.awalH,
      skala: skalaTarik(), akhirW: -1, akhirH: -1
    }
    document.body.classList.add('tarik-ukuran')
    try { grip.setPointerCapture(event.pointerId) } catch {}
  })
  grip.addEventListener('pointermove', event => {
    if (!tarik || event.pointerId !== tarik.id) return
    const pctW = Math.round(tarik.awalW * Math.max(8, tarik.w + (event.clientX - tarik.x) * tarik.skala) / tarik.w)
    const pctH = Math.round(tarik.awalH * Math.max(8, tarik.h + (event.clientY - tarik.y) * tarik.skala) / tarik.h)
    if (pctW === tarik.akhirW && pctH === tarik.akhirH) return
    tarik.akhirW = pctW
    tarik.akhirH = pctH
    aturUkuranBlok(kunci, 'w', pctW)
    aturUkuranBlok(kunci, 'h', pctH)
    jadwalkanRender()
  })
  grip.addEventListener('pointerup', selesai)
  grip.addEventListener('pointercancel', selesai)
  grip.addEventListener('lostpointercapture', selesai)
  grip.addEventListener('keydown', event => {
    const langkah = event.shiftKey ? 15 : 5
    const arah = { ArrowRight: [langkah, 0], ArrowLeft: [-langkah, 0], ArrowDown: [0, langkah], ArrowUp: [0, -langkah] }[event.key]
    if (!arah || lockedLayers.has(kunci)) return
    event.preventDefault()
    const ukuran = ukuranBlok(kunci)
    aturUkuranBlok(kunci, 'w', ukuran.w + arah[0])
    aturUkuranBlok(kunci, 'h', ukuran.h + arah[1])
    render()
    save()
  })
}
pasangGripMedia(mediaGrip, 0)
pasangGripMedia(mediaGrip2, 1)

function posterBlockLimits(width, height) {
  const extraX = layoutWidth - width
  const extraY = canvas.height / posterScale - height
  return {
    minX: Math.min(0, extraX), maxX: Math.max(0, extraX),
    minY: Math.min(0, extraY), maxY: Math.max(0, extraY)
  }
}

function renderBlock(id, x, y, width, height, draw) {
  if (hiddenLayers.has(id)) return
  const entry = posterBlocks.get(id)
  const transform = ctx.getTransform()
  const baseY = y + transform.f / posterScale
  const saved = blockPositions[id]
  const limits = posterBlockLimits(width, height)
  const savedX = saved ? saved.x * layoutWidth / 1080 : null
  const nextX = saved ? Math.max(limits.minX, Math.min(limits.maxX, savedX)) : x
  const nextY = saved ? Math.max(limits.minY, Math.min(limits.maxY, saved.y)) : baseY
  /* Kotak sentuh mengikuti ukuran blok apa adanya (lebar/tinggi kotak diatur
     lewat panel "Ukuran kotak aset terpilih", bukan penskalaan kanvas). */
  const kotakX = nextX
  const kotakY = nextY
  entry.naturalWidth = width
  entry.naturalHeight = height
  entry.bounds = { x: kotakX, y: kotakY, width, height }
  const style = entry.handle.style
  const left = transform.e + kotakX * posterScale
  const top = kotakY * posterScale
  style.left = Math.max(0, left) / canvas.width * 100 + '%'
  style.top = Math.max(0, top) / canvas.height * 100 + '%'
  style.width = (Math.min(canvas.width, left + width * posterScale) - Math.max(0, left)) / canvas.width * 100 + '%'
  style.height = (Math.min(canvas.height, top + height * posterScale) - Math.max(0, top)) / canvas.height * 100 + '%'
  entry.handle.hidden = lockedLayers.has(id)
  entry.handle.dataset.selected = String(selectedDecorationId === id)
  if (entry.grip) {
    /* Hanya aset yang sedang dipilih yang menampilkan bulatan ukuran. */
    const bisa = bisaAturUkuran(id) && !lockedLayers.has(id) && selectedDecorationId === id
    entry.grip.hidden = !bisa
    if (bisa) {
      const gx = transform.e + (kotakX + width) * posterScale
      const gy = (kotakY + height) * posterScale
      entry.grip.style.left = Math.max(0, Math.min(canvas.width, gx)) / canvas.width * 100 + '%'
      entry.grip.style.top = Math.max(0, Math.min(canvas.height, gy)) / canvas.height * 100 + '%'
    }
  }
  ctx.save()
  ctx.translate(nextX - x, nextY - baseY)
  const gayaSebelumnya = gayaAktif
  gayaAktif = id
  draw()
  gayaAktif = gayaSebelumnya
  ctx.restore()
}

let logo = null

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

function storeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    status.textContent = 'Penyimpanan browser tidak tersedia atau penuh.'
    return false
  }
}

const defaultCauses = Object.entries(previousCauses).map(([id, { title }]) => ({ id, title, text: '' }))
let causes = readStorage('kabar-air-cause-presets', defaultCauses)
function selectedCause(id) {
  return causes.find(cause => cause.id === id)
}

function locations(value) {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

function populate(values) {
  const [startDate, startTime] = (values?.start || '').split('T')
  const [endDate, endTime] = (values?.end || '').split('T')
  const restored = { startDate, startTime, endDate, endTime, ...values }
  for (const [key, value] of Object.entries(example)) {
    form.elements[key].value = typeof restored[key] === 'string' ? restored[key] : value
  }
  populateCauseOptions(form.elements.cause.value)
}

function fields() {
  const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]))
  values.endDate = form.elements.endDate.value
  values.endTime = form.elements.endTime.value
  return values
}

function displayDate(day) {
  if (!day) return ''
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(day + 'T12:00:00Z'))
}

function displayTime(time) {
  return time ? time.replace(':', '.') + ' WIB' : ''
}

function scheduleText(day, time) {
  return [displayDate(day), displayTime(time)].filter(Boolean).join(' • ') || 'Belum diinformasikan'
}

function drawSchedule(day, time, x, y, dark, bright, until = false, maxWidth = 430) {
  const sk = skalaHuruf('schedule')
  if (until) {
    /* Huruf tetap 36; kalau sempit, teks turun ke baris kedua. */
    labelBlok('SAMPAI SELESAI', x, y + Math.round(100 * sk), 36, dark, 800, maxWidth, 2)
    return
  }
  const date = displayDate(day)
  const hour = displayTime(time)
  let barisTanggal = 0
  if (date) barisTanggal = labelBlok(date, x, y + Math.round(79 * sk), 29, dark, 700, maxWidth, 2)
  else if (!hour) barisTanggal = labelBlok('Belum diinformasikan', x, y + Math.round(79 * sk), 29, dark, 700, maxWidth, 2)
  if (hour) {
    const posisi = date
      ? y + Math.round(79 * sk) + barisTanggal * Math.round(29 * sk * 1.14)
      : y + Math.round(100 * sk)
    labelBlok(hour, x, posisi, 41, bright, 800, maxWidth, 2)
  }
}

/* Tinggi kotak jadwal yang dibutuhkan agar huruf tidak perlu dikecilkan. */
function tinggiJadwal(f, w) {
  const half = Math.round(w / 2) - 48
  const sk = skalaHuruf('schedule')
  const jumlahBaris = (teks, ukuran, bobot) => {
    typeface(Math.max(6, Math.round(ukuran * sk)), bobot)
    return potongBaris(teks, half, 2).length
  }
  if (f.finishMode === 'until') {
    return Math.round(100 * sk) + jumlahBaris('SAMPAI SELESAI', 36, 800) * Math.round(36 * sk * 1.14) + 18
  }
  const tanggal = displayDate(f.startDate) || 'Belum diinformasikan'
  const jam = displayTime(f.startTime)
  let perlu = Math.round(79 * sk) + jumlahBaris(tanggal, 29, 700) * Math.round(29 * sk * 1.14)
  if (jam) perlu += jumlahBaris(jam, 41, 800) * Math.round(41 * sk * 1.14)
  return perlu + 18
}

function fontStack(key) {
  return (formalFonts[fonts[key]] || formalFonts.dm).stack
}

function setFont(key) {
  activeFont = key ? fontStack(key) : formalFonts.dm.stack
}

function typeface(size, weight) {
  ctx.font = weight + ' ' + size + 'px ' + activeFont
}

function label(text, x, y, size, color, weight = 700) {
  const gaya = gayaAktif ? gayaUntuk(gayaAktif) : null
  if (gaya) size = Math.max(6, Math.round(size * skalaHuruf(gayaAktif)))
  typeface(size, weight)
  if (gaya && gaya.bubble) { gambarBubble(text, x, y, size, gaya, color); return }
  if (gaya && gaya.outline) outlineTeks(text, x, y, gaya)
  ctx.fillStyle = gaya && gaya.color ? gaya.color : color
  ctx.fillText(text, x, y)
}

/* Tulis satu baris; huruf dikecilkan bertahap agar tidak melewati lebar kotak. */
function labelFit(text, x, y, size, color, weight, maxWidth) {
  const gaya = gayaAktif ? gayaUntuk(gayaAktif) : null
  let ukuran = gaya ? Math.max(6, Math.round(size * skalaHuruf(gayaAktif))) : size
  typeface(ukuran, weight)
  while (ukuran > 15 && ctx.measureText(text).width > maxWidth) {
    ukuran -= 1
    typeface(ukuran, weight)
  }
  if (gaya && gaya.bubble) { gambarBubble(text, x, y, ukuran, gaya, color); return }
  if (gaya && gaya.outline) outlineTeks(text, x, y, gaya)
  ctx.fillStyle = gaya && gaya.color ? gaya.color : color
  ctx.fillText(text, x, y)
}

/* Potong teks jadi beberapa baris tanpa mengubah ukuran huruf. */
function potongBaris(teks, maxWidth, maksBaris = 3) {
  const hasil = []
  for (const paragraf of String(teks || '').split('\n')) {
    let baris = ''
    for (const kata of paragraf.trim().split(/\s+/)) {
      if (!kata) continue
      const coba = baris ? baris + ' ' + kata : kata
      if (!baris || ctx.measureText(coba).width <= maxWidth) baris = coba
      else { hasil.push(baris); baris = kata }
    }
    if (baris) hasil.push(baris)
  }
  return hasil.slice(0, maksBaris)
}

/* Tulis teks ukuran tetap; bila tidak muat, turun ke baris berikutnya (posisi yang berubah). */
function labelBlok(text, x, y, size, color, weight, maxWidth, maksBaris = 3) {
  const gaya = gayaAktif ? gayaUntuk(gayaAktif) : null
  const ukuran = gaya ? Math.max(6, Math.round(size * skalaHuruf(gayaAktif))) : size
  typeface(ukuran, weight)
  const baris = potongBaris(text, maxWidth, maksBaris)
  const langkah = Math.round(ukuran * 1.14)
  baris.forEach((isi, index) => {
    const posisiY = y + index * langkah
    if (gaya && gaya.outline) outlineTeks(isi, x, posisiY, gaya)
    ctx.fillStyle = gaya && gaya.color ? gaya.color : color
    ctx.fillText(isi, x, posisiY)
  })
  return baris.length
}

function rounded(x, y, w, h, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function wrap(text, width) {
  const lines = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word
      if (ctx.measureText(next).width <= width) {
        line = next
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const char of word) {
        if (ctx.measureText(line + char).width > width) {
          lines.push(line)
          line = ''
        }
        line += char
      }
    }
    lines.push(line)
  }
  return lines
}

function block(text, x, y, width, lineLimit, size, color, weight = 600) {
  const gaya = gayaAktif ? gayaUntuk(gayaAktif) : null
  if (gaya) size = Math.max(6, Math.round(size * skalaHuruf(gayaAktif)))
  let lines
  do {
    typeface(size, weight)
    lines = wrap(text, width)
    if (lines.length <= lineLimit) break
    size -= 1
  } while (size > 10)
  const warna = gaya && gaya.color ? gaya.color : color
  ctx.fillStyle = warna
  lines.forEach((line, index) => {
    const barisY = y + index * size * 1.23
    if (gaya && gaya.outline) outlineTeks(line, x, barisY, gaya)
    ctx.fillStyle = warna
    ctx.fillText(line, x, barisY)
  })
}

function drawSocial(item, x, y, width) {
  const icon = socialIcons[item.ikon] || socialIcons[0]
  const uk = skalaHuruf('socials')
  const kotak = Math.max(18, Math.round(32 * uk))
  rounded(x, y - Math.round(23 * uk), kotak, kotak, Math.max(4, Math.round(9 * uk)), item.warna)
  const scale = Math.round(19 * uk) / Math.max(icon.width, icon.height)
  ctx.save()
  ctx.translate(x + (kotak - icon.width * scale) / 2, y - Math.round(7 * uk) - icon.height * scale / 2)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ffffff'
  ctx.fill(iconPaths[item.ikon] || iconPaths[0])
  ctx.restore()
  block(item.handle, x + kotak + 11, y, Math.max(40, width - kotak - 11), 1, 22, '#ffffff', 600)
}

function drawPhoto(image, x, y, width, height, index) {
  const bg = warnaKotakAset('photos', '#e9f4fe')
  rounded(x, y, width, height, 22, bg)
  if (!image) {
    ctx.textAlign = 'center'
    label('Media pekerjaan ' + (index + 1), x + width / 2, y + height / 2 + 9, 28, kontrasDi(bg, '#294b6e'))
    ctx.textAlign = 'start'
    return
  }
  const sumber = image.video || image
  /* Slot video diingat supaya saat merekam tiap frame video digambar ulang. */
  if (image.video) videoSlots.push({ video: image.video, x, y, width, height })
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 22)
  ctx.clip()
  coverImage(ctx, sumber, x, y, width, height)
  ctx.restore()
}

function drawDocHeading(x, y, repair, accent) {
  rounded(x, y, 360, 32, 8, '#082137')
  if (repair) {
    ctx.fillStyle = '#ffd066'
    ctx.fillRect(x + 7, y + 5, 5, 22)
    label('DOKUMENTASI LAPANGAN', x + 18, y + 22, 25, '#ffffff', 800)
  } else {
    label('DOKUMENTASI PEKERJAAN', x + 11, y + 20, 24, accent)
  }
}

/* Satu blok media (foto/video) yang posisinya berdiri sendiri. */
function drawMediaBlock(f, index, x, y, width, height, repair) {
  const top = y + 35
  const caption = f['caption' + (index + 1)]
  const captionHeight = repair || caption ? 62 : 0
  if (captionHeight) rounded(x, top, width, height, 22, '#082137')
  drawPhoto(photos[index], x, top, width, height - captionHeight, index)
  if (captionHeight) {
    if (repair) rounded(x + 19, top + height - 46, 44, 29, 7, '#ffd066')
    if (repair) label(String(index + 1).padStart(2, '0'), x + 29, top + height - 25, 17, '#17283c', 800)
    const inset = repair ? 76 : 24
    setFont('caption' + (index + 1))
    block(caption || 'Media pekerjaan ' + (index + 1), x + inset, top + height - 24,
      width - inset - 22, 1, 23, '#ffffff', 600)
  }
  setFont()
}

function drawAdvice(f, x, y, lines, fontSize, height, dark, width = 840, title = '') {
  const bg = warnaKotak('#fff0bb')
  const tinta = kontrasDi(bg, dark)
  rounded(x, y, width, height, 22, bg)
  rounded(x + 18, y + 17, 53, 53, 13, tinta)
  ctx.save()
  ctx.translate(x + 26, y + 24)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(4, 13)
  ctx.lineTo(17, 13)
  ctx.lineTo(31, 5)
  ctx.lineTo(31, 30)
  ctx.lineTo(17, 23)
  ctx.lineTo(13, 23)
  ctx.lineTo(16, 34)
  ctx.lineTo(10, 34)
  ctx.lineTo(7, 23)
  ctx.lineTo(4, 23)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.rect(x + 8, y + 6, width - 16, height - 12)
  ctx.clip()
  setFont('adviceTitle')
  labelFit(title || 'IMBAUAN PELANGGAN', x + 90, y + 32, 19, tinta, 800, width - 112)
  setFont('advice')
  const langkahImbauan = Math.round((fontSize + 7) * skalaHuruf('advice'))
  lines.forEach((line, index) => label(line, x + 90, y + 67 + index * langkahImbauan, fontSize, tinta, 700))
  ctx.restore()
}

/* Lebar tata letak kolom isi: 1080 = desain asli. Saat poster dilebarkan atau
   dipendekkan, kolom isi melebar dan — pada poster lebar — blok isi disusun dua
   kolom agar isi memenuhi kanvas tanpa pita kosong. */
let layoutWidth = 1080

function measureLayout(f, LW, repair) {
  const PAD = 64
  const IW = LW - PAD * 2
  const wide = LW >= 1400
  const gap = 36
  const colW = Math.round((IW - gap) / 2)
  const textW = wide ? colW : IW
  const cause = selectedCause(f.cause)
  const judulSendiri = f.type === 'Judul Sendiri'
  /* Judul sendiri hanya dipakai saat jenisnya "Judul Sendiri"; pilihan lain kembali ke nama jenis. */
  const title = judulPoster(f)
  const titleSize = Math.round((repair ? 64 : 61) * Number(f.titleScale) / 100)
  const titleWidth = repair ? Math.min(wide ? textW - 20 : 620, IW) : textW - 2
  const heading = repair && !judulSendiri && f.type === example.type && cause
    ? title + '\n' + (f.causeTitle || cause.title) : title
  setFont('title')
  typeface(titleSize, 800)
  const titleLines = wrap(heading, titleWidth)
  const titleStep = Math.round(titleSize * 1.12 * skalaHuruf('title'))
  const titleY = repair ? 311 : 286
  const titleEnd = titleY + (titleLines.length - 1) * titleStep
  const extraSize = repair ? 31 : 28
  const skExtra = skalaHuruf('extra')
  setFont('extra')
  typeface(Math.round(extraSize * skExtra), 700)
  const extraWidth = wide ? textW - 2 : (repair ? Math.min(800, IW) : IW - 2)
  const extraLines = f.titleExtra ? wrap(f.titleExtra, extraWidth) : []
  const extraY = Math.max(repair ? 450 : 316, titleEnd + extraSize + 12)
  const extraEnd = extraLines.length ? extraY + (extraLines.length - 1) * Math.round((extraSize + 8) * skExtra) : titleEnd
  const underline = Math.max(436, extraEnd + 23)
  const shift = repair ? repairHeroOffset + Math.max(0, underline - 500) : Math.max(0, extraEnd - 300)
  const photoCount = hiddenLayers.has('photos') ? 0 : Number(f.photoLayout)
  const photoHeight = repair ? (photoCount === 1 ? 455 : 394) : (photoCount === 1 ? 355 : 320)
  const photoSpace = photoCount ? photoHeight + 64 : 0
  const areas = locations(f.area)
  const skArea = skalaHuruf('areas')
  setFont('area')
  typeface(Math.round(27 * skArea), 600)
  const areaBoxW = wide ? colW : IW
  const columns = areas.length >= 6 && areaBoxW >= 520 ? 2 : 1
  const areaWidth = columns === 2 ? Math.round(areaBoxW / 2 - 37) : areaBoxW - 52
  const areaLines = (areas.length ? areas : ['Belum diinformasikan']).map(area => wrap(area, areaWidth - 32))
  const split = columns === 2 ? Math.ceil(areaLines.length / 2) : areaLines.length
  const left = areaLines.slice(0, split)
  const right = areaLines.slice(split)
  const barisWilayahTinggi = Math.round(34 * skArea)
  const heightOf = group => group.reduce((sum, lines) => sum + lines.length * barisWilayahTinggi + 8, 0)
  const areaHeight = Math.max(heightOf(left), heightOf(right))
  const adviceSize = Math.round(28 * Number(f.adviceScale) / 100)
  const skAdvice = skalaHuruf('advice')
  setFont('advice')
  typeface(Math.round(adviceSize * skAdvice), 700)
  const adviceWrap = wide ? colW - 130 : Math.round(IW * .762)
  const adviceLines = f.advice ? wrap(f.advice, adviceWrap) : []
  const adviceHeight = adviceLines.length
    ? 85 + (adviceLines.length - 1) * Math.round((adviceSize + 7) * skAdvice) : 0
  const adviceSpace = adviceHeight ? adviceHeight + 23 : 0
  /* Tinggi kotak sosial media mengikuti jumlah gelembung yang ditampilkan
     (2 kolom; 4 akun = 2 baris = 100 px seperti desain awal). */
  const barisSosial = Math.max(1, Math.ceil(socialTampil().length / 2))
  const footerHeight = 24 + barisSosial * 38
  /* Tinggi kotak Penyebab & Jadwal ikut membesar bila ukuran hurufnya dinaikkan,
     supaya isi tidak terpotong; blok di bawahnya bergeser sebesar selisihnya. */
  const hCause = Math.round(172 * skalaHuruf('cause'))
  const hSchedule = Math.round(162 * skalaHuruf('schedule'))
  const deltaTabel = (hCause - 172) + (hSchedule - 162)
  let blocks, naturalHeight, bodyBottom
  if (wide) {
    const bodyTop = Math.max(repair ? 545 : 380, extraEnd + 36)
    const rightX = PAD + colW + gap
    const ySchedule = bodyTop + hCause + 18
    const yAdvice = ySchedule + hSchedule + 18
    blocks = {
      cause: { x: PAD, y: bodyTop, w: colW, h: hCause },
      schedule: { x: PAD, y: ySchedule, w: colW, h: hSchedule },
      advice: { x: PAD, y: yAdvice, w: colW, h: adviceHeight },
      areas: { x: rightX, y: bodyTop, w: colW, h: areaHeight + 76 }
    }
    bodyBottom = Math.max(yAdvice + adviceHeight, bodyTop + areaHeight + 76)
    naturalHeight = bodyBottom + photoSpace + footerHeight + 148
  } else {
    const yArea = 650 + deltaTabel
    blocks = {
      cause: { x: PAD, y: 325, w: IW, h: hCause },
      schedule: { x: PAD, y: 325 + hCause + 19, w: IW, h: hSchedule },
      areas: { x: PAD, y: yArea, w: IW, h: areaHeight + 76 },
      advice: { x: PAD + 56, y: 0, w: Math.round(IW * .882), h: adviceHeight }
    }
    bodyBottom = yArea + areaHeight + 76 + shift + adviceSpace
    naturalHeight = yArea + areaHeight + 76 + footerHeight + 148 + photoSpace + shift + adviceSpace
  }
  return { PAD, IW, wide, colW, gap, titleSize, titleWidth, titleLines, titleStep, titleY, titleEnd,
    extraSize, extraLines, extraWidth, extraY, extraEnd, underline, shift, photoCount, photoHeight,
    photoSpace, areas, columns, areaWidth, areaLines, left, right, areaHeight, adviceSize, adviceLines,
    adviceHeight, adviceSpace, footerHeight, blocks, naturalHeight, bodyBottom }
}

/* Bila lebar/tinggi kotak tabel diubah, teks dibungkus ulang mengikuti lebar
   kotak baru — ukuran huruf tetap sama, hanya jumlah baris yang menyesuaikan. */
function barisImbauan(f, lebar, ukuran) {
  if (!f.advice) return []
  setFont('advice')
  typeface(Math.round(ukuran * skalaHuruf('advice')), 700)
  return wrap(f.advice, Math.max(140, lebar - 112))
}

function barisWilayah(geo, lebar) {
  setFont('area')
  typeface(Math.round(27 * skalaHuruf('areas')), 600)
  const kolom = geo.columns === 2 && lebar >= 520 ? 2 : 1
  const lebarIsi = kolom === 2 ? Math.round(lebar / 2 - 37) : lebar - 52
  const daftar = (geo.areas.length ? geo.areas : ['Belum diinformasikan'])
    .map(area => wrap(area, Math.max(90, lebarIsi - 32)))
  const split = kolom === 2 ? Math.ceil(daftar.length / 2) : daftar.length
  return { left: daftar.slice(0, split), right: daftar.slice(split), columns: kolom }
}

function drawCauseBox(cause, note, x, y, w, dark, causeTitle = '', h = 172) {
  const bg = warnaKotak('#fff0bb')
  const tinta = kontrasDi(bg, dark)
  rounded(x, y, w, h, 23, bg)
  setFont('note')
  ctx.save()
  ctx.beginPath()
  ctx.rect(x + 10, y + 8, w - 20, Math.max(10, h - 16))
  ctx.clip()
  block(causeTitle || cause?.title || 'Rincian Pengumuman', x + 30, y + 46, w - 62, 1, 32, tinta, 800)
  block(note.replace(/\s+/g, ' ') || 'Belum diinformasikan', x + 30, y + 85, w - 62, 3, 25, tinta, 600)
  ctx.restore()
}

function drawScheduleBox(f, x, y, w, dark, bright, h = 162) {
  const bg = warnaKotak('#ffffff')
  const tinta = kontrasDi(bg, dark)
  const judul = kontrasDi(bg, bright)
  rounded(x, y, w, h, 23, bg)
  const mid = x + Math.round(w / 2)
  ctx.fillStyle = judul
  ctx.globalAlpha = .25
  ctx.fillRect(mid, y + 23, 2, Math.max(60, h - 47))
  ctx.globalAlpha = 1
  const lebarJudul = Math.max(60, Math.round(w / 2) - 24)
  labelBlok('MULAI PEKERJAAN', x + 30, y + 37, 21, judul, 700, lebarJudul, 2)
  labelBlok('PERKIRAAN SELESAI', mid + 30, y + 37, 21, judul, 700, lebarJudul, 2)
  const half = Math.round(w / 2) - 48
  ctx.save()
  ctx.beginPath()
  ctx.rect(x + 10, y + 8, w - 20, Math.max(10, h - 16))
  ctx.clip()
  drawSchedule(f.startDate, f.startTime, x + 30, y, tinta, judul, false, half)
  drawSchedule(f.endDate, f.endTime, mid + 30, y, tinta, judul, f.finishMode === 'until', half)
  ctx.restore()
}

function drawAreasBox(geo, x, y, w, accent, bright, dark, h = geo.areaHeight + 31, kolom = null) {
  const groups = kolom || { left: geo.left, right: geo.right, columns: geo.columns }
  const bg = warnaKotak('#ffffff')
  const tinta = kontrasDi(bg, dark)
  /* Judul ikut di dalam tabel supaya selalu terbaca, apa pun latar banner-nya. */
  rounded(x, y, w, h, 22, bg)
  ctx.save()
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(x + 24, y + 15, 5, 24, 3)
  ctx.fill()
  ctx.restore()
  label('WILAYAH TERDAMPAK', x + 38, y + 34, 26, tinta, 800)
  ctx.fillStyle = tinta
  ctx.globalAlpha = .16
  ctx.fillRect(x + 24, y + 51, w - 48, 2)
  ctx.globalAlpha = 1
  setFont('area')
  const columnX = groups.columns === 2 ? [x + 29, x + Math.round(w / 2) + 16] : [x + 29]
  ctx.save()
  ctx.beginPath()
  ctx.rect(x + 8, y + 54, w - 16, Math.max(10, h - 62))
  ctx.clip()
  for (const [index, group] of [groups.left, groups.right].entries()) {
    if (!columnX[index]) continue
    const sk = skalaHuruf('areas')
    let rowY = y + 81
    for (const lines of group) {
      label('•', columnX[index], rowY, 27, bright)
      for (const line of lines) {
        label(line, columnX[index] + Math.round(27 * sk), rowY, 27, tinta, 600)
        rowY += Math.round(34 * sk)
      }
      rowY += 8
    }
  }
  ctx.restore()
}

function render() {
  const f = fields()
  videoSlots.length = 0
  for (const entry of posterBlocks.values()) entry.bounds = null
  const backdrop = Object.hasOwn(backdrops, template) ? backdrops[template] : backdrops[defaultTemplate]
  const [dark, bright, accent] = backdrop.colors
  const repair = Object.hasOwn(backdrops, template)
  const showArtwork = !hiddenLayers.has('artwork')
  const cause = selectedCause(f.cause)
  const preset = sizePresets[posterSize] || sizePresets.custom
  const width = Math.round(Math.max(WIDTH_MIN, Math.min(WIDTH_MAX, Number(posterWidth) || 1080)))
  let geo = measureLayout(f, 1080, repair)
  let height
  if (posterHeightAuto) {
    height = Math.round((geo.naturalHeight + 48) * width / 1080)
  } else {
    height = tinggiDalamBatas(Math.max(HEIGHT_MIN, Math.min(HEIGHT_MAX, Number(posterHeight) || 1350)), width)
  }
  height = Math.max(320, height)
  /* Selama menarik bulatan ukuran, tinggi kanvas + lebar tata letak + skala dibekukan:
     tanpa ini blok yang membesar mengubah posterScale sehingga tarikan terasa melompat. */
  if (skalaBeku) {
    height = skalaBeku.height
    layoutWidth = skalaBeku.layoutWidth
    geo = measureLayout(f, layoutWidth, repair)
  }
  /* Bila isi desain asli tidak muat, kolom isi dilebarkan (teks melebar, huruf
     menyesuaikan); pada poster lebar blok isi otomatis disusun dua kolom. */
  let LW = skalaBeku ? layoutWidth : 1080
  if (!skalaBeku && geo.naturalHeight * width / 1080 > height + 1) {
    for (const candidate of [1160, 1250, 1350, 1420, 1500, 1580, 1660, 1750, 1850, 1950, 2100, 2250, 2400, 2600]) {
      if (candidate > Math.max(width * 1.8, 1500)) break
      const coba = measureLayout(f, candidate, repair)
      if (coba.naturalHeight * width / candidate <= height) { LW = candidate; geo = coba; break }
    }
  }
  layoutWidth = LW
  const naturalHeight = geo.naturalHeight
  posterScale = skalaBeku ? skalaBeku.scale : Math.max(0.3, Math.min(width / LW, height / naturalHeight))
  /* Isi tidak lagi direnggangkan: sisa ruang pada poster tinggi (Story) dipakai untuk
     memusatkan seluruh isi, dan footer ditempel tepat di bawah isi. */
  const spacing = 0
  const offset = (width - LW * posterScale) / 2
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const zoom = previewZoom / 100
  /* Poster mengisi kotak pratinjau (bukan tebakan dari viewport): lebar tampil dihitung
     dari ruang stage yang tersedia, jadi Potrait/Persegi/Story/Bebas langsung pas. */
  const gayaStage = getComputedStyle(stageEl)
  const padX = parseFloat(gayaStage.paddingLeft) + parseFloat(gayaStage.paddingRight)
  const padY = parseFloat(gayaStage.paddingTop) + parseFloat(gayaStage.paddingBottom)
  const kotakStage = stageEl.getBoundingClientRect()
  /* Cadangan bila tinggi stage belum terhitung (mis. panel baru dibuka). */
  const lebarKotak = kotakStage.width > 200 ? kotakStage.width : Math.max(320, window.innerWidth * .55)
  const tinggiKotak = kotakStage.height > 200 ? kotakStage.height
    : Math.max(240, window.innerHeight - Math.max(0, kotakStage.top) - 90)
  const ruangW = Math.max(120, lebarKotak - padX - 2)
  const ruangH = Math.max(120, tinggiKotak - padY - 2)
  const pas = Math.min(ruangW, ruangH * width / height)
  posterWrap.style.width = Math.max(110, Math.round(pas * zoom)) + 'px'
  document.querySelector('#poster-size').textContent = canvas.width + ' × ' + height + ' px'
  canvas.setAttribute('aria-label', announcement(f))
  paintBackdrop(ctx, height, backdrop, showArtwork ? customBackground : null, baseColor, width, opsiGradasi(backdrop))
  const { PAD, IW, wide, titleSize, titleWidth, titleLines, titleStep, titleY, titleEnd, extraSize,
    extraLines, extraWidth, extraY, shift, photoCount, photoHeight, adviceSize, adviceLines,
    adviceHeight, adviceSpace, footerHeight, blocks, areaHeight } = geo
  const MID = Math.round(LW / 2)
  const docWidth = Math.round(IW * .882)
  /* Poster tinggi (Story/Bebas tinggi): isi diletakkan di tengah secara vertikal. */
  const isiBawah = geo.bodyBottom + geo.photoSpace
  const kanvasLogis = height / posterScale
  /* Hanya poster yang jauh lebih tinggi dari isinya (mis. Story) yang diubah;
     Potrait/Persegi tetap seperti semula. */
  const longgar = kanvasLogis - naturalHeight
  const tinggiLebih = !wide && longgar > 120
  const sisaBawah = Math.max(0, kanvasLogis - (isiBawah + footerHeight + 52))
  const geserAtas = tinggiLebih ? Math.round(Math.min(sisaBawah / 2, kanvasLogis * .16)) : 0
  ctx.save()
  ctx.translate(offset, geserAtas)
  ctx.scale(posterScale, posterScale)
  for (const layer of decorationLayers) {
    const image = layer.type === 'custom' ? decorationArtwork.get(layer.id) : null
    if (layer.type === 'custom' && !image) continue
    const logicalHeight = height / posterScale
    const lebarHiasan = Math.round((LW - 40) * layer.width / 100)
    const x = (LW - lebarHiasan) / 2
    const dasarTinggi = image ? lebarHiasan * image.height / image.width : Math.floor(logicalHeight * .75)
    const artHeight = Math.round(dasarTinggi * ukuranBlok(layer.id).h / 100)
    const y = image ? (logicalHeight - artHeight) / 2 : logicalHeight - artHeight
    renderBlock(layer.id, x, y, lebarHiasan, artHeight, () => {
      if (image) {
        drawFeathered(ctx, image, x, y, lebarHiasan, artHeight,
          { left: lebarHiasan * .07, right: lebarHiasan * .07, top: artHeight * .07, bottom: artHeight * .07 })
      } else {
        ctx.save()
        ctx.translate(x, y)
        paintPosterDecoration(ctx, layer.type, lebarHiasan, artHeight, accent)
        ctx.restore()
      }
    })
  }
  if (repair && showArtwork) {
    ctx.save()
    if (LW > 1080) ctx.translate(LW - 1080, 0)
    paintRepairHero(ctx, backdrop, backdrop.manual ? manualImage : templateArtwork.get(template),
      hiddenLayers.has('logo') ? null : logo, f, LW - 1080, panBannerAktif(),
      warnaBannerEfektif(), bannerMode === 'latar')
    ctx.restore()
  }
  perbaruiDragBanner(backdrop, offset, posterScale, width, height)
  setFont()

  /* Header (banner + logo + judul) selalu menempel di tepi atas kanvas.
     geserAtas hanya berlaku untuk isi di bawahnya, jadi banner tidak pernah mengambang
     di tengah saat ukuran Story dipakai. */
  ctx.save()
  ctx.translate(0, -geserAtas)

  if (logo) renderBlock('logo', 55, 33, 148, 148, () => paintLogo(ctx, logo, 121, 99, 148))
  const agencyX = logo ? 201 : 65
  renderBlock('agency', agencyX, 42, 530, 104, () => {
    ctx.shadowColor = '#061421'
    ctx.shadowBlur = 12
    label('PERUMDA AIR MINUM', agencyX, 90, 45, '#ffffff', 800)
    label('KOTA MAGELANG', agencyX, 132, 33, '#ffffff', 800)
  })

  renderBlock('banner', PAD, 180, 324, 44, () => {
    if (repair) {
      rounded(PAD, 181, 324, 43, 21, '#ffd066')
      label('INFORMASI LAYANAN AIR', PAD + 20, 209, 21, '#0b2943', 800)
    } else {
      label('INFORMASI LAYANAN AIR', PAD + 1, 203, 24, accent)
    }
  })
  renderBlock('title', PAD - 4, titleY - titleSize, titleWidth, titleEnd - titleY + titleSize + 16, () => {
    setFont('title')
    titleLines.forEach((line, index) => label(line, PAD - 4, titleY + index * titleStep, titleSize, '#ffffff', 800))
    if (repair) {
      ctx.fillStyle = '#ffd066'
      ctx.fillRect(PAD + 1, titleEnd + 16, 87, 5)
    }
  })
  if (extraLines.length) {
    renderBlock('extra', PAD + 1, extraY - extraSize, extraWidth, extraEnd - extraY + extraSize + 12, () => {
      setFont('extra')
      extraLines.forEach((line, index) => label(line, PAD + 1,
        extraY + index * Math.round((extraSize + 8) * skalaHuruf('extra')), extraSize, '#ffffff'))
    })
  }
  /* Selesai bagian header yang menempel di atas. */
  ctx.restore()

  if (wide) {
    const c = blocks.cause, s = blocks.schedule, a = blocks.advice, ar = blocks.areas
    const kc = kotakBlok('cause', c.w, c.h), ks = kotakBlok('schedule', s.w, s.h)
    const ka = kotakBlok('advice', a.w, a.h), kr = kotakBlok('areas', ar.w, ar.h)
    const isiImbauan = ka.w === a.w ? adviceLines : barisImbauan(f, ka.w, adviceSize)
    const kolomWilayah = kr.w === ar.w ? null : barisWilayah(geo, kr.w)
    setFont()
    renderBlock('cause', c.x, c.y, kc.w, kc.h,
      () => drawCauseBox(cause, f.note, c.x, c.y, kc.w, dark, f.causeTitle, kc.h))
    const tinggiS = Math.max(ks.h, tinggiJadwal(f, ks.w))
    renderBlock('schedule', s.x, s.y, ks.w, tinggiS,
      () => drawScheduleBox(f, s.x, s.y, ks.w, dark, bright, tinggiS))
    if (adviceSpace) {
      renderBlock('advice', a.x, a.y, ka.w, ka.h,
        () => drawAdvice(f, a.x, a.y, isiImbauan, adviceSize, ka.h, dark, ka.w, f.adviceTitle))
    }
    renderBlock('areas', ar.x, ar.y, kr.w, kr.h,
      () => drawAreasBox(geo, ar.x, ar.y, kr.w, accent, bright, dark, kr.h, kolomWilayah))
  } else {
    const c = blocks.cause, s = blocks.schedule, ar = blocks.areas
    ctx.save()
    ctx.translate(0, shift + spacing)
    const kc = kotakBlok('cause', c.w, c.h)
    renderBlock('cause', c.x, c.y, kc.w, kc.h,
      () => drawCauseBox(cause, f.note, c.x, c.y, kc.w, dark, f.causeTitle, kc.h))
    ctx.translate(0, spacing)
    const ks = kotakBlok('schedule', s.w, s.h)
    const tinggiS = Math.max(ks.h, tinggiJadwal(f, ks.w))
    renderBlock('schedule', s.x, s.y, ks.w, tinggiS,
      () => drawScheduleBox(f, s.x, s.y, ks.w, dark, bright, tinggiS))
    /* Kotak jadwal yang meninggi karena teks turun baris menggeser blok di bawahnya. */
    ctx.translate(0, 52 + spacing + (tinggiS - ks.h))
    const adviceX = PAD + 56
    const ka = kotakBlok('advice', Math.round(IW * .882), adviceHeight)
    const kr = kotakBlok('areas', ar.w, ar.h)
    const isiImbauan = ka.w === Math.round(IW * .882) ? adviceLines : barisImbauan(f, ka.w, adviceSize)
    const kolomWilayah = kr.w === ar.w ? null : barisWilayah(geo, kr.w)
    setFont()
    renderBlock('areas', ar.x, ar.y, kr.w, kr.h,
      () => drawAreasBox(geo, ar.x, ar.y, kr.w, accent, bright, dark, kr.h, kolomWilayah))
    if (adviceSpace) {
      const adviceY = ar.y + 94 + areaHeight + spacing
      renderBlock('advice', adviceX, adviceY, ka.w, ka.h,
        () => drawAdvice(f, adviceX, adviceY, isiImbauan, adviceSize, ka.h, dark, ka.w, f.adviceTitle))
      ctx.translate(0, adviceSpace)
    }
    ctx.restore()
  }

  /* Footer menempel di bawah isi (bukan di dasar kanvas) supaya tidak ada celah menggantung. */
  /* Footer ikut tergeser turun bersama isi, jadi batas bawahnya dikurangi geserAtas. */
  const footerTop = tinggiLebih
    ? Math.min(height / posterScale - geserAtas - footerHeight - 31, isiBawah + 52)
    : height / posterScale - footerHeight - 31
  const fotoTampil = !hiddenLayers.has('photos')
  photoDrag.hidden = !photoCount || !fotoTampil
  photoDrag2.hidden = photoCount < 2 || !fotoTampil
  mediaGrip.hidden = true
  mediaGrip2.hidden = true
  mediaGripInfo = [null, null]
  docBounds = null
  docBoundsList = []
  if (!photoDrag.hidden) {
    /* Dua media = dua blok mandiri: ukuran media 1 ('photos') dan media 2 ('photos2') terpisah. */
    const ukuranFoto = [ukuranBlok('photos'), ukuranBlok('photos2')]
    const dasarLebar = photoCount === 2 ? Math.round((docWidth - 18) / 2) : docWidth
    const defaultY = wide ? geo.bodyBottom + 12
      : blocks.areas.y + 196 + areaHeight + shift + spacing + adviceSpace
    const geser = (nilai, bawaan, batasAwal, batasAkhir) =>
      Math.max(batasAwal, Math.min(batasAkhir, nilai === '' || nilai === undefined ? bawaan : Number(nilai)))
    let kiri = 120
    for (let index = 0; index < photoCount; index++) {
      const lebar = Math.max(60, Math.round(dasarLebar * ukuranFoto[index].w / 100))
      const tinggi = Math.max(50, Math.round(photoHeight * ukuranFoto[index].h / 100))
      const docHeight = tinggi + 35
      const maxX = LW - lebar - 48
      const maxY = footerTop - docHeight - 12
      const kunciX = index === 0 ? f.docX : f.docX2
      const kunciY = index === 0 ? f.docY : f.docY2
      const bawaanX = index === 0 ? 120 : kiri
      const x = geser(kunciX, bawaanX, 48, maxX)
      const y = geser(kunciY, defaultY, 24, maxY)
      docBoundsList.push({ x, y, width: lebar, height: docHeight, maxX, maxY, index, tinggi })
      kiri = x + lebar + 18
    }
    docBounds = docBoundsList[0]
    drawDocHeading(docBounds.x, docBounds.y, repair, accent)
    for (const kotak of docBoundsList) {
      drawMediaBlock(f, kotak.index, kotak.x, kotak.y, kotak.width, kotak.height, repair)
    }
    const tempatkan = (tombol, kotak) => {
      if (!kotak) return
      tombol.style.left = (offset + kotak.x * posterScale) / canvas.width * 100 + '%'
      tombol.style.top = (geserAtas + kotak.y) * posterScale / height * 100 + '%'
      tombol.style.width = kotak.width * posterScale / canvas.width * 100 + '%'
      tombol.style.height = kotak.height * posterScale / height * 100 + '%'
    }
    tempatkan(photoDrag, docBoundsList[0])
    tempatkan(photoDrag2, docBoundsList[1])
    const gripMedia = [mediaGrip, mediaGrip2]
    docBoundsList.forEach((kotak, index) => {
      const grip = gripMedia[index]
      if (!grip) return
      const kunci = index === 0 ? 'photos' : 'photos2'
      const tampil = selectedDecorationId === kunci && !lockedLayers.has(kunci)
      grip.hidden = !tampil
      if (!tampil) return
      grip.style.left = (offset + (kotak.x + kotak.width) * posterScale) / canvas.width * 100 + '%'
      grip.style.top = (geserAtas + kotak.y + kotak.height) * posterScale / height * 100 + '%'
      mediaGripInfo[index] = {
        id: kunci, w: Math.max(24, kotak.width), h: Math.max(12, kotak.tinggi),
        awalW: ukuranFoto[index].w, awalH: ukuranFoto[index].h
      }
    })
  }
  const ukuranSosial = kotakBlok('socials', IW, footerHeight)
  const sosialTayang = socialTampil()
  renderBlock('socials', PAD, footerTop, ukuranSosial.w, ukuranSosial.h, () => {
    setFont()
    rounded(PAD, footerTop, ukuranSosial.w, ukuranSosial.h, 19, warnaKotak(dark))
    const kolom = sosialTayang.length === 1 ? 1 : 2
    sosialTayang.forEach((item, index) => {
      const col = kolom === 1 ? 0 : index % 2
      const row = kolom === 1 ? index : Math.floor(index / 2)
      const x = col === 0 ? PAD + 23 : PAD + Math.round(ukuranSosial.w / 2) + 10
      const y = footerTop + 37 + row * 38
      const lebar = kolom === 1 ? ukuranSosial.w - 46
        : (col === 0 ? Math.round(ukuranSosial.w * .467) : Math.round(ukuranSosial.w * .462))
      drawSocial(item, x, y, lebar)
    })
  })

  ctx.restore()
  for (const entry of posterBlocks.values()) {
    if (!entry.bounds) {
      entry.handle.hidden = true
      if (entry.grip) entry.grip.hidden = true
    }
  }
}

function judulPoster(f) {
  if (f.type === 'Judul Sendiri') return f.customTitle || 'Gangguan Aliran Air'
  return f.type || example.type
}

function announcement(f) {
  const areas = locations(f.area)
  const cause = selectedCause(f.cause)
  return [
    judulPoster(f), agency, '',
    f.titleExtra,
    cause ? 'Penyebab: ' + cause.title : '',
    f.note,
    'Mulai pekerjaan: ' + scheduleText(f.startDate, f.startTime),
    'Perkiraan selesai: ' + (f.finishMode === 'until' ? 'SAMPAI SELESAI' : scheduleText(f.endDate, f.endTime)),
    'Wilayah terdampak:',
    ...(areas.length ? areas.map(area => '• ' + area) : ['Belum diinformasikan']),
    f.advice ? '\n' + f.advice : '',
    '\n' + socialTampil().map(item => item.nama + '  ' + item.handle).join('\n')
  ].filter((line, index) => line || index === 2).join('\n')
}

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ values: fields(), template, editableCauses: true, blockPositions, blockPositionsByPreset: { ...blockPositionsByPreset, [posterSize]: blockPositions }, magnetEnabled, decorationLayers, hiddenLayers: [...hiddenLayers], fonts, baseColor, warnaBanner, bannerMode, gradasiMode, gradasiAtas, gradasiBawah, posterSize, posterWidth, posterHeight, posterHeightAuto, backsound: backsoundDipilih, backsoundDipilihNama })) } catch {}
}

/* Kolom yang hanya muncul sesuai pilihan: judul sendiri, judul & rincian penyebab. */
function syncConditionalFields() {
  const judulSendiri = form.elements.type.value === 'Judul Sendiri'
  const penyebabLain = form.elements.cause.value === 'penyebab-other'
  const barisJudul = document.querySelector('#custom-title-row')
  const barisJudulPenyebab = document.querySelector('#cause-title-row')
  const barisRincian = document.querySelector('#note-row')
  if (barisJudul) barisJudul.hidden = !judulSendiri
  if (barisJudulPenyebab) barisJudulPenyebab.hidden = !penyebabLain
  if (barisRincian) barisRincian.hidden = !penyebabLain
}

function update() {
  const { startDate, startTime, endDate, endTime, finishMode } = fields()
  const until = finishMode === 'until'
  document.querySelector('#end-fields').hidden = until
  form.elements.endDate.disabled = form.elements.endTime.disabled = until
  form.elements.endDate.min = startDate
  const invalidTime = startDate && endDate === startDate && startTime && endTime && endTime < startTime
  form.elements.endTime.setCustomValidity(!until && invalidTime ? 'Jam selesai harus setelah jam mulai.' : '')
  document.querySelector('#advice-size').textContent = form.elements.adviceScale.value + '%'
  document.querySelector('#clear-areas').disabled = !form.elements.area.value
  document.querySelector('#title-size').textContent = form.elements.titleScale.value + '%'
  for (const button of gallery.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.template === template))
  }
  syncConditionalFields()
  const count = Number(form.elements.photoLayout.value)
  /* Panel Layer perlu baris kedua saat media berjumlah dua. */
  if (update.jumlahMedia !== count) {
    update.jumlahMedia = count
    showLayerPanel()
  }
  document.querySelector('#doc-position').hidden = !count
  for (const [index, row] of photoRows.entries()) row.hidden = index >= count
  showPresetLayouts()
  render()
  if (typeof perbaruiKontrolVideo === 'function') perbaruiKontrolVideo()
}

form.addEventListener('submit', event => event.preventDefault())
form.addEventListener('input', event => {
  if (event.target === form.elements.photoLayout) {
    form.elements.docX.value = form.elements.docY.value = ''
    form.elements.docX2.value = form.elements.docY2.value = ''
  }
  if (event.target === form.elements.cause) {
    form.elements.note.value = selectedCause(event.target.value)?.text ?? ''
  }
  update()
  save()
})

function mountPresetEditor({ id, entries, key, placeholder, currentText, changed }) {
  const section = document.querySelector(id)
  const select = section.querySelector('select')
  const editor = section.querySelector('fieldset')
  const title = section.querySelector('[data-field="title"]')
  const text = section.querySelector('[data-field="text"]')
  const message = section.querySelector('[role="status"]')
  const action = name => section.querySelector('[data-action="' + name + '"]')
  let editing = null

  function showMessage(value) {
    message.textContent = value
    message.hidden = !value
  }

  function populateOptions(value = '') {
    select.replaceChildren(new Option(placeholder, ''))
    for (const entry of entries) select.add(new Option(entry.title, entry.id))
    select.value = value
    action('edit').disabled = !select.value
  }

  function open(entry) {
    editing = entry?.id ?? null
    title.value = entry?.title ?? ''
    text.value = entry?.text ?? currentText()
    action('delete').hidden = !editing
    editor.hidden = false
    showMessage('')
    title.focus()
  }

  function persist(next, selected, feedback) {
    if (!storeLocal(key, next)) {
      showMessage('Pilihan belum tersimpan. Periksa penyimpanan browser.')
      return
    }
    entries = next
    populateOptions(selected)
    editor.hidden = true
    showMessage(feedback)
    changed?.(entries, selected)
    select.focus()
  }

  select.addEventListener('change', () => {
    action('edit').disabled = !select.value
    editor.hidden = true
    showMessage('')
  })
  action('new').addEventListener('click', () => open())
  action('edit').addEventListener('click', () => {
    const entry = entries.find(item => item.id === select.value)
    if (entry) open(entry)
  })
  action('cancel').addEventListener('click', () => {
    editor.hidden = true
    select.focus()
  })
  action('save').addEventListener('click', () => {
    const name = title.value.trim()
    const content = text.value.trim()
    if (!name) {
      showMessage('Isi nama penyebab.')
      return
    }
    if (entries.some(entry => entry.id !== editing && entry.title.toLocaleLowerCase('id') === name.toLocaleLowerCase('id'))) {
      showMessage('Nama ini sudah dipakai. Masukkan nama lain.')
      return
    }
    const item = { id: editing ?? buatId(), title: name, text: content }
    const next = editing ? entries.map(entry => entry.id === editing ? item : entry) : [...entries, item]
    persist(next, item.id, 'Pilihan disimpan di browser ini.')
  })
  action('delete').addEventListener('click', () => {
    if (editing) persist(entries.filter(entry => entry.id !== editing), '', 'Pilihan dihapus.')
  })
  populateOptions()
  return populateOptions
}

/* Penyebab gangguan & rinciannya diatur dari halaman admin; di sini hanya pilihan. */
const causeSelect = document.querySelector('select[name=cause]')
function populateCauseOptions(selected = causeSelect.value) {
  causeSelect.replaceChildren(new Option('Pilih penyebab', ''))
  for (const entry of causes) causeSelect.add(new Option(entry.title, entry.id))
  const cocok = causes.find(entry => entry.id === selected || entry.alias === selected)
  causeSelect.value = cocok ? cocok.id : ''
}
populateCauseOptions()
/* Pilihan wilayah diatur dari halaman admin; di sini hanya memilih daftar. */
const areaMenu = document.querySelector('#area-menu')
const areaStatus = document.querySelector('#area-master-status')
const areaListsKey = 'kabar-air-area-lists'
let areaLists = readStorage(areaListsKey, [])

function showAreaMasterStatus(message) {
  areaStatus.textContent = message
  areaStatus.hidden = !message
}

function useMasterAreas(text) {
  form.elements.area.value = text
  update()
  save()
}

function populateAreaMenu(selected = '') {
  areaMenu.replaceChildren(new Option('Pilih pilihan wilayah', ''))
  for (const entry of areaLists) areaMenu.add(new Option(entry.title, entry.id))
  areaMenu.value = areaLists.some(entry => entry.id === selected) ? selected : ''
}

populateAreaMenu()
areaMenu.addEventListener('change', () => {
  const entry = areaLists.find(item => item.id === areaMenu.value)
  if (!entry) {
    showAreaMasterStatus('')
    return
  }
  useMasterAreas(entry.text)
  showAreaMasterStatus('Wilayah dari "' + entry.title + '" dipakai di poster.')
})

document.querySelector('#clear-areas').addEventListener('click', () => {
  form.elements.area.value = ''
  areaMenu.value = ''
  showAreaMasterStatus('')
  update()
  save()
})

/* Logo instansi bersifat paten: berkas logo-perumda.png di server, tanpa menu unggah. */
const LOGO_PATH = 'logo-instansi.webp?v=20261124r'

function setLogo(image) {
  logo = image
  render()
}

/* Memuat gambar dari URL/data URL. Tidak memakai image.decode() saja karena di
   sebagian browser promise itu bisa menggantung (tidak resolve/reject), sehingga
   unggah gambar tampak "diam". onload/onerror + batas waktu membuatnya pasti selesai. */
function decodeImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    /* Gambar dari API di origin lain dimuat sebagai CORS supaya kanvas tidak
       “terkontaminasi” (toDataURL/unduh PNG tetap bisa dipakai). */
    try {
      if (/^https?:/i.test(source) && new URL(source, location.href).origin !== location.origin) {
        image.crossOrigin = 'anonymous'
      }
    } catch { /* alamat relatif / data URL: tidak perlu CORS */ }
    let selesai = false
    const beres = () => {
      if (selesai) return
      selesai = true
      clearTimeout(jam)
      if (image.naturalWidth || image.width) resolve(image)
      else reject(new Error('Gambar tidak dapat dibuka.'))
    }
    const gagal = () => {
      if (selesai) return
      selesai = true
      clearTimeout(jam)
      reject(new Error('Gambar tidak dapat dibuka.'))
    }
    const jam = setTimeout(gagal, 15000)
    image.onload = beres
    image.onerror = gagal
    image.src = source
    if (image.complete && image.naturalWidth) beres()
  })
}

/* Ukuran poster: Potrait / Persegi / Story / Bebas */
const sizeButtons = [...document.querySelectorAll('[data-size]')]
const widthInput = document.querySelector('#poster-width')
const heightInput = document.querySelector('#poster-height')
const heightAutoInput = document.querySelector('#poster-height-auto')
const widthNum = document.querySelector('#poster-width-num')
const heightNum = document.querySelector('#poster-height-num')
function syncSizeChips() {
  for (const button of sizeButtons) button.setAttribute('aria-pressed', String(button.dataset.size === posterSize))
}
function syncSizeControls() {
  if (!widthInput) return
  /* Batas tinggi mengikuti lebar: slider & kotak angka tidak bisa melewatinya. */
  const [bawahTinggi, atasTinggi] = batasTinggi(posterWidth)
  if (!posterHeightAuto) posterHeight = tinggiDalamBatas(posterHeight, posterWidth)
  for (const kotak of [heightInput, heightNum]) {
    if (!kotak) continue
    kotak.min = String(bawahTinggi)
    kotak.max = String(atasTinggi)
  }
  if (heightNum) heightNum.title = 'Tinggi ' + bawahTinggi + '–' + atasTinggi + ' px'
  widthInput.value = posterWidth
  heightInput.value = posterHeight
  heightInput.disabled = posterHeightAuto
  heightAutoInput.checked = posterHeightAuto
  /* Kotak angka px: bisa diketik manual, selalu sinkron dengan slider. */
  if (widthNum) widthNum.value = posterWidth
  if (heightNum) {
    heightNum.disabled = posterHeightAuto
    heightNum.value = posterHeightAuto ? '' : posterHeight
  }
  /* Preset Potrait/Persegi/Story ukurannya tetap; slider hanya untuk Bebas. */
  const panel = document.querySelector('.size-custom')
  if (panel) panel.hidden = posterSize !== 'custom'
}
function setPosterSize(size, persist = true) {
  if (!sizePresets[size]) return
  if (size !== 'custom') {
    const preset = sizePresets[size]
    posterWidth = preset.width || 1080
    posterHeightAuto = preset.height === undefined
    if (preset.height !== undefined) posterHeight = preset.height
    else posterHeight = Math.max(HEIGHT_MIN, Math.min(HEIGHT_MAX, Number(posterHeight) || 1350))
  }
  if (posterSize !== size) {
    blockPositionsByPreset[posterSize] = structuredClone(blockPositions)
    applyPresetPositions(size)
  }
  posterSize = size
  syncSizeChips()
  syncSizeControls()
  showPresetLayouts()
  render()
  if (persist) save()
}
for (const button of sizeButtons) button.addEventListener('click', () => setPosterSize(button.dataset.size))
widthInput?.addEventListener('input', () => {
  posterWidth = Number(widthInput.value)
  posterSize = 'custom'
  if (!posterHeightAuto) posterHeight = tinggiDalamBatas(posterHeight, posterWidth)
  syncSizeChips(); syncSizeControls(); showPresetLayouts(); render(); save()
})
heightInput?.addEventListener('input', () => {
  posterHeight = tinggiDalamBatas(Number(heightInput.value), posterWidth)
  posterHeightAuto = false
  posterSize = 'custom'
  syncSizeChips(); syncSizeControls(); showPresetLayouts(); render(); save()
})
heightAutoInput?.addEventListener('change', () => {
  posterHeightAuto = heightAutoInput.checked
  posterSize = 'custom'
  syncSizeChips(); syncSizeControls(); showPresetLayouts(); render(); save()
})
/* Kotak angka px untuk Lebar/Tinggi: ketik langsung, Enter atau keluar kotak
   mengunci nilainya (dibatasi WIDTH_MIN..MAX / HEIGHT_MIN..MAX). */
function pxTerketik(nilai, min, max) {
  if (nilai === null || String(nilai).trim() === '') return null
  const angka = Math.round(Number(nilai))
  if (!Number.isFinite(angka)) return null
  return Math.max(min, Math.min(max, angka))
}
function pxSementara(nilai, min, max) {
  if (nilai === null || String(nilai).trim() === '') return null
  const angka = Number(nilai)
  if (!Number.isFinite(angka) || angka < min || angka > max) return null
  return Math.round(angka)
}
function terapkanLebarKetikan(nilai, final) {
  const px = final ? pxTerketik(nilai, WIDTH_MIN, WIDTH_MAX) : pxSementara(nilai, WIDTH_MIN, WIDTH_MAX)
  if (px === null) { if (final) syncSizeControls(); return }
  posterWidth = px
  posterSize = 'custom'
  /* Tinggi ikut dikunci ke rentang baru supaya bentuk poster tetap masuk akal. */
  if (!posterHeightAuto) posterHeight = tinggiDalamBatas(posterHeight, posterWidth)
  if (final) syncSizeControls()
  syncSizeChips(); showPresetLayouts(); save(); render()
}
function terapkanTinggiKetikan(nilai, final) {
  const [bawah, atas] = batasTinggi(posterWidth)
  const px = final ? pxTerketik(nilai, bawah, atas) : pxSementara(nilai, bawah, atas)
  if (px === null) { if (final) syncSizeControls(); return }
  posterHeight = tinggiDalamBatas(px, posterWidth)
  posterHeightAuto = false
  posterSize = 'custom'
  if (final) syncSizeControls()
  syncSizeChips(); showPresetLayouts(); save(); render()
}
for (const [kotak, terapkan] of [[widthNum, terapkanLebarKetikan], [heightNum, terapkanTinggiKetikan]]) {
  if (!kotak) continue
  kotak.addEventListener('input', () => terapkan(kotak.value, false))
  kotak.addEventListener('change', () => terapkan(kotak.value, true))
  kotak.addEventListener('blur', () => terapkan(kotak.value, true))
  kotak.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    terapkan(kotak.value, true)
  })
}

/* Zoom pratinjau desain (Pantau Desain) */
const zoomIn = document.querySelector('#zoom-in')
const zoomOut = document.querySelector('#zoom-out')
const zoomReset = document.querySelector('#zoom-reset')
const zoomValue = document.querySelector('#zoom-value')
const stageEl = document.querySelector('.stage')
const ZOOM_MIN = 50, ZOOM_MAX = 400, ZOOM_STEP = 25

function setZoom(value) {
  previewZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(value)))
  zoomValue.textContent = previewZoom + '%'
  stageEl.dataset.zoomed = previewZoom > 100 ? '1' : '0'
  render()
}
zoomIn.addEventListener('click', () => setZoom(previewZoom + ZOOM_STEP))
zoomOut.addEventListener('click', () => setZoom(previewZoom - ZOOM_STEP))
zoomReset.addEventListener('click', () => setZoom(100))
stageEl.addEventListener('wheel', event => {
  if (!event.ctrlKey && !event.metaKey) return
  event.preventDefault()
  setZoom(previewZoom + (event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP))
}, { passive: false })

const gallery = document.querySelector('#background-gallery')
const mediaStatus = document.querySelector('#media-status')
const backgroundsKey = 'kabar-air-custom-backgrounds'
let customTemplates = readStorage(backgroundsKey, [])
let backgroundRevision = 0

/* Menu “Latar buatan sendiri” sudah dihapus dari frontend; latar diatur lewat galeri/admin. */
function showCustomTemplates() {}

function selectBuiltin(id) {
  backgroundRevision += 1
  template = id
  customBackground = null
  showCustomTemplates()
  update()
  save()
  loadTemplateArtwork(id)
  /* Warna banner mengikuti template baru selama pengguna belum memilih sendiri. */
  if (typeof perbaruiGradasi === 'function') perbaruiGradasi()
}

async function selectCustom(id) {
  const entry = customTemplates.find(item => item.id === id)
  if (!entry) return
  const revision = ++backgroundRevision
  try {
    const image = await decodeImage(entry.source)
    if (revision !== backgroundRevision) return
    template = id
    customBackground = image
    showCustomTemplates()
    update()
    save()
  } catch {
    if (revision !== backgroundRevision) return
    selectBuiltin(defaultTemplate)
    mediaStatus.textContent = 'Latar tersimpan tidak dapat dibuka.'
  }
}

/* ---------- Galeri “Banner Foto”: foto asli dari admin + unggahan lokal ---------- */
const bannerPhotoKey = 'kabar-air-electrical-templates'
const FOTO_COLORS = ['#0b2c4d', '#125071', '#9eecff']
let bannerPhotos = readStorage(bannerPhotoKey, [])
const photoGallery = document.querySelector('#photo-templates')
const photoStatus = document.querySelector('#banner-photo-status')

function daftarkanBannerFoto() {
  for (const entry of bannerPhotos) {
    if (!entry?.id) continue
    backdrops[entry.id] = {
      name: entry.name || 'Banner foto',
      colors: Array.isArray(entry.colors) && entry.colors.length === 3 ? entry.colors : FOTO_COLORS,
      kind: 'foto',
      custom: true,
      art: readStorage(entry.sourceKey, '') || ''
    }
  }
}

function tampilStatusFoto(pesan) {
  photoStatus.hidden = !pesan
  photoStatus.textContent = pesan
}

function buatTile(id, backdrop) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'tile'
  button.dataset.template = id
  button.setAttribute('aria-pressed', String(id === template))
  const thumbnail = document.createElement('canvas')
  thumbnail.width = 160
  thumbnail.height = 72
  thumbnail.setAttribute('aria-hidden', 'true')
  const thumbnailContext = thumbnail.getContext('2d')
  thumbnailContext.scale(160 / 1080, 72 / 630)
  paintBackdrop(thumbnailContext, 630, backdrop, null, baseColor, 1080, opsiGradasi(backdrop))
  const name = document.createElement('span')
  name.textContent = backdrop.name
  button.append(thumbnail)
  if (backdrop.art) {
    const artwork = document.createElement('img')
    artwork.className = 'tile-art'
    artwork.alt = ''
    artwork.addEventListener('error', () => artwork.remove())
    artwork.src = backdrop.art
    button.append(artwork)
  }
  button.append(name)
  button.addEventListener('click', () => selectBuiltin(id))
  return button
}

function showPhotoGallery() {
  photoGallery.replaceChildren()
  /* Gambar yang sudah dipakai banner animasi tidak diulang di Banner Foto. */
  const dipakaiAnimasi = new Set(Object.values(backdrops)
    .filter(item => item.kind !== 'foto' && item.art).map(item => item.art))
  let jumlah = 0
  for (const [id, backdrop] of Object.entries(backdrops)) {
    if (backdrop.kind !== 'foto') continue
    const entry = bannerPhotos.find(item => item.id === id)
    if (!entry && dipakaiAnimasi.has(backdrop.art)) continue
    jumlah += 1
    if (!entry) {
      photoGallery.append(buatTile(id, backdrop))
      continue
    }
    const bungkus = document.createElement('div')
    bungkus.className = 'photo-tile'
    const hapus = document.createElement('button')
    hapus.type = 'button'
    hapus.className = 'photo-delete'
    hapus.textContent = '×'
    hapus.title = 'Hapus ' + entry.name + ' dari galeri'
    hapus.setAttribute('aria-label', hapus.title)
    hapus.addEventListener('click', event => {
      event.stopPropagation()
      hapusBannerFoto(entry)
    })
    bungkus.append(buatTile(id, backdrop), hapus)
    photoGallery.append(bungkus)
  }
  if (!jumlah) {
    const kosong = document.createElement('p')
    kosong.className = 'hint photo-empty'
    kosong.textContent = 'Belum ada banner foto. Unggah lewat tombol di bawah atau halaman admin.'
    photoGallery.append(kosong)
  }
}

function hapusBannerFoto(entry) {
  const next = bannerPhotos.filter(item => item.id !== entry.id)
  if (!storeLocal(bannerPhotoKey, next)) return
  bannerPhotos = next
  try { localStorage.removeItem(entry.sourceKey) } catch {}
  delete backdrops[entry.id]
  templateArtwork.delete(entry.id)
  if (template === entry.id) selectBuiltin(defaultTemplate)
  showPhotoGallery()
  tampilStatusFoto('Banner foto dihapus dari galeri.')
}

const bannerPhotoUpload = document.querySelector('#upload-banner-photo')
bannerPhotoUpload.addEventListener('change', async () => {
  const files = Array.from(bannerPhotoUpload.files)
  bannerPhotoUpload.value = ''
  let ditambah = 0
  let pesan = ''
  for (const file of files) {
    try {
      const image = await loadImageFile(file)
      const kanvas = document.createElement('canvas')
      const skala = Math.min(1, 1400 / Math.max(image.width, image.height))
      kanvas.width = Math.max(1, Math.round(image.width * skala))
      kanvas.height = Math.max(1, Math.round(image.height * skala))
      kanvas.getContext('2d').drawImage(image, 0, 0, kanvas.width, kanvas.height)
      const id = 'foto-' + buatId()
      const sourceKey = 'kabar-air-foto-' + id
      if (!storeLocal(sourceKey, kanvas.toDataURL('image/webp', .9))) {
        pesan = 'Penyimpanan browser penuh. Hapus banner foto lama untuk menambah gambar.'
        continue
      }
      const entry = {
        id,
        name: (file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Banner foto'),
        sourceKey
      }
      const next = [...bannerPhotos, entry]
      if (!storeLocal(bannerPhotoKey, next)) {
        try { localStorage.removeItem(sourceKey) } catch {}
        pesan = 'Banner foto belum tersimpan. Kosongkan sebagian penyimpanan browser.'
        continue
      }
      bannerPhotos = next
      backdrops[id] = {
        name: entry.name, colors: FOTO_COLORS,
        kind: 'foto', custom: true, art: readStorage(sourceKey, '')
      }
      ditambah++
      await selectBuiltin(id)
    } catch (error) {
      pesan = error.message
    }
  }
  showPhotoGallery()
  tampilStatusFoto([ditambah ? ditambah + ' banner foto tersimpan dan langsung dipakai.' : '', pesan].filter(Boolean).join(' '))
  if (typeof bangunBannerLapangan === 'function') bangunBannerLapangan()
})

daftarkanBannerFoto()

/* ---------- Warna dasar latar ---------- */
const baseColorInput = document.querySelector('#base-color')
baseColorInput.value = baseColor || '#0b2c4d'
baseColorInput.addEventListener('input', () => {
  baseColor = baseColorInput.value
  perbaruiGradasi()
  render()
  save()
})
document.querySelector('#reset-base-color').addEventListener('click', () => {
  baseColor = ''
  baseColorInput.value = '#0b2c4d'
  render()
  save()
  perbaruiGradasi()
  mediaStatus.textContent = 'Warna latar kembali mengikuti warna backend.'
})

/* ---------- Warna banner: Warna Asli / Warna latar / Custom ---------- */
const bannerColorInput = document.querySelector('#banner-color')
const bannerCustomRow = document.querySelector('#banner-custom-row')
const bannerHint = document.querySelector('#banner-hint')

function warnaBannerEfektif() {
  if (bannerMode === 'asli') return ''
  if (bannerMode === 'latar') return baseColor || backdrops[template]?.colors?.[0] || ''
  return warnaBanner || ''
}

function perbaruiBanner() {
  if (bannerCustomRow) bannerCustomRow.hidden = bannerMode !== 'custom'
  if (bannerColorInput && bannerMode === 'custom') {
    bannerColorInput.value = warnaBanner || baseColor || backdrops[template]?.colors?.[0] || '#0b2c4d'
  }
  const pasangan = {
    asli: 'banner-mode-asli',
    latar: 'banner-mode-latar',
    custom: 'banner-mode-custom'
  }
  for (const [mode, id] of Object.entries(pasangan)) {
    const tombol = document.querySelector('#' + id)
    if (tombol) tombol.setAttribute('aria-pressed', String(mode === bannerMode))
  }
  if (bannerHint) {
    bannerHint.textContent = bannerMode === 'asli'
      ? 'Warna Asli: banner memakai warna bawaan template.'
      : bannerMode === 'latar'
        ? 'Warna latar: banner mengikuti warna latar, bagian bawahnya dibuat memudar agar tidak ada batas warna.'
        : 'Custom warna: pilih warna banner sendiri lewat pemilih warna.'
  }
}

function aturBannerMode(mode) {
  bannerMode = mode
  if (mode === 'latar' && bannerColorInput) {
    bannerColorInput.value = baseColor || bannerColorInput.value
  }
  perbaruiBanner()
  render()
  save()
  perbaruiGradasi()
}

for (const [mode, id] of [['asli', '#banner-mode-asli'], ['latar', '#banner-mode-latar'], ['custom', '#banner-mode-custom']]) {
  document.querySelector(id)?.addEventListener('click', () => aturBannerMode(mode))
}

if (bannerColorInput) {
  bannerColorInput.addEventListener('input', () => {
    bannerMode = 'custom'
    warnaBanner = bannerColorInput.value
    perbaruiBanner()
    render()
    save()
  })
}

document.querySelector('#reset-banner-color')?.addEventListener('click', () => {
  warnaBanner = ''
  bannerMode = 'asli'
  perbaruiBanner()
  render()
  save()
  perbaruiGradasi()
  mediaStatus.textContent = 'Warna banner kembali ke warna template.'
})

document.querySelector('#sesuaikan-banner-latar')?.addEventListener('click', () => {
  const latar = baseColor || backdrops[template]?.colors?.[0] || ''
  if (!latar) {
    mediaStatus.textContent = 'Warna latar belum diatur. Pilih warna latar dulu.'
    return
  }
  bannerMode = 'latar'
  perbaruiBanner()
  render()
  save()
  perbaruiGradasi()
  mediaStatus.textContent = 'Warna banner disesuaikan dengan warna latar.'
})

/* Tampilkan keadaan awal tombol warna banner. */
perbaruiBanner()

/* ---------- Sumber gradasi banner ---------- */
const gradasiModeInput = document.querySelector('#gradasi-mode')
const gradasiAtasInput = document.querySelector('#gradasi-atas')
const gradasiBawahInput = document.querySelector('#gradasi-bawah')
const gradasiManualRow = document.querySelector('#gradasi-manual')
const gradasiHint = document.querySelector('#gradasi-hint')
function perbaruiGradasi() {
  /* Tampilkan warna banner yang sedang berlaku (hanya saat mode custom). */
  if (bannerColorInput && bannerMode === 'custom') {
    bannerColorInput.value = warnaBanner || baseColor || backdrops[template]?.colors?.[0] || '#0b2c4d'
  }
  if (typeof perbaruiBanner === 'function') perbaruiBanner()
  gradasiModeInput.value = gradasiMode
  gradasiManualRow.hidden = gradasiMode !== 'manual'
  if (gradasiAtas) gradasiAtasInput.value = gradasiAtas
  if (gradasiBawah) gradasiBawahInput.value = gradasiBawah
  gradasiHint.textContent = !baseColor
    ? 'Belum ada warna latar: gradasi banner mengikuti warna dari backend.'
    : gradasiMode === 'manual'
      ? 'Gradasi banner memakai dua warna pilihan Master.'
      : gradasiMode === 'auto'
        ? 'Gradasi banner mengikuti warna backend, warna latar hanya untuk bagian transparan.'
        : 'Gradasi banner diturunkan dari warna latar supaya menyatu.'
}
gradasiModeInput.addEventListener('change', () => {
  gradasiMode = gradasiModeInput.value
  perbaruiGradasi()
  render()
  save()
})
for (const input of [gradasiAtasInput, gradasiBawahInput]) {
  input.addEventListener('input', () => {
    gradasiAtas = gradasiAtasInput.value
    gradasiBawah = gradasiBawahInput.value
    gradasiMode = 'manual'
    gradasiModeInput.value = 'manual'
    perbaruiGradasi()
    render()
    save()
  })
}
perbaruiGradasi()

function showAnimatedGallery() {
  const gallery = document.querySelector('#animated-templates')
  gallery.replaceChildren()
  for (const [id, backdrop] of Object.entries(backdrops)) {
    if (backdrop.kind === 'foto' || backdrop.custom) continue
    gallery.append(buatTile(id, backdrop))
  }
}
showAnimatedGallery()
showPhotoGallery()

async function loadImageFile(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Pilih gambar PNG, JPG, atau WebP.')
  }
  if (file.size > 20 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 20 MB.')
  const url = URL.createObjectURL(file)
  try {
    return await decodeImage(url)
  } catch {
    throw new Error('Gambar tidak dapat dibuka. Coba berkas lain.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* Video pekerjaan: disimpan sebagai elemen <video> supaya bisa diputar saat
   merekam video pengumuman, dan tetap bisa digambar ke kanvas (PNG/pratinjau). */
const TIPE_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']

function adalahVideo(item) {
  return !!(item && item.video)
}

function adaVideoPekerjaan() {
  const jumlah = Number(document.querySelector('[name="photoLayout"]')?.value || 0)
  if (!jumlah) return false
  return photos.slice(0, jumlah).some(adalahVideo)
}

function lepasVideo(item) {
  if (!item || !item.video) return
  try { item.video.pause() } catch {}
  try { item.video.removeAttribute('src') } catch {}
  if (item.url) { try { URL.revokeObjectURL(item.url) } catch {} }
}


/* ---------- Video: muat dengan progres nyata → potong 30 detik → susun → pilih audio ---------- */
const BATAS_DURASI_VIDEO = 30
const LEBAR_MAKS_VIDEO = 1280
const BITRATE_VIDEO = 2500000
const BATAS_BERKAS_VIDEO = 200 * 1024 * 1024

function detikKeTeks(detik) {
  const total = Math.max(0, Math.round(detik))
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0')
}

/* Baca berkas sedikit demi sedikit supaya angka 0–100% benar-benar nyata. */
async function bacaBerkasBerprogres(file, lapor) {
  const total = file.size || 1
  if (!file.stream) {
    lapor(0.05)
    const isi = await file.arrayBuffer()
    lapor(0.9)
    return new Blob([isi], { type: file.type })
  }
  const pembaca = file.stream().getReader()
  const potongan = []
  let terbaca = 0
  while (true) {
    const { done, value } = await pembaca.read()
    if (done) break
    potongan.push(value)
    terbaca += value.length
    lapor(Math.min(1, terbaca / total))
  }
  return new Blob(potongan, { type: file.type })
}

/* Tunggu sampai video benar-benar bisa diputar (bukan sekadar metadata). */
function tungguSiapPutar(video, url) {
  return new Promise((resolve, reject) => {
    let beres = false
    const timer = setTimeout(() => {
      if (beres) return
      beres = true
      try { URL.revokeObjectURL(url) } catch {}
      reject(new Error('Video terlalu lama dimuat. Coba berkas yang lebih kecil.'))
    }, 45000)
    const lanjut = () => {
      if (beres) return
      beres = true
      clearTimeout(timer)
      resolve()
    }
    const gagal = () => {
      if (beres) return
      beres = true
      clearTimeout(timer)
      try { URL.revokeObjectURL(url) } catch {}
      reject(new Error('Video tidak dapat dibuka. Coba rekam ulang atau pakai MP4/WebM lain.'))
    }
    video.addEventListener('canplay', lanjut, { once: true })
    video.addEventListener('loadeddata', lanjut, { once: true })
    video.addEventListener('error', gagal, { once: true })
    video.src = url
    try { video.load() } catch {}
  })
}

/* Tahap 1 — muat video, tampilkan progres 0–100% sampai video bisa diputar. */
async function muatVideoBerprogres(file, lapor = () => {}) {
  if (file.size > BATAS_BERKAS_VIDEO) {
    throw new Error('Berkas video terlalu besar (lebih dari ' +
      Math.round(BATAS_BERKAS_VIDEO / 1048576) + ' MB). Rekam lebih singkat.')
  }
  lapor('Membaca video…', 0)
  const blob = await bacaBerkasBerprogres(file, bagian => lapor('Membaca video…', bagian * 0.9))
  const url = URL.createObjectURL(blob)
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.playsInline = true
  video.setAttribute('playsinline', '')
  lapor('Menyiapkan pemutar video…', 0.92)
  await tungguSiapPutar(video, url)
  lapor('Video siap diputar', 1)
  return {
    url,
    video,
    duration: Number(video.duration) || 0,
    width: video.videoWidth || 720,
    height: video.videoHeight || 1280,
    ukuran: blob.size
  }
}

/* Tahap 2 — potong video: jendela tetap 30 detik, digeser kanan–kiri. */
function mintaPangkasVideo(info) {
  return new Promise(resolve => {
    const kotak = document.querySelector('#pangkas-video')
    const pratinjau = document.querySelector('#pangkas-pratinjau')
    const geser = document.querySelector('#pangkas-geser')
    const ringkas = document.querySelector('#pangkas-ringkas')
    const durasiTeks = document.querySelector('#pangkas-durasi')
    const infoEl = document.querySelector('#pangkas-info')
    const wajib = document.querySelector('#pangkas-wajib')
    const tombolPakai = document.querySelector('#pangkas-pakai')
    const tombolBatal = document.querySelector('#pangkas-batal')
    const tombolPutar = document.querySelector('#pangkas-putar')
    const total = Math.max(0, info.duration)
    const cukup = total >= BATAS_DURASI_VIDEO - 0.4
    if (!kotak || !geser || !tombolPakai || !tombolBatal) {
      resolve(cukup ? { mulai: 0, selesai: Math.min(total, BATAS_DURASI_VIDEO) } : null)
      return
    }
    if (wajib) wajib.hidden = cukup
    if (infoEl) {
      infoEl.hidden = !cukup
      infoEl.textContent = cukup
        ? 'Durasi video ' + Math.round(total) + ' detik. Geser ke kanan / kiri untuk memilih bagian ' +
          BATAS_DURASI_VIDEO + ' detik.'
        : ''
    }
    const rentang = Math.max(0, Math.round((total - BATAS_DURASI_VIDEO) * 10) / 10)
    geser.min = '0'
    geser.max = String(rentang)
    geser.step = '0.5'
    geser.value = '0'
    geser.disabled = !cukup
    if (pratinjau) {
      pratinjau.src = info.url
      try { pratinjau.load() } catch {}
      try { pratinjau.currentTime = 0 } catch {}
    }
    if (tombolPutar) tombolPutar.hidden = !cukup

    const bagianTerpilih = () => {
      const mulai = Math.min(Math.max(0, Number(geser.value) || 0), rentang)
      const selesai = Math.min(total, mulai + BATAS_DURASI_VIDEO)
      if (ringkas) {
        ringkas.textContent = 'Bagian terpilih: ' + detikKeTeks(mulai) + ' – ' + detikKeTeks(selesai) +
          ' · ' + Math.round(selesai - mulai) + ' detik'
      }
      if (durasiTeks) durasiTeks.textContent = detikKeTeks(mulai) + ' – ' + detikKeTeks(selesai)
      return { mulai, selesai }
    }
    bagianTerpilih()

    let pemantau = null
    const hentikanPutar = () => {
      if (pemantau) { clearInterval(pemantau); pemantau = null }
      if (pratinjau) { try { pratinjau.pause() } catch {} }
      if (tombolPutar) tombolPutar.textContent = '▶ Putar bagian ini'
    }
    if (tombolPutar) {
      tombolPutar.onclick = () => {
        if (!pratinjau) return
        if (pemantau) { hentikanPutar(); return }
        const { mulai, selesai } = bagianTerpilih()
        try { pratinjau.currentTime = mulai } catch {}
        tombolPutar.textContent = '⏸ Hentikan'
        pratinjau.play().catch(() => hentikanPutar())
        pemantau = setInterval(() => {
          if (pratinjau.currentTime >= selesai - 0.06 || pratinjau.ended || pratinjau.paused) hentikanPutar()
        }, 120)
      }
    }
    geser.oninput = () => {
      const { mulai } = bagianTerpilih()
      if (pratinjau) { try { pratinjau.currentTime = mulai } catch {} }
    }

    const tutup = hasil => {
      hentikanPutar()
      kotak.hidden = true
      geser.oninput = null
      tombolPakai.onclick = null
      tombolBatal.onclick = null
      if (tombolPutar) tombolPutar.onclick = null
      tombolPakai.disabled = false
      if (pratinjau) { pratinjau.removeAttribute('src'); try { pratinjau.load() } catch {} }
      resolve(hasil)
    }
    tombolPakai.onclick = () => { if (cukup) tutup(bagianTerpilih()) }
    tombolBatal.onclick = () => tutup(null)
    tombolPakai.disabled = !cukup
    kotak.hidden = false
  })
}

/* Rekam ulang video (potongan) ke kanvas: mengecilkan berkas sekaligus memangkas durasi. */
async function kompresVideo(info, mulai, selesai, lapor = () => {}) {
  const video = info.video
  const durasi = Math.max(0.4, selesai - mulai)
  const skala = Math.min(1, LEBAR_MAKS_VIDEO / Math.max(1, info.width))
  const kanvas = document.createElement('canvas')
  kanvas.width = Math.max(2, Math.round(info.width * skala / 2) * 2)
  kanvas.height = Math.max(2, Math.round(info.height * skala / 2) * 2)
  const ctx2 = kanvas.getContext('2d')
  const aliran = kanvas.captureStream(30)
  try {
    const aliranAsli = video.captureStream ? video.captureStream()
      : (video.mozCaptureStream ? video.mozCaptureStream() : null)
    const trekSuara = aliranAsli ? aliranAsli.getAudioTracks()[0] : null
    if (trekSuara) aliran.addTrack(trekSuara)
  } catch {}
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2']
    .find(jenis => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(jenis))
  if (!mime) throw new Error('Browser ini belum bisa mengompres video. Pakai Chrome terbaru.')
  const potongan = []
  const perekam = new MediaRecorder(aliran, {
    mimeType: mime, videoBitsPerSecond: BITRATE_VIDEO, audioBitsPerSecond: 96000
  })
  perekam.ondataavailable = event => { if (event.data && event.data.size) potongan.push(event.data) }
  const selesaiRekam = new Promise(res => { perekam.onstop = res })
  video.muted = true
  try { video.currentTime = mulai } catch {}
  await new Promise(res => {
    let beres = false
    const lanjut = () => { if (!beres) { beres = true; res() } }
    video.addEventListener('seeked', lanjut, { once: true })
    setTimeout(lanjut, 800)
  })
  perekam.start(250)
  try { await video.play() } catch {}
  await new Promise(res => {
    let beres = false
    const lanjut = () => { if (!beres) { beres = true; res() } }
    const gambar = () => {
      if (video.readyState >= 2) ctx2.drawImage(video, 0, 0, kanvas.width, kanvas.height)
      const lewat = (video.currentTime - mulai) / durasi
      lapor(Math.max(0, Math.min(1, lewat)))
      if (lewat >= 0.995 || video.ended) return lanjut()
      requestAnimationFrame(gambar)
    }
    requestAnimationFrame(gambar)
    setTimeout(lanjut, (durasi + 6) * 1000)
  })
  try { video.pause() } catch {}
  perekam.stop()
  await selesaiRekam
  const jenisBlob = mime.split(';')[0]
  return new Blob(potongan, { type: jenisBlob })
}

/* Tahap 4 — pilih audio dari pustaka server (hanya muncul bila video diproses). */
async function mintaPilihAudio() {
  const kotak = document.querySelector('#lap-audio')
  const daftarEl = document.querySelector('#lap-audio-daftar')
  const infoEl = document.querySelector('#lap-audio-info')
  const tombolLanjut = document.querySelector('#lap-audio-lanjut')
  const tombolLewat = document.querySelector('#lap-audio-lewat')
  try { await muatDaftarBacksound() } catch {}
  if (!kotak || !daftarEl || !tombolLanjut || !tombolLewat) return null
  const daftar = daftarBacksound.slice()
  let terpilih = daftar.find(item => item.url === backsoundDipilih) || null
  let pemutar = null

  daftarEl.replaceChildren()
  if (!daftar.length) {
    const kosong = document.createElement('p')
    kosong.className = 'lap-audio-kosong'
    kosong.textContent = 'Belum ada audio di server. Unggah MP3 lewat menu Identitas & Video di tampilan desktop, lalu ulangi.'
    daftarEl.append(kosong)
  }
  for (const item of daftar) {
    const baris = document.createElement('div')
    baris.className = 'lap-audio-baris'
    baris.tabIndex = 0
    baris.setAttribute('role', 'button')
    baris.setAttribute('aria-pressed', String(Boolean(terpilih && terpilih.url === item.url)))
    const tombol = document.createElement('button')
    tombol.type = 'button'
    tombol.className = 'btn'
    tombol.textContent = '▶'
    tombol.setAttribute('aria-label', 'Putar ' + (item.name || 'audio'))
    const nama = document.createElement('span')
    nama.className = 'lap-audio-nama'
    nama.textContent = item.name || item.url
    baris.append(tombol, nama)
    tombol.addEventListener('click', async event => {
      event.stopPropagation()
      if (pemutar) { try { pemutar.pause() } catch {}; pemutar = null }
      for (const lain of daftarEl.querySelectorAll('.lap-audio-baris button')) lain.textContent = '▶'
      const audio = new Audio(item.url)
      pemutar = audio
      tombol.textContent = '⏸'
      audio.addEventListener('ended', () => { tombol.textContent = '▶'; pemutar = null }, { once: true })
      try { await audio.play() } catch { tombol.textContent = '▶'; pemutar = null }
    })
    const pilih = () => {
      terpilih = item
      for (const lain of daftarEl.querySelectorAll('.lap-audio-baris')) lain.setAttribute('aria-pressed', 'false')
      baris.setAttribute('aria-pressed', 'true')
    }
    baris.addEventListener('click', pilih)
    baris.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pilih() }
    })
    daftarEl.append(baris)
  }
  if (infoEl) {
    infoEl.textContent = daftar.length
      ? 'Ada ' + daftar.length + ' audio di server. Ketuk satu untuk backsound video, lalu Lanjutkan.'
      : 'Belum ada audio di server — bisa dilanjutkan tanpa audio.'
  }
  return new Promise(resolve => {
    const tutup = hasil => {
      if (pemutar) { try { pemutar.pause() } catch {}; pemutar = null }
      kotak.hidden = true
      tombolLanjut.onclick = null
      tombolLewat.onclick = null
      resolve(hasil)
    }
    tombolLanjut.onclick = () => tutup(terpilih)
    tombolLewat.onclick = () => tutup('tanpa')
    kotak.hidden = false
  })
}

function terapkanAudioTerpilih(pilihan) {
  if (pilihan === 'tanpa') {
    backsoundDipilih = ''
    backsoundDipilihNama = ''
  } else if (pilihan) {
    backsoundDipilih = pilihan.url
    backsoundDipilihNama = pilihan.name || ''
  }
  isiPilihanBacksound()
  save()
}

/* Jalur unggah video: progres nyata → potong 30 detik → susun ulang → pilih audio. */
async function siapkanVideo(file, lapor = () => {}, saatTahap = () => {}) {
  saatTahap('muat')
  const info = await muatVideoBerprogres(file, lapor)
  saatTahap('potong')
  const pilihan = await mintaPangkasVideo(info)
  if (!pilihan) {
    try { info.video.pause() } catch {}
    try { URL.revokeObjectURL(info.url) } catch {}
    throw new Error(info.duration < BATAS_DURASI_VIDEO - 0.4
      ? 'Video harus 30 detik. Rekam ulang dengan durasi minimal 30 detik.'
      : 'Pemotongan video dibatalkan.')
  }
  saatTahap('susun')
  lapor('Menyusun video…', 0)
  const blob = await kompresVideo(info, pilihan.mulai, pilihan.selesai,
    bagian => lapor('Menyusun video…', bagian))
  try { URL.revokeObjectURL(info.url) } catch {}
  const namaBaru = (file.name.replace(/\.[^.]+$/, '') || 'video') + '-30detik.' +
    (blob.type.includes('mp4') ? 'mp4' : 'webm')
  const berkasBaru = new File([blob], namaBaru, { type: blob.type })
  const hasil = await loadVideoFile(berkasBaru)
  hasil.nama = namaBaru
  hasil.durasiTerpotong = Math.round((pilihan.selesai - pilihan.mulai) * 10) / 10
  saatTahap('audio')
  terapkanAudioTerpilih(await mintaPilihAudio())
  hasil.audioNama = backsoundDipilihNama
  saatTahap('selesai')
  lapor('Video 30 detik siap dipakai', 1)
  return hasil
}

/* WebM hasil MediaRecorder sering melaporkan duration = Infinity karena metadata
   durasi tidak ditulis. Paksa Chrome memindai berkas lewat seek jauh, lalu
   kembalikan posisi ke awal supaya pratinjau tetap benar. */
function perbaikiDurasiVideo(el) {
  if (Number.isFinite(el.duration) && el.duration > 0) return
  const kembali = () => {
    el.removeEventListener('durationchange', cek)
    try { el.currentTime = 0.15 } catch {}
  }
  const cek = () => {
    if (Number.isFinite(el.duration) && el.duration > 0) kembali()
  }
  el.addEventListener('durationchange', cek)
  try { el.currentTime = 1e7 } catch {}
  setTimeout(kembali, 2000)
}

function loadVideoFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const el = document.createElement('video')
    el.src = url
    el.muted = true
    el.loop = true
    el.playsInline = true
    el.preload = 'auto'
    let selesai = false
    const gagal = pesan => {
      if (selesai) return
      selesai = true
      try { URL.revokeObjectURL(url) } catch {}
      reject(new Error(pesan))
    }
    const beres = () => {
      if (selesai) return
      selesai = true
      el.width = el.videoWidth || 720
      el.height = el.videoHeight || 1280
      resolve({ video: el, url, nama: file.name })
      perbaikiDurasiVideo(el)
    }
    el.addEventListener('loadeddata', () => {
      try { el.currentTime = Math.min(0.15, (el.duration || 1) / 4) } catch { beres() }
      el.addEventListener('seeked', beres, { once: true })
      setTimeout(beres, 400)
    }, { once: true })
    el.addEventListener('error', () => gagal('Video tidak dapat dibuka. Coba MP4 atau WebM lain.'), { once: true })
    setTimeout(() => gagal('Video terlalu lama dimuat. Coba berkas yang lebih kecil.'), 45000)
  })
}

function perbaruiKontrolVideo() {
  const ada = adaVideoPekerjaan()
  const tombol = document.querySelector('#download-video')
  const kotak = document.querySelector('#backsound-box')
  if (tombol) tombol.hidden = !ada
  if (kotak) kotak.hidden = !ada
  if (ada) muatDaftarBacksound()
}

function isiPilihanBacksound() {
  const pilih = document.querySelector('#backsound-pilih')
  if (!pilih) return
  const terpilih = backsoundDipilih || backsoundUrl || ''
  pilih.innerHTML = ''
  const tanpa = document.createElement('option')
  tanpa.value = ''
  tanpa.textContent = 'Tanpa backsound'
  pilih.append(tanpa)
  for (const item of daftarBacksound) {
    const opsi = document.createElement('option')
    opsi.value = item.url
    opsi.textContent = item.name
    pilih.append(opsi)
  }
  if (terpilih && !daftarBacksound.some(item => item.url === terpilih)) {
    const opsi = document.createElement('option')
    opsi.value = terpilih
    opsi.textContent = backsoundNama || 'Backsound back office'
    pilih.append(opsi)
  }
  pilih.value = terpilih
  const hint = document.querySelector('#backsound-hint')
  if (hint) {
    hint.textContent = daftarBacksound.length
      ? 'Ada ' + daftarBacksound.length + ' MP3 di back office. Pilih satu untuk video.'
      : 'Belum ada MP3 di back office. Unggah lewat menu Identitas & Video.'
  }
}

async function muatDaftarBacksound() {
  try {
    const respons = await fetch(studioApi + '/api/backsound', { cache: 'no-store' })
    if (!respons.ok) throw new Error('gagal')
    const data = await respons.json()
    daftarBacksound = (Array.isArray(data.files) ? data.files : [])
      .map(item => ({ ...item, url: alamatMedia(item.url) }))
  } catch {
    daftarBacksound = []
  }
  isiPilihanBacksound()
}

const decorationUpload = document.querySelector('#upload-decoration')
const decorationStatus = document.querySelector('#decoration-status')
const layerSizeName = document.querySelector('#layer-size-name')
const layerSizeHint = document.querySelector('#layer-size-hint')
const resetLayerSize = document.querySelector('#reset-layer-size')
const layerList = document.querySelector('#layer-list')
const layerFontSize = document.querySelector('#layer-font-size')
const layerFontValue = document.querySelector('#layer-font-value')
const layerFontColor = document.querySelector('#layer-font-color')
const resetFontColor = document.querySelector('#reset-font-color')
const layerBubble = document.querySelector('#layer-bubble')
const layerOutline = document.querySelector('#layer-outline')
const layerOutlineColor = document.querySelector('#layer-outline-color')
const layerOutlineWidth = document.querySelector('#layer-outline-width')
const layerOutlineValue = document.querySelector('#layer-outline-value')
const boxColorField = document.querySelector('#box-color-field')
const layerBoxColor = document.querySelector('#layer-box-color')
const resetBoxColor = document.querySelector('#reset-box-color')
const fontTools = document.querySelector('#font-tools')

/* Aset yang punya huruf: ukuran, warna, dan outline bisa diatur. */
const asetBerhuruf = new Set(['title', 'extra', 'agency', 'banner', 'cause', 'schedule',
  'areas', 'advice', 'socials', 'photos', 'documentation'])

/* Aset yang punya kotak (kartu/tabel) sehingga lebar/tingginya bisa diatur. */
const asetBerkotak = new Set(['cause', 'schedule', 'areas', 'advice', 'photos', 'photos2', 'socials'])
/* Warna kotak bawaan desain, dipakai saat pengguna belum memilih warna. */
const WARNA_KOTAK_BAWAAN = {
  cause: '#fff0bb', advice: '#fff0bb', schedule: '#ffffff',
  areas: '#ffffff', photos: '#e9f4fe', photos2: '#e9f4fe', socials: '#082137'
}
const labelAset = { ...movableLabels, photos: 'Media dokumentasi 1', photos2: 'Media dokumentasi 2' }

function showDecorationStatus(message) {
  decorationStatus.hidden = !message
  decorationStatus.textContent = message
}

/* Panel "Ukuran kotak aset terpilih" di bawah pratinjau desain. */
function syncLayerSize() {
  const id = selectedDecorationId
  const hiasan = decorationLayers.find(layer => layer.id === id)
  const namaDasar = hiasan ? (hiasan.name || decorationNames[hiasan.type])
    : (id && Object.hasOwn(labelAset, id) ? labelAset[id] : '')
  /* Satu media cukup disebut "Media dokumentasi"; dua media diberi nomor. */
  const nama = id === 'photos' && Number(form.elements.photoLayout.value) !== 2 ? 'Media dokumentasi' : namaDasar
  const bisa = !!nama && (!!hiasan || asetBerkotak.has(id))
  const terkunci = !!id && lockedLayers.has(id)
  const ukuran = id ? ukuranBlok(id) : { w: 100, h: 100 }
  const lebar = hiasan ? Number(hiasan.width) || 100 : ukuran.w
  layerSizeName.textContent = nama
    ? 'Ukuran kotak: ' + nama + ' — ' + lebar + '% x ' + ukuran.h + '%'
    : 'Ukuran kotak aset terpilih'
  resetLayerSize.disabled = !bisa || terkunci
  const bisaHuruf = !!nama && !terkunci && asetBerhuruf.has(id) && !hiasan
  const bisaWarnaKotak = bisaHuruf && asetBerkotak.has(id)
  const gaya = gayaUntuk(id)
  fontTools.dataset.mati = bisaHuruf ? '0' : '1'
  boxColorField.hidden = resetBoxColor.hidden = !bisaWarnaKotak
  layerBoxColor.disabled = resetBoxColor.disabled = !bisaWarnaKotak
  layerFontSize.disabled = layerFontColor.disabled = resetFontColor.disabled = layerOutline.disabled =
    layerOutlineColor.disabled = layerOutlineWidth.disabled = !bisaHuruf
  if (layerBubble) layerBubble.disabled = !bisaHuruf
  layerBoxColor.value = /^#[0-9a-f]{6}$/i.test(gaya.bg || '') ? gaya.bg : WARNA_KOTAK_BAWAAN[id] || '#ffffff'
  layerBoxColor.title = gaya.bg ? 'Warna kotak: ' + gaya.bg : 'Warna kotak bawaan desain'
  layerFontSize.value = String(gaya.size)
  layerFontValue.textContent = gaya.size + '%'
  layerFontColor.value = /^#[0-9a-f]{6}$/i.test(gaya.color) ? gaya.color : '#ffffff'
  layerFontColor.title = gaya.color ? 'Warna huruf: ' + gaya.color : 'Warna huruf asli (belum diubah)'
  layerOutline.checked = !!gaya.outline
  if (layerBubble) layerBubble.checked = !!gaya.bubble
  layerOutlineColor.value = /^#[0-9a-f]{6}$/i.test(gaya.outlineColor) ? gaya.outlineColor : WARNA_OUTLINE_BAWAAN
  layerOutlineWidth.value = String(gaya.outlineWidth || 2)
  layerOutlineValue.textContent = String(gaya.outlineWidth || 2)
  layerSizeHint.textContent = !nama
    ? 'Pilih tabel di panel Layer (Penyebab, Jadwal, Wilayah, Imbauan, Media, Media sosial) atau hiasan, lalu tarik bulatan di sudut kanan-bawah kotaknya pada pratinjau.'
    : !bisa ? 'Aset ini teks tanpa kotak. Pilih tabel Penyebab, Jadwal, Wilayah, Imbauan, Media dokumentasi, atau Media sosial.'
      : terkunci ? 'Aset terkunci — buka kunci di panel Layer untuk mengubah ukuran.'
        : 'Tarik bulatan di sudut kanan-bawah kotak untuk membesarkan/mengecilkan. Huruf tetap; bila teks terpotong, tarik ke bawah.'
}

function showLayerPanel() {
  layerList.replaceChildren()
  const duaMedia = Number(form.elements.photoLayout.value) === 2
  const fixed = [['artwork', 'Ilustrasi dan latar gambar'], ...Object.entries(movableLabels),
    ['photos', duaMedia ? 'Media dokumentasi 1' : 'Media dokumentasi']]
  if (duaMedia) fixed.push(['photos2', 'Media dokumentasi 2'])
  for (const [id, name] of fixed) addLayerRow(id, name)
  for (const layer of [...decorationLayers].reverse()) {
    addLayerRow(layer.id, layer.name || decorationNames[layer.type], layer)
  }
  syncLayerSize()
}

/* Kolom form yang menjadi tujuan gulir saat sebuah aset dipilih di poster. */
const kolomEdit = {
  title: 'type', extra: 'customTitle', cause: 'cause', schedule: 'startDate',
  areas: 'area', advice: 'adviceTitle', photos: 'photoLayout'
}
/* Wilayah memakai textarea tersembunyi; tujuan gulirnya wadah editor wilayah. */
const wadahEdit = { areas: '.locations', socials: '.acc[data-acc="sosial"]', photos: '.acc[data-acc="media"]', photos2: '.acc[data-acc="media"]',
  cause: '.acc[data-acc="penyebab"]', advice: '.acc[data-acc="imbauan"]' }

function pilihAset(id) {
  if (!id) return
  selectedDecorationId = id
  aturPanelDetail(true)
  /* Bagian popup mengikuti aset yang diklik. */
  const hiasan = decorationLayers.some(layer => layer.id === id)
  bukaBagian(hiasan ? 'template' : (bagianAset[id] || 'jenis'))
  showLayerPanel()
  render()
  const baris = [...layerList.children].find(row => row.dataset.id === id)
  baris?.scrollIntoView({ block: 'nearest' })
  let wadah = wadahEdit[id] ? document.querySelector(wadahEdit[id]) : null
  if (!wadah) {
    const namaKolom = kolomEdit[id]
    const target = namaKolom ? form.elements[namaKolom] : null
    wadah = target?.closest('label') || target?.closest('fieldset') || target
    if (wadah && !wadah.getClientRects().length) {
      wadah = wadah.closest('.preset-section, .locations, fieldset, .design-controls') || wadah.parentElement
    }
  }
  if (!wadah && (decorationLayers.some(layer => layer.id === id) || id === 'logo')) {
    wadah = document.querySelector('#ornament-gallery')
  }
  if (wadah) {
    wadah.scrollIntoView({ block: 'center' })
    wadah.classList.add('sorot-kolom')
    setTimeout(() => wadah.classList.remove('sorot-kolom'), 1500)
  }
}

function addLayerRow(id, name, layer) {
  const row = document.createElement('div')
  row.className = 'layer-row'
  row.dataset.id = id
  row.dataset.selected = String(selectedDecorationId === id)
  const bisaAtur = !!layer || Object.hasOwn(movableLabels, id) || asetBerkotak.has(id)
  const title = document.createElement(bisaAtur ? 'button' : 'span')
  title.className = bisaAtur ? 'layer-name layer-action' : 'layer-name'
  title.textContent = name
  if (bisaAtur) {
    title.type = 'button'
    title.setAttribute('aria-label', 'Atur skala ' + name)
    title.addEventListener('click', () => pilihAset(id))
  }
  const toggle = document.createElement('button')
  toggle.className = 'layer-action icon-button'
  toggle.type = 'button'
  function updateToggle() {
    const visible = !hiddenLayers.has(id)
    toggle.textContent = visible ? '◉' : '⊘'
    toggle.title = (visible ? 'Sembunyikan ' : 'Tampilkan ') + name
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-pressed', String(visible))
  }
  updateToggle()
  toggle.addEventListener('click', () => {
    if (hiddenLayers.has(id)) {
      hiddenLayers.delete(id)
      if (layer) loadDecorationLayer(layer)
    } else hiddenLayers.add(id)
    updateToggle()
    render()
    save()
  })
  row.append(title)
  if (bisaAtur) {
    const kunci = document.createElement('button')
    kunci.className = 'layer-action icon-button lock'
    kunci.type = 'button'
    function updateKunci() {
      const terkunci = lockedLayers.has(id)
      kunci.textContent = terkunci ? '🔒' : '🔓'
      kunci.title = (terkunci ? 'Buka kunci ' : 'Kunci ') + name + ' (tidak bisa digeser/diubah skala)'
      kunci.setAttribute('aria-label', kunci.title)
      kunci.setAttribute('aria-pressed', String(terkunci))
    }
    updateKunci()
    kunci.addEventListener('click', () => {
      if (lockedLayers.has(id)) lockedLayers.delete(id)
      else lockedLayers.add(id)
      simpanKunci()
      updateKunci()
      showLayerPanel()
      render()
    })
    row.append(kunci)
  }
  row.append(toggle)
  if (layer) {
    const remove = document.createElement('button')
    remove.className = 'layer-action icon-button'
    remove.type = 'button'
    remove.textContent = '×'
    remove.title = 'Hapus ' + name + ' dari poster'
    remove.setAttribute('aria-label', remove.title)
    remove.addEventListener('click', () => {
      decorationLayers = decorationLayers.filter(item => item.id !== id)
      posterBlocks.get(id).handle.remove()
      posterBlocks.delete(id)
      delete blockPositions[id]
      delete blockSizes[id]
      lockedLayers.delete(id)
      storeLocal(blockSizeKey, blockSizes)
      simpanKunci()
      hiddenLayers.delete(id)
      decorationArtwork.delete(id)
      selectedDecorationId = decorationLayers.at(-1)?.id
      showLayerPanel()
      render()
      save()
      pruneOrnamentSource(layer.sourceKey)
      document.querySelector('#upload-decoration').focus()
    })
    row.append(remove)
  }
  layerList.append(row)
}

/* Hanya satu hiasan di poster: menambah hiasan baru menggantikan yang lama. */
function addDecorationLayer(layer) {
  for (const lama of decorationLayers) {
    delete blockPositions[lama.id]
    const entry = posterBlocks.get(lama.id)
    if (entry) {
      entry.handle.remove()
      posterBlocks.delete(lama.id)
    }
    decorationArtwork.delete(lama.type)
  }
  decorationLayers = []
  decorationLayers.push(layer)
  selectedDecorationId = layer.id
  registerPosterBlock(layer.id, layer.name || decorationNames[layer.type], true)
  showLayerPanel()
  render()
  save()
  loadDecorationLayer(layer)
}

const ornamentGallery = document.querySelector('#ornament-gallery')

function pruneOrnamentSource(key) {
  if (!key || ornamentTemplates.some(item => item.sourceKey === key) ||
      decorationLayers.some(item => item.sourceKey === key) ||
      savedLayouts.some(layout => layout.layers.some(item => item.sourceKey === key))) return
  try { localStorage.removeItem(key) } catch {}
}

function showOrnamentGallery() {
  ornamentGallery.replaceChildren()
  for (const item of ornamentTemplates) {
    const tile = document.createElement('div')
    tile.className = 'ornament-tile'
    const add = document.createElement('button')
    add.className = 'tile'
    add.type = 'button'
    add.setAttribute('aria-label', 'Tambahkan ' + item.name + ' ke poster')
    const image = document.createElement('img')
    image.alt = ''
    image.src = item.sourceKey ? readStorage(item.sourceKey, '') : decorationFiles[item.type]
    const name = document.createElement('span')
    name.textContent = item.name
    add.append(image, name)
    add.addEventListener('click', () => {
      addDecorationLayer({ ...item, id: 'ornament-' + buatId(), width: decorationLayers.length ? 70 : 100 })
      showDecorationStatus(item.name + ' ditambahkan ke poster.')
    })
    tile.append(add)
    ornamentGallery.append(tile)
  }
}

function bisaAturUkuran(id) {
  return !!id && (asetBerkotak.has(id) || decorationLayers.some(layer => layer.id === id))
}

resetLayerSize.addEventListener('click', () => {
  const id = selectedDecorationId
  if (!bisaAturUkuran(id) || lockedLayers.has(id)) return
  const hiasan = decorationLayers.find(layer => layer.id === id)
  if (hiasan) hiasan.width = 100
  delete blockSizes[id]
  storeLocal(blockSizeKey, blockSizes)
  syncLayerSize()
  render()
  save()
})

/* ---------- Gaya huruf per aset: ukuran, warna, outline ---------- */
function ubahGayaHuruf(tambahan) {
  const id = selectedDecorationId
  if (!id || !asetBerhuruf.has(id) || lockedLayers.has(id)) return
  gayaAset[id] = Object.assign(gayaUntuk(id), tambahan)
  simpanGayaAset()
  syncLayerSize()
  render()
  save()
}

layerFontSize.addEventListener('input', () => {
  layerFontValue.textContent = layerFontSize.value + '%'
  ubahGayaHuruf({ size: Number(layerFontSize.value) || 100 })
})
layerFontColor.addEventListener('input', () => ubahGayaHuruf({ color: layerFontColor.value }))
resetFontColor.addEventListener('click', () => ubahGayaHuruf({ color: '' }))
layerBoxColor.addEventListener('input', () => ubahGayaHuruf({ bg: layerBoxColor.value }))
resetBoxColor.addEventListener('click', () => ubahGayaHuruf({ bg: '' }))
layerOutline.addEventListener('change', () => ubahGayaHuruf({ outline: layerOutline.checked }))
layerBubble?.addEventListener('change', () => ubahGayaHuruf({ bubble: layerBubble.checked }))
layerOutlineColor.addEventListener('input', () => ubahGayaHuruf({ outlineColor: layerOutlineColor.value }))
layerOutlineWidth.addEventListener('input', () => {
  layerOutlineValue.textContent = layerOutlineWidth.value
  ubahGayaHuruf({ outlineWidth: Number(layerOutlineWidth.value) || 2 })
})

decorationUpload.addEventListener('change', async () => {
  const files = Array.from(decorationUpload.files)
  decorationUpload.value = ''
  let added = 0
  let errorMessage = ''
  for (const file of files) {
    try {
      const image = await loadImageFile(file)
      const imageCanvas = document.createElement('canvas')
      const scale = Math.min(1, 1400 / Math.max(image.width, image.height))
      imageCanvas.width = Math.max(1, Math.round(image.width * scale))
      imageCanvas.height = Math.max(1, Math.round(image.height * scale))
      imageCanvas.getContext('2d').drawImage(image, 0, 0, imageCanvas.width, imageCanvas.height)
      const id = 'ornament-' + buatId()
      const sourceKey = 'kabar-air-' + id
      const saved = storeLocal(sourceKey, imageCanvas.toDataURL('image/webp', .9))
      if (!saved) {
        errorMessage = 'Penyimpanan browser penuh. Hapus hiasan lama untuk menambah gambar.'
        continue
      }
      const next = [...ornamentTemplates, { id, type: 'custom', name: file.name.slice(0, 80), sourceKey }]
      if (!storeLocal(ornamentGalleryKey, next)) {
        pruneOrnamentSource(sourceKey)
        errorMessage = 'Template belum tersimpan. Kosongkan sebagian penyimpanan browser.'
        continue
      }
      ornamentTemplates = next
      added++
    } catch (error) {
      errorMessage = error.message
    }
  }
  showOrnamentGallery()
  showDecorationStatus([added ? added + ' template disimpan ke galeri.' : '', errorMessage].filter(Boolean).join(' '))
})

const layoutName = document.querySelector('#layout-name')
const savedLayoutSelect = document.querySelector('#saved-layouts')
const applyLayoutButton = document.querySelector('#apply-layout')
const layoutStatus = document.querySelector('#layout-status')

function showLayoutStatus(message) {
  layoutStatus.textContent = message
  layoutStatus.hidden = !message
}

function showSavedLayouts(id = '') {
  savedLayoutSelect.replaceChildren(new Option('Pilih tata letak', ''))
  for (const layout of savedLayouts) savedLayoutSelect.add(new Option(layout.name, layout.id))
  savedLayoutSelect.value = id
  applyLayoutButton.disabled = !id
}

savedLayoutSelect.addEventListener('change', () => {
  applyLayoutButton.disabled = !savedLayoutSelect.value
})

/* ---------- Tatanan tersimpan per ukuran poster & jumlah foto ---------- */
const presetLayoutList = document.querySelector('#preset-layout-list')
const presetLayoutStatus = document.querySelector('#preset-layout-status')
const labelUkuran = { portrait: 'Potrait', square: 'Persegi', story: 'Story', custom: 'Bebas' }
let tatananAktifId = ''

function jumlahFotoAktif() {
  return Number(form.elements.photoLayout.value) || 0
}

/* Media pekerjaan ikut disimpan bila masih berupa data URL dan totalnya wajar. */
function ambilMediaTatanan() {
  const hasil = photos.map(item => (item && item.tagName !== 'VIDEO' &&
    typeof item.src === 'string' && item.src.startsWith('data:')) ? item.src : '')
  const total = hasil.reduce((jumlah, isi) => jumlah + isi.length, 0)
  return total > 1600000 ? ['', ''] : hasil
}

function buatTatanan(name, id = buatId()) {
  return {
    id, name, template, size: posterSize, photos: jumlahFotoAktif(),
    canvas: { width: posterWidth, height: posterHeight, auto: posterHeightAuto },
    photoLayout: form.elements.photoLayout.value,
    positions: structuredClone(blockPositions), layers: structuredClone(decorationLayers),
    sizes: structuredClone(blockSizes), hidden: [...hiddenLayers], gaya: structuredClone(gayaAset),
    /* Aset tampilan: warna banner & latar, gradasi, huruf, geser banner, dan media pekerjaan. */
    warna: { baseColor, warnaBanner, bannerMode, gradasiMode, gradasiAtas, gradasiBawah },
    huruf: structuredClone(fonts),
    banner: structuredClone(bannerPan),
    media: ambilMediaTatanan(),
    photo: [form.elements.docX.value, form.elements.docY.value,
      form.elements.docX2.value, form.elements.docY2.value]
  }
}

async function pulihkanMediaTatanan(daftar) {
  if (!Array.isArray(daftar)) return
  for (const [index, sumber] of daftar.slice(0, 2).entries()) {
    if (typeof sumber !== 'string' || !sumber.startsWith('data:')) continue
    try {
      const gambar = await decodeImage(sumber)
      lepasVideo(photos[index])
      photos[index] = gambar
      if (removePhotos[index]) removePhotos[index].hidden = false
    } catch {}
  }
}

function tatananUntuk(size = posterSize, foto = jumlahFotoAktif()) {
  return savedLayouts.filter(item => (item.size || 'portrait') === size && Number(item.photos || 0) === foto)
}

function statusTatanan(message) {
  presetLayoutStatus.textContent = message
  presetLayoutStatus.hidden = !message
}

const TATANAN_MAKS = 5
const tatananPanel = document.querySelector('#tatanan-panel')

function showPresetLayouts() {
  const daftar = tatananUntuk()
  presetLayoutList.replaceChildren()
  daftar.forEach((item, index) => {
    const pakai = document.createElement('button')
    pakai.type = 'button'
    pakai.className = 'preset-layout-item'
    pakai.textContent = String(index + 1)
    pakai.title = 'Pakai tatanan ' + (index + 1) + ' — ' + (item.name || 'tanpa nama')
    pakai.dataset.active = String(item.id === tatananAktifId)
    pakai.setAttribute('aria-label', pakai.title)
    pakai.addEventListener('click', () => pakaiTatanan(item.id))
    presetLayoutList.append(pakai)
  })
  if (!daftar.length) {
    const kosong = document.createElement('span')
    kosong.className = 'hint'
    kosong.textContent = 'Belum ada tatanan untuk ' + labelUkuran[posterSize] +
      (jumlahFotoAktif() ? ' dengan ' + jumlahFotoAktif() + ' foto.' : ' tanpa foto.')
    presetLayoutList.append(kosong)
  }
  showTatananMenu(daftar)
  if (typeof renderTatananPopup === 'function' && document.querySelector('#panel-tatanan')?.dataset.buka === 'true') renderTatananPopup()
  const tombolSimpan = document.querySelector('#save-preset-layout')
  if (tombolSimpan) tombolSimpan.title = daftar.length >= TATANAN_MAKS
    ? 'Sudah 5 tatanan — hapus salah satu lewat tombol ⚙'
    : 'Simpan tatanan untuk ukuran & jumlah foto saat ini'
}

/* Panel setelan ⚙: daftar tatanan + tombol hapus (dengan konfirmasi). */
function showTatananMenu(daftar) {
  if (!tatananPanel) return
  tatananPanel.replaceChildren()
  const judul = document.createElement('p')
  judul.className = 'hint'
  judul.textContent = 'Tatanan ' + labelUkuran[posterSize] +
    (jumlahFotoAktif() ? ' · ' + jumlahFotoAktif() + ' foto' : ' · tanpa foto')
  tatananPanel.append(judul)
  if (!daftar.length) {
    const kosong = document.createElement('p')
    kosong.className = 'hint'
    kosong.textContent = 'Belum ada tatanan tersimpan untuk dihapus.'
    tatananPanel.append(kosong)
    return
  }
  daftar.forEach((item, index) => {
    const baris = document.createElement('div')
    baris.className = 'tatanan-baris'
    const nama = document.createElement('span')
    nama.textContent = 'Tatanan ' + (index + 1)
    const hapus = document.createElement('button')
    hapus.type = 'button'
    hapus.className = 'btn small danger'
    hapus.textContent = 'Hapus'
    hapus.addEventListener('click', () => {
      const boleh = confirm('Yakin akan menghapus Tatanan ' + (index + 1) + ' untuk ' + labelUkuran[posterSize] +
        (jumlahFotoAktif() ? ' dengan ' + jumlahFotoAktif() + ' foto' : ' tanpa foto') + '?')
      if (!boleh) return
      hapusTatanan(item.id)
    })
    baris.append(nama, hapus)
    tatananPanel.append(baris)
  })
}

async function pakaiTatanan(id) {
  const layout = savedLayouts.find(item => item.id === id)
  if (!layout) return
  if (layout.size && sizePresets[layout.size] && layout.size !== posterSize) setPosterSize(layout.size, false)
  /* Ukuran Bebas ikut dipulihkan supaya tatanan benar-benar sama. */
  if (layout.size === 'custom' && layout.canvas) {
    posterWidth = Number(layout.canvas.width) || posterWidth
    posterHeightAuto = layout.canvas.auto !== false
    posterHeight = Number(layout.canvas.height) || posterHeight
  }
  if (typeof syncSizeControls === 'function') syncSizeControls()
  for (const layer of decorationLayers) {
    posterBlocks.get(layer.id)?.handle.remove()
    posterBlocks.delete(layer.id)
  }
  blockPositions = structuredClone(layout.positions)
  decorationLayers = structuredClone(layout.layers)
  selectedDecorationId = decorationLayers.at(-1)?.id
  hiddenLayers.clear()
  for (const tersembunyi of layout.hidden || []) hiddenLayers.add(tersembunyi)
  for (const layer of decorationLayers) registerPosterBlock(layer.id, layer.name || decorationNames[layer.type], true)
  blockSizes = layout.sizes && typeof layout.sizes === 'object' ? structuredClone(layout.sizes) : {}
  storeLocal(blockSizeKey, blockSizes)
  gayaAset = layout.gaya && typeof layout.gaya === 'object' ? structuredClone(layout.gaya) : {}
  simpanGayaAset()
  /* Aset tampilan: warna, gradasi, huruf, geser banner, dan media pekerjaan. */
  const warna = layout.warna && typeof layout.warna === 'object' ? layout.warna : null
  if (warna) {
    baseColor = typeof warna.baseColor === 'string' ? warna.baseColor : ''
    warnaBanner = typeof warna.warnaBanner === 'string' ? warna.warnaBanner : ''
    bannerMode = ['asli', 'latar', 'custom'].includes(warna.bannerMode)
      ? warna.bannerMode
      : (warnaBanner ? 'custom' : 'asli')
    gradasiMode = ['menyatu', 'auto', 'manual'].includes(warna.gradasiMode) ? warna.gradasiMode : 'menyatu'
    gradasiAtas = typeof warna.gradasiAtas === 'string' ? warna.gradasiAtas : ''
    gradasiBawah = typeof warna.gradasiBawah === 'string' ? warna.gradasiBawah : ''
    if (baseColorInput) baseColorInput.value = baseColor || '#0b2c4d'
    if (bannerColorInput) {
      bannerColorInput.value = warnaBanner || baseColor || (backdrops[layout.template]?.colors?.[0] || '#0b2c4d')
    }
    if (typeof perbaruiBanner === 'function') perbaruiBanner()
    if (typeof perbaruiGradasi === 'function') perbaruiGradasi()
  }
  if (layout.huruf && typeof layout.huruf === 'object') {
    fonts = structuredClone(layout.huruf)
    if (typeof syncFontButtons === 'function') syncFontButtons()
  }
  if (layout.banner && typeof layout.banner === 'object') {
    bannerPan = structuredClone(layout.banner)
    storeLocal(bannerPanKey, bannerPan)
  }
  if (Array.isArray(layout.media)) await pulihkanMediaTatanan(layout.media)
  if (layout.photoLayout !== undefined) form.elements.photoLayout.value = String(layout.photoLayout)
  ;[form.elements.docX.value, form.elements.docY.value,
    form.elements.docX2.value, form.elements.docY2.value] = Array.isArray(layout.photo) && layout.photo.length === 4
    ? layout.photo : [...(Array.isArray(layout.photo) ? layout.photo : ['', '']), '', ''].slice(0, 4)
  tatananAktifId = id
  showLayerPanel()
  update()
  if (Object.hasOwn(backdrops, layout.template)) selectBuiltin(layout.template)
  else if (customTemplates.some(entry => entry.id === layout.template)) await selectCustom(layout.template)
  else { update(); save() }
  for (const layer of decorationLayers) if (!hiddenLayers.has(layer.id)) loadDecorationLayer(layer)
  save()
  showPresetLayouts()
  statusTatanan('Tatanan diterapkan ke pengumuman ini.')
}

/* ---------- Sinkronisasi tatanan ke server: desktop membuat, ponsel memakai ---------- */
const tatananApi = '/api/tatanan'
const belumTerunggah = new Set()
let sidikTatanan = ''
let sinkronJalan = false
let tatananPernahSinkron = localStorage.getItem('kabar-air-tatanan-terunggah') === '1'
/* Backend studio belum punya endpoint /api/tatanan. Bila server menjawab 404,
   sinkron dimatikan dan hasilnya diingat 24 jam supaya tidak memanggil alamat
   yang tidak ada tiap 5 detik (tatanan tetap tersimpan di perangkat). */
let tatananServerSiap = (() => {
  try {
    const siap = localStorage.getItem('kabar-air-tatanan-siap')
    const kapan = Number(localStorage.getItem('kabar-air-tatanan-cek') || 0)
    if (siap === '0' && Date.now() - kapan < 86400000) return false
  } catch {}
  return true
})()

function catatStatusTatananServer(siap) {
  tatananServerSiap = siap
  try {
    localStorage.setItem('kabar-air-tatanan-siap', siap ? '1' : '0')
    localStorage.setItem('kabar-air-tatanan-cek', String(Date.now()))
  } catch {}
}

function isiTatananServer(layout) {
  const salinan = { ...layout }
  delete salinan.id
  delete salinan.name
  delete salinan.photos
  delete salinan.size
  delete salinan.updated
  return {
    id: layout.id,
    name: layout.name,
    photos: Number(layout.photos || 0),
    size: layout.size || '',
    body: salinan
  }
}

async function kirimTatananServer(layout, tanpaMedia = false) {
  if (!tatananServerSiap) return false
  const isi = isiTatananServer(layout)
  if (tanpaMedia) delete isi.body.media
  try {
    const jawab = await fetch(tatananApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isi)
    })
    if (jawab.status === 404) {
      catatStatusTatananServer(false)
      belumTerunggah.delete(layout.id)
      return false
    }
    if (jawab.status === 413 && !tanpaMedia) {
      /* Terlalu besar karena foto ikut tersimpan — kirim ulang tanpa media. */
      return kirimTatananServer(layout, true)
    }
    const hasil = await jawab.json().catch(() => ({}))
    if (!jawab.ok || !hasil.ok) throw new Error(hasil.pesan || 'Server menolak tatanan.')
    belumTerunggah.delete(layout.id)
    if (modeLapangan) bangunTemplateLapangan()
    return true
  } catch (galat) {
    belumTerunggah.add(layout.id)
    mediaStatus.textContent = 'Tersimpan di perangkat ini, tetapi gagal ke server: ' + galat.message
    return false
  }
}

/* Unggah semua tatanan yang ada di perangkat ini ke server (dipanggil manual). */
async function sinkronkanSemuaTatanan() {
  const status = document.querySelector('#tatanan-status')
  if (!savedLayouts.length) {
    if (status) { status.hidden = false; status.textContent = 'Belum ada tatanan di perangkat ini untuk disinkronkan.' }
    return
  }
  if (status) { status.hidden = false; status.textContent = 'Mengunggah ' + savedLayouts.length + ' tatanan…' }
  let berhasil = 0
  for (const layout of savedLayouts) {
    if (await kirimTatananServer(layout)) berhasil += 1
  }
  await muatTatananServer()
  if (status) {
    status.hidden = false
    status.textContent = 'Sinkron selesai: ' + berhasil + ' dari ' + savedLayouts.length +
      ' tatanan tersimpan di server.'
  }
}

async function hapusTatananServer(id) {
  if (!tatananServerSiap) return
  try {
    await fetch(tatananApi + '/' + encodeURIComponent(id), { method: 'DELETE' })
  } catch {}
}

/* Sinkron dua arah: tarik daftar dari server, unggah yang belum terkirim. */
async function sinkronTatanan() {
  if (sinkronJalan || !tatananServerSiap) return
  sinkronJalan = true
  try {
    const jawab = await fetch(tatananApi, { cache: 'no-store' })
    if (jawab.status === 404) { catatStatusTatananServer(false); return }
    if (!jawab.ok) return
    const hasil = await jawab.json()
    if (!hasil || !Array.isArray(hasil.tatanan)) return
    const dariServer = hasil.tatanan.map(item => Object.assign({},
      (item.body && typeof item.body === 'object') ? item.body : {},
      {
        id: item.id,
        name: item.name,
        photos: Number(item.photos || 0),
        size: item.size || '',
        diperbarui: item.updated || ''
      }))
    const idServer = new Set(dariServer.map(item => item.id))
    /* Sinkron pertama: seluruh tatanan lokal diunggah. Setelah itu hanya yang gagal terkirim. */
    const perluKirim = savedLayouts.filter(item => !idServer.has(item.id) &&
      (!tatananPernahSinkron || belumTerunggah.has(item.id)))
    for (const item of perluKirim) {
      belumTerunggah.add(item.id)
      kirimTatananServer(item)
    }
    const gabung = [...dariServer, ...perluKirim]
    const sidik = gabung.map(item => item.id + ':' + item.name + ':' + item.photos + ':' +
      item.size + ':' + (item.diperbarui || '')).join('|')
    if (sidik !== sidikTatanan) {
      sidikTatanan = sidik
      savedLayouts = gabung
      storeLocal(savedLayoutsKey, gabung)
      if (typeof renderTatananPopup === 'function') renderTatananPopup()
      if (typeof showSavedLayouts === 'function') showSavedLayouts(tatananAktifId || '')
      if (typeof showPresetLayouts === 'function') showPresetLayouts()
      if (modeLapangan) bangunTemplateLapangan()
    }
    tatananPernahSinkron = true
    catatStatusTatananServer(true)
    localStorage.setItem('kabar-air-tatanan-terunggah', '1')
  } catch {}
  finally { sinkronJalan = false }
}

/* Nama lama dipertahankan agar pemanggil lain tetap jalan. */
function muatTatananServer() {
  return sinkronTatanan()
}

function hapusTatanan(id) {
  const next = savedLayouts.filter(item => item.id !== id)
  if (!storeLocal(savedLayoutsKey, next)) return
  savedLayouts = next
  if (tatananAktifId === id) tatananAktifId = ''
  hapusTatananServer(id)
  showPresetLayouts()
  showSavedLayouts()
  statusTatanan('Tatanan dihapus.')
}

document.querySelector('#save-preset-layout').addEventListener('click', () => {
  const daftar = tatananUntuk()
  const foto = jumlahFotoAktif()
  if (daftar.length >= TATANAN_MAKS) {
    statusTatanan('Maksimal ' + TATANAN_MAKS + ' tatanan untuk ' + labelUkuran[posterSize] +
      (foto ? ' dengan ' + foto + ' foto' : ' tanpa foto') + '. Hapus salah satu lewat tombol ⚙.')
    return
  }
  const nomor = daftar.length + 1
  const layout = buatTatanan('Tatanan ' + nomor + ' — ' + labelUkuran[posterSize] + (foto ? ' (' + foto + ' foto)' : ''))
  const next = [...savedLayouts, layout]
  if (!storeLocal(savedLayoutsKey, next)) {
    statusTatanan('Penyimpanan browser penuh. Hapus tatanan lama terlebih dahulu.')
    return
  }
  savedLayouts = next
  tatananAktifId = layout.id
  showPresetLayouts()
  showSavedLayouts(layout.id)
  kirimTatananServer(layout)
  statusTatanan('Tatanan ' + nomor + ' tersimpan untuk ' + labelUkuran[posterSize] +
    (foto ? ' dengan ' + foto + ' foto.' : ' tanpa foto.'))
})

document.querySelector('#save-layout').addEventListener('click', () => {
  const name = layoutName.value.trim()
  if (!name) {
    showLayoutStatus('Beri nama tata letak terlebih dahulu.')
    layoutName.focus()
    return
  }
  const existing = savedLayouts.find(item => item.name.toLocaleLowerCase('id') === name.toLocaleLowerCase('id'))
  const layout = buatTatanan(name, existing?.id ?? buatId())
  const next = existing ? savedLayouts.map(item => item.id === layout.id ? layout : item) : [...savedLayouts, layout]
  if (!storeLocal(savedLayoutsKey, next)) return
  savedLayouts = next
  tatananAktifId = layout.id
  showSavedLayouts(layout.id)
  showPresetLayouts()
  kirimTatananServer(layout)
  showLayoutStatus('Posisi dan layer tersimpan.')
})

applyLayoutButton.addEventListener('click', async () => {
  const id = savedLayoutSelect.value
  if (!id) return
  await pakaiTatanan(id)
  showLayoutStatus('Tata letak diterapkan ke pengumuman ini.')
})

/* ---------- Pemilih font per blok teks ---------- */
const fontMenu = document.querySelector('#font-menu')
let fontMenuField = null

function syncFontButtons() {
  for (const button of document.querySelectorAll('.font-btn')) {
    const kunci = button.dataset.fontFor
    const pilihan = formalFonts[fonts[kunci]] || formalFonts.dm
    button.title = 'Font ' + (fontLabels[kunci] || kunci) + ': ' + pilihan.name
    button.dataset.active = fonts[kunci] && fonts[kunci] !== 'dm' ? '1' : '0'
    button.style.fontFamily = pilihan.stack
  }
}

function tutupFontMenu() {
  fontMenu.hidden = true
  fontMenuField = null
  for (const button of document.querySelectorAll('.font-btn')) button.setAttribute('aria-expanded', 'false')
}

function muatFont(id) {
  const font = formalFonts[id]
  if (!font || !document.fonts || !/^(DM Sans|Manrope)$/.test(font.name)) return
  document.fonts.load('700 40px "' + font.name + '"').then(() => render()).catch(() => {})
}

function pilihFont(kunci, id) {
  if (id === 'dm') delete fonts[kunci]
  else fonts = { ...fonts, [kunci]: id }
  tutupFontMenu()
  syncFontButtons()
  muatFont(id)
  render()
  save()
}

function bukaFontMenu(button) {
  const kunci = button.dataset.fontFor
  fontMenuField = kunci
  fontMenu.replaceChildren()
  const grup = new Map()
  for (const [id, font] of Object.entries(formalFonts)) {
    if (!grup.has(font.group)) grup.set(font.group, [])
    grup.get(font.group).push([id, font])
  }
  for (const [namaGrup, daftar] of grup) {
    const judul = document.createElement('h4')
    judul.textContent = namaGrup
    fontMenu.append(judul)
    for (const [id, font] of daftar) {
      const opsi = document.createElement('button')
      opsi.type = 'button'
      opsi.setAttribute('role', 'menuitemradio')
      opsi.setAttribute('aria-checked', String((fonts[kunci] || 'dm') === id))
      opsi.style.fontFamily = font.stack
      opsi.append(document.createTextNode(font.name))
      const kecil = document.createElement('small')
      kecil.textContent = id === 'dm' ? 'bawaan' : ''
      opsi.append(kecil)
      opsi.addEventListener('click', () => pilihFont(kunci, id))
      fontMenu.append(opsi)
    }
  }
  fontMenu.hidden = false
  const kotak = button.getBoundingClientRect()
  const lebar = 250
  fontMenu.style.left = Math.min(window.innerWidth - lebar - 12, Math.max(12, kotak.right - lebar)) + 'px'
  fontMenu.style.top = (kotak.bottom + window.scrollY + 6) + 'px'
  button.setAttribute('aria-expanded', 'true')
}

for (const button of document.querySelectorAll('.font-btn')) {
  button.setAttribute('aria-haspopup', 'true')
  button.setAttribute('aria-expanded', 'false')
  button.addEventListener('click', event => {
    event.preventDefault()
    event.stopPropagation()
    if (fontMenuField === button.dataset.fontFor && !fontMenu.hidden) tutupFontMenu()
    else bukaFontMenu(button)
  })
}
document.addEventListener('click', event => {
  if (fontMenu.hidden) return
  if (event.target.closest('#font-menu') || event.target.closest('.font-btn')) return
  tutupFontMenu()
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') tutupFontMenu()
})
/* Pratinjau ikut menyesuaikan saat kotaknya berubah (panel detail dibuka/ditutup). */
let jadwalPas = 0
if (typeof ResizeObserver === 'function') {
  let ukuranTerakhir = ''
  new ResizeObserver(() => {
    const kunci = stageEl.clientWidth + 'x' + stageEl.clientHeight
    if (kunci === ukuranTerakhir) return
    ukuranTerakhir = kunci
    if (jadwalPas) return
    jadwalPas = requestAnimationFrame(() => { jadwalPas = 0; render() })
  }).observe(stageEl)
}

let resizeTimer = 0
window.addEventListener('resize', () => {
  if (!fontMenu.hidden) tutupFontMenu()
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => render(), 160)
})
syncFontButtons()

let documentationDrag = null

function kotakMedia(index) {
  return docBoundsList.find(kotak => kotak.index === index) || null
}

function moveDocumentation(index, x, y) {
  const kotak = kotakMedia(index)
  if (!kotak) return
  const isiX = index === 0 ? form.elements.docX : form.elements.docX2
  const isiY = index === 0 ? form.elements.docY : form.elements.docY2
  isiX.value = String(Math.round(Math.max(48, Math.min(kotak.maxX, x))))
  isiY.value = String(Math.round(Math.max(24, Math.min(kotak.maxY, y))))
  render()
}

let fotoBergerak = false

/* Setiap blok media punya tombol geser sendiri, jadi posisi 1 dan 2 bebas. */
function pasangGeserMedia(tombol, index) {
  tombol.addEventListener('pointerdown', event => {
    const kotak = kotakMedia(index)
    if (!kotak || documentationDrag || event.button !== 0) return
    fotoBergerak = false
    documentationDrag = { id: event.pointerId, index, clientX: event.clientX, clientY: event.clientY, ...kotak }
    try { tombol.setPointerCapture(event.pointerId) } catch {}
  })
  tombol.addEventListener('pointermove', event => {
    if (!documentationDrag || documentationDrag.id !== event.pointerId || documentationDrag.index !== index) return
    if (Math.abs(event.clientX - documentationDrag.clientX) > 3 || Math.abs(event.clientY - documentationDrag.clientY) > 3) fotoBergerak = true
    const scale = canvas.width / (canvas.getBoundingClientRect().width * posterScale)
    const position = snapPosterPosition(index === 0 ? 'photos' : 'photos2',
      documentationDrag.x + (event.clientX - documentationDrag.clientX) * scale,
      documentationDrag.y + (event.clientY - documentationDrag.clientY) * scale, documentationDrag, {
        minX: 48, maxX: documentationDrag.maxX, minY: 24, maxY: documentationDrag.maxY
      })
    moveDocumentation(index, position.x, position.y)
  })
  tombol.addEventListener('lostpointercapture', () => {
    documentationDrag = null
    clearSnapGuides()
    save()
  })
  tombol.addEventListener('click', () => { if (!fotoBergerak) pilihAset(index === 0 ? 'photos' : 'photos2') })
  tombol.addEventListener('keydown', event => {
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    const kotak = kotakMedia(index)
    if (!direction || !kotak) return
    event.preventDefault()
    const step = event.shiftKey ? 32 : 8
    moveDocumentation(index, kotak.x + direction[0] * step, kotak.y + direction[1] * step)
    save()
  })
}

pasangGeserMedia(photoDrag, 0)
pasangGeserMedia(photoDrag2, 1)
document.querySelector('#reset-doc-position').addEventListener('click', () => {
  form.elements.docX.value = form.elements.docY.value = ''
  form.elements.docX2.value = form.elements.docY2.value = ''
  render()
  save()
})

/* ---------- Geser foto banner (galeri Banner Foto) ---------- */
const bannerPanKey = 'kabar-air-banner-pan'
let bannerPan = readStorage(bannerPanKey, {})
const bannerDrag = document.querySelector('#banner-drag')
const BANNER_FRAME = { x: 245, y: 0, width: 835, height: 530 }
let bannerBounds = null
let bannerDragState = null

const bannerZoom = document.querySelector('#banner-zoom')
const bannerZoomRow = document.querySelector('#banner-zoom-row')
const bannerZoomValue = document.querySelector('#banner-zoom-value')
const bannerRotate = document.querySelector('#banner-rotate')
const bannerRotateRow = document.querySelector('#banner-rotate-row')
const bannerRotateValue = document.querySelector('#banner-rotate-value')

function panBannerAktif() {
  const nilai = bannerPan[template]
  if (!nilai) return null
  const x = Number(nilai.x) || 0
  const y = Number(nilai.y) || 0
  const z = Number(nilai.z) > 1 ? Number(nilai.z) : 1
  const r = Number(nilai.r) || 0
  return x || y || z > 1 || r ? { x, y, z, r } : null
}

function zoomBannerAktif() {
  const nilai = bannerPan[template]
  return nilai && Number(nilai.z) > 1 ? Number(nilai.z) : 1
}

function rotasiBannerAktif() {
  const nilai = bannerPan[template]
  return nilai && Number(nilai.r) ? Number(nilai.r) : 0
}

/* Bingkai banner bisa diatur untuk semua template bergambar: Banner Foto maupun
   banner animasi (artwork). Template manual punya kontrol sendiri. */
function bannerBisaDiatur(backdrop) {
  return !!(backdrop && !backdrop.manual && templateArtwork.get(template) && !hiddenLayers.has('artwork'))
}

function batasPanBanner(z = zoomBannerAktif(), r = rotasiBannerAktif()) {
  const image = templateArtwork.get(template)
  if (!image) return null
  const sudut = r * Math.PI / 180
  const w = BANNER_FRAME.width
  const h = BANNER_FRAME.height
  const dasar = Math.max(w / image.width, h / image.height) * z
  let skala = dasar
  if (r) {
    const c = Math.abs(Math.cos(sudut))
    const s = Math.abs(Math.sin(sudut))
    skala = dasar * Math.max((w * c + h * s) / (image.width * dasar), (w * s + h * c) / (image.height * dasar))
  }
  const maxX = Math.max(0, (image.width * skala - w) / 2)
  const maxY = Math.max(0, (image.height * skala - h) / 2)
  if (maxX < 1 && maxY < 1) return null
  return { maxX, maxY }
}

function perbaruiDragBanner(backdrop, offset, skala, lebar, tinggi) {
  const bisaAtur = bannerBisaDiatur(backdrop)
  bannerBounds = bisaAtur ? batasPanBanner() : null
  bannerDrag.hidden = !bannerBounds
  bannerZoomRow.hidden = !bisaAtur
  bannerRotateRow.hidden = !bisaAtur
  if (bisaAtur) {
    const z = zoomBannerAktif()
    bannerZoom.value = String(Math.round(z * 100))
    bannerZoomValue.textContent = Math.round(z * 100) + '%'
    const r = rotasiBannerAktif()
    bannerRotate.value = String(Math.round(r))
    bannerRotateValue.textContent = Math.round(r) + '°'
  }
  if (!bannerBounds) return
  bannerDrag.style.left = (offset + (layoutWidth - 1080 + BANNER_FRAME.x) * skala) / lebar * 100 + '%'
  bannerDrag.style.top = BANNER_FRAME.y * skala / tinggi * 100 + '%'
  bannerDrag.style.width = BANNER_FRAME.width * skala / lebar * 100 + '%'
  bannerDrag.style.height = BANNER_FRAME.height * skala / tinggi * 100 + '%'
}

function geserBanner(x, y) {
  if (!bannerBounds) return
  const nilai = {
    x: Math.round(Math.max(-bannerBounds.maxX, Math.min(bannerBounds.maxX, x))),
    y: Math.round(Math.max(-bannerBounds.maxY, Math.min(bannerBounds.maxY, y)))
  }
  const z = zoomBannerAktif()
  if (z > 1) nilai.z = z
  const r = rotasiBannerAktif()
  if (r) nilai.r = r
  bannerPan = { ...bannerPan, [template]: nilai }
  storeLocal(bannerPanKey, bannerPan)
  render()
}

bannerDrag.addEventListener('pointerdown', event => {
  if (!bannerBounds || event.button !== 0) return
  bannerDragState = {
    id: event.pointerId, clientX: event.clientX, clientY: event.clientY,
    awal: panBannerAktif() || { x: 0, y: 0 }
  }
  bannerDrag.setPointerCapture(event.pointerId)
})
bannerDrag.addEventListener('pointermove', event => {
  if (!bannerDragState || bannerDragState.id !== event.pointerId) return
  const kotak = canvas.getBoundingClientRect()
  const perPiksel = canvas.width / Math.max(1, kotak.width) / posterScale
  geserBanner(bannerDragState.awal.x + (event.clientX - bannerDragState.clientX) * perPiksel,
    bannerDragState.awal.y + (event.clientY - bannerDragState.clientY) * perPiksel)
})
bannerDrag.addEventListener('lostpointercapture', () => { bannerDragState = null })
bannerDrag.addEventListener('keydown', event => {
  const arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
  if (!arah || !bannerBounds) return
  event.preventDefault()
  const kini = panBannerAktif() || { x: 0, y: 0 }
  const langkah = event.shiftKey ? 40 : 10
  geserBanner(kini.x + arah[0] * langkah, kini.y + arah[1] * langkah)
})
function simpanPanBanner(x, y, z, r) {
  const nilai = { x, y }
  if (z > 1) nilai.z = z
  if (r) nilai.r = r
  bannerPan = { ...bannerPan, [template]: nilai }
  storeLocal(bannerPanKey, bannerPan)
  render()
}

/* Batasi geseran setelah zoom/putar berubah supaya tidak ada ruang kosong. */
function rapikanPanBanner(z, r) {
  const kini = panBannerAktif() || { x: 0, y: 0 }
  const batas = batasPanBanner(z, r)
  const x = batas ? Math.max(-batas.maxX, Math.min(batas.maxX, kini.x)) : 0
  const y = batas ? Math.max(-batas.maxY, Math.min(batas.maxY, kini.y)) : 0
  return { x, y }
}

function aturZoomBanner(persen) {
  const z = Math.max(1, Math.min(2.6, persen / 100))
  const r = rotasiBannerAktif()
  const { x, y } = rapikanPanBanner(z, r)
  simpanPanBanner(x, y, z, r)
}

function aturRotasiBanner(derajat) {
  const r = Math.max(-20, Math.min(20, Math.round(derajat)))
  const z = zoomBannerAktif()
  const { x, y } = rapikanPanBanner(z, r)
  simpanPanBanner(x, y, z, r)
}

bannerZoom.addEventListener('input', () => aturZoomBanner(Number(bannerZoom.value)))
bannerRotate.addEventListener('input', () => aturRotasiBanner(Number(bannerRotate.value)))
bannerDrag.addEventListener('wheel', event => {
  if (!bannerBounds) return
  event.preventDefault()
  aturZoomBanner(zoomBannerAktif() * 100 + (event.deltaY < 0 ? 10 : -10))
}, { passive: false })

document.querySelector('#reset-banner-photo').addEventListener('click', () => {
  const salinan = { ...bannerPan }
  delete salinan[template]
  bannerPan = salinan
  storeLocal(bannerPanKey, bannerPan)
  render()
  save()
})

const photoRows = [1, 2].map(number => document.querySelector('#photo-row-' + number))
const photoInputs = [1, 2].map(number => document.querySelector('#photo-' + number))
const removePhotos = [1, 2].map(number => document.querySelector('#remove-photo-' + number))
const photoRevisions = [0, 0]

for (const [index, input] of photoInputs.entries()) {
  input.addEventListener('change', async () => {
    const file = input.files[0]
    if (!file) return
    const revision = ++photoRevisions[index]
    removePhotos[index].hidden = false
    input.value = ''
    try {
      const berkasVideo = TIPE_VIDEO.includes(file.type) || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)
      const media = berkasVideo
        ? await siapkanVideo(file, (pesan, bagian) => {
            mediaStatus.textContent = bagian == null ? pesan : pesan + ' ' + Math.round(bagian * 100) + '%'
          })
        : await loadImageFile(file)
      if (revision !== photoRevisions[index]) { lepasVideo(media); return }
      lepasVideo(photos[index])
      photos[index] = media
      mediaStatus.textContent = 'Media ' + (index + 1) + ' (' + (berkasVideo ? 'video' : 'foto') + ') ditambahkan.' +
        (berkasVideo ? ' Tombol Unduh Video aktif.' : ' Media tersedia selama editor terbuka.')
      render()
      perbaruiKontrolVideo()
    } catch (error) {
      if (revision !== photoRevisions[index]) return
      removePhotos[index].hidden = !photos[index]
      mediaStatus.textContent = error.message
    }
  })
  removePhotos[index].addEventListener('click', () => {
    photoRevisions[index] += 1
    lepasVideo(photos[index])
    photos[index] = null
    removePhotos[index].hidden = true
    mediaStatus.textContent = 'Media ' + (index + 1) + ' dihapus.'
    render()
    perbaruiKontrolVideo()
  })
}

const backsoundPilih = document.querySelector('#backsound-pilih')
if (backsoundPilih) {
  backsoundPilih.addEventListener('change', () => {
    backsoundDipilih = backsoundPilih.value
    mediaStatus.textContent = backsoundDipilih
      ? 'Backsound video: ' + (backsoundPilih.selectedOptions[0]?.textContent || 'MP3 terpilih') + '.'
      : 'Video akan dibuat tanpa backsound.'
  })
}

document.querySelector('#reset-poster-positions').addEventListener('click', () => {
  resetPresetPositions(posterSize)
  form.elements.docX.value = form.elements.docY.value = ''
  form.elements.docX2.value = form.elements.docY2.value = ''
  render()
  save()
})

/* Tombol “Muat contoh” dihapus dari header sesuai permintaan Master. */


document.querySelector('#download').addEventListener('click', async () => {
  await fontSiap
  const requestedTemplate = template
  const visibleDecorations = decorationLayers.filter(layer => !hiddenLayers.has(layer.id))
  await Promise.all([loadTemplateArtwork(requestedTemplate), ...visibleDecorations.map(loadDecorationLayer)])
  if (template !== requestedTemplate) return
  if (!form.reportValidity()) return
  const count = Number(form.elements.photoLayout.value)
  const missing = hiddenLayers.has('photos') ? -1 : photos.slice(0, count).findIndex(photo => !photo)
  if (missing !== -1) {
    mediaStatus.textContent = 'Tambahkan foto pekerjaan ' + (missing + 1) + ' untuk mengunduh tata letak ini.'
    photoInputs[missing].focus()
    return
  }
  canvas.toBlob(blob => {
    if (!blob) {
      status.textContent = 'Gambar gagal dibuat. Coba unduh lagi.'
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pengumuman-aliran-air.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    status.textContent = 'Poster PNG siap di folder unduhan.'
  }, 'image/png')
})

/* ---------- Unduh video 1080×1920 (9:16) + backsound dari back office ---------- */
function mimeVideo() {
  if (typeof MediaRecorder === 'undefined') return ''
  /* Jangan pakai 'video/mp4' polos: Chrome bisa memilihnya lalu menulis VP9/Opus
     di dalam MP4, berkas seperti itu gagal diputar di WhatsApp/galeri lama.
     MP4 hanya dipakai bila codec H.264/AAC benar-benar didukung. */
  const kandidat = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ]
  return kandidat.find(tipe => MediaRecorder.isTypeSupported(tipe)) || ''
}

async function siapkanBacksound() {
  const alamat = backsoundDipilih || backsoundUrl
  if (!alamat) return null
  const Konteks = window.AudioContext || window.webkitAudioContext
  if (!Konteks) return null
  const konteks = new Konteks()
  const respons = await fetch(alamat, { cache: 'no-store' })
  if (!respons.ok) throw new Error('backsound tidak bisa diunduh')
  const buffer = await konteks.decodeAudioData(await respons.arrayBuffer())
  const sumber = konteks.createBufferSource()
  sumber.buffer = buffer
  sumber.loop = true
  const gain = konteks.createGain()
  gain.gain.value = 0.9
  const tujuan = konteks.createMediaStreamDestination()
  sumber.connect(gain).connect(tujuan)
  sumber.start()
  return { konteks, sumber, track: tujuan.stream.getAudioTracks()[0] }
}

document.querySelector('#download-video').addEventListener('click', async () => {
  const tombol = document.querySelector('#download-video')
  if (tombol.dataset.sibuk === '1') return
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
    status.textContent = 'Browser ini belum mendukung perekaman video. Pakai Chrome/Edge terbaru.'
    return
  }
  if (!form.reportValidity()) return
  const presetLama = posterSize
  let audio = null
  tombol.dataset.sibuk = '1'
  tombol.disabled = true
  status.textContent = 'Menyiapkan video 1080 × 1920…'
  try {
    if (posterSize !== 'story') setPosterSize('story', false)
    await Promise.all([loadTemplateArtwork(template),
      ...decorationLayers.filter(layer => !hiddenLayers.has(layer.id)).map(loadDecorationLayer)])
    render()
    const lebar = canvas.width
    const tinggi = canvas.height
    const potret = document.createElement('canvas')
    potret.width = lebar
    potret.height = tinggi
    potret.getContext('2d').drawImage(canvas, 0, 0)
    const mime = mimeVideo()
    if (!mime) throw new Error('format perekaman tidak didukung browser ini')
    const stream = canvas.captureStream(30)
    try { audio = await siapkanBacksound() } catch { audio = null }
    if (audio) stream.addTrack(audio.track)
    const bagian = []
    const perekam = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 })
    perekam.ondataavailable = event => { if (event.data && event.data.size) bagian.push(event.data) }
    const selesai = new Promise(resolve => { perekam.onstop = resolve })
    perekam.start(200)
    const durasi = 8000
    const mulai = performance.now()
    const slotVideo = videoSlots.map(slot => ({ ...slot }))
    for (const slot of slotVideo) {
      try { slot.video.currentTime = 0; await slot.video.play() } catch {}
    }
    await new Promise(resolve => {
      function gambar() {
        const t = Math.min(1, (performance.now() - mulai) / durasi)
        const zoom = 1 + 0.06 * t
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.fillStyle = '#04101f'
        ctx.fillRect(0, 0, lebar, tinggi)
        ctx.save()
        ctx.translate(lebar / 2, tinggi / 2)
        ctx.scale(zoom, zoom)
        ctx.drawImage(potret, -lebar / 2, -tinggi / 2)
        /* Video pekerjaan digambar ulang tiap frame agar ikut bergerak. */
        for (const slot of slotVideo) {
          if (slot.video.readyState < 2) continue
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 22)
          ctx.clip()
          coverImage(ctx, slot.video, slot.x, slot.y, slot.width, slot.height)
          ctx.restore()
        }
        ctx.restore()
        const redup = (1 - Math.min(1, t / 0.1) * Math.min(1, (1 - t) / 0.1)) * 0.95
        if (redup > 0.002) {
          ctx.fillStyle = 'rgba(4,16,31,' + redup.toFixed(3) + ')'
          ctx.fillRect(0, 0, lebar, tinggi)
        }
        status.textContent = 'Merekam video… ' + Math.round(t * 100) + '%'
        if (t < 1) requestAnimationFrame(gambar)
        else resolve()
      }
      requestAnimationFrame(gambar)
    })
    perekam.stop()
    await selesai
    stream.getTracks().forEach(track => track.stop())
    if (audio) { try { audio.sumber.stop() } catch {} ; try { audio.konteks.close() } catch {} ; audio = null }
    const blob = new Blob(bagian, { type: mime })
    const ekstensi = mime.startsWith('video/mp4') ? 'mp4' : 'webm'
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pengumuman-aliran-air.' + ekstensi
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    status.textContent = 'Video ' + lebar + ' × ' + tinggi + ' siap (' + ekstensi.toUpperCase() +
      ((backsoundDipilih || backsoundUrl) ? ', dengan backsound' : ', tanpa backsound') + ').'
  } catch (error) {
    status.textContent = 'Video gagal dibuat: ' + error.message
  } finally {
    if (audio) { try { audio.sumber.stop() } catch {} ; try { audio.konteks.close() } catch {} }
    for (const item of photos) {
      if (!adalahVideo(item)) continue
      try { item.video.pause(); item.video.currentTime = 0 } catch {}
    }
    tombol.dataset.sibuk = '0'
    tombol.disabled = false
    if (presetLama !== posterSize) setPosterSize(presetLama, false)
    render()
  }
})

document.querySelector('#copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return
  const message = announcement(fields())
  try {
    await navigator.clipboard.writeText(message)
    status.textContent = 'Teks pengumuman disalin.'
  } catch {
    window.prompt('Salin teks pengumuman', message)
  }
})

const values = draft?.values
if (!draft?.editableCauses && values?.note && values.note === previousCauses[values.cause]?.note) values.note = ''
const previousExample = values?.agency === 'Perumda Air Minum Tirta Contoh' && values.area === 'Kelurahan Sukamaju dan sekitarnya'
populate(previousExample ? example : values)
if (sizePresets[draft?.posterSize]) posterSize = draft.posterSize
if (Number.isFinite(draft?.posterWidth)) posterWidth = draft.posterWidth
if (Number.isFinite(draft?.posterHeight)) posterHeight = draft.posterHeight
if (typeof draft?.posterHeightAuto === 'boolean') posterHeightAuto = draft.posterHeightAuto
if (sizePresets[posterSize]?.height !== undefined) {
  posterHeight = sizePresets[posterSize].height
  posterHeightAuto = false
}
if (!Object.keys(blockPositions).length) applyPresetPositions(posterSize)
syncSizeChips()
syncSizeControls()
const storedTemplate = draft?.template || defaultTemplate
if (Object.hasOwn(backdrops, storedTemplate)) template = storedTemplate
showCustomTemplates()
update()
if (customTemplates.some(entry => entry.id === storedTemplate)) selectCustom(storedTemplate)

/* Logo paten selalu dipakai; kunci logo lama di browser dibersihkan agar tidak menimpa. */
storeLocal('kabar-air-logo', null)
function loadFixedLogo(attempt = 0) {
  const sumber = logoKustom || LOGO_PATH
  const sambung = sumber.includes('?') ? '&' : '?'
  const url = logoKustom ? sumber + sambung + 'retry=' + attempt : LOGO_PATH + (attempt ? '&retry=' + attempt : '')
  decodeImage(url).then(image => setLogo(image))
    .catch(() => { if (attempt < 2) setTimeout(() => loadFixedLogo(attempt + 1), 1200) })
}
loadFixedLogo()

const pendingArtwork = new Map()

function loadArtwork(id, path, cache, isCurrent) {
  if (!path || cache.has(id)) return
  if (pendingArtwork.has(id)) return pendingArtwork.get(id)
  const pending = decodeImage(path).then(image => {
    cache.set(id, image)
    if (isCurrent()) render()
  }).catch(() => {
    if (isCurrent()) mediaStatus.textContent = 'Gambar banner gagal dimuat. Periksa unggahan di halaman admin.'
  }).finally(() => pendingArtwork.delete(id))
  pendingArtwork.set(id, pending)
  return pending
}

function loadTemplateArtwork(id) {
  return loadArtwork(id, backdrops[id]?.art, templateArtwork, () => template === id)
}

function loadDecorationLayer(layer) {
  if (layer.type === 'custom') {
    return loadArtwork(layer.id, readStorage(layer.sourceKey, null), decorationArtwork,
      () => decorationLayers.includes(layer) && !hiddenLayers.has(layer.id))
  }
  return loadArtwork(layer.type, decorationFiles[layer.type], decorationArtwork,
    () => decorationLayers.some(item => item.type === layer.type && !hiddenLayers.has(item.id)))
}

/* ---------- Popup Sosial media: akun (kanan) + tampilan gelembung (kiri) ---------- */
const socialBackdrop = document.querySelector('#social-backdrop')
const socialListEl = document.querySelector('#social-list')
const socialAccountsEl = document.querySelector('#social-accounts')
const socialFontSize = document.querySelector('#social-font-size')
const socialFontValue = document.querySelector('#social-font-value')
const socialStatusEl = document.querySelector('#social-status')
let seretSosial = null

function ikonSosial(item) {
  const icon = socialIcons[item.ikon] || socialIcons[0]
  const kotak = document.createElement('span')
  kotak.className = 'soc-ico'
  kotak.style.background = item.warna
  kotak.innerHTML = '<svg viewBox="0 0 ' + icon.width + ' ' + icon.height + '" aria-hidden="true"><path d="' +
    icon.data + '"/></svg>'
  return kotak
}

function statusSosial(pesan) {
  if (!socialStatusEl) return
  socialStatusEl.hidden = !pesan
  socialStatusEl.textContent = pesan || ''
}

function terapkanSosial({ daftar = false, akun = false } = {}) {
  simpanSosial()
  if (daftar) gambarDaftarSosial()
  if (akun) gambarAkunSosial()
  if (typeof syncLayerSize === 'function') syncLayerSize()
  render()
  save()
}

function pindahSosial(dari, ke) {
  const asal = socialAkun.findIndex(item => item.id === dari)
  const tujuan = socialAkun.findIndex(item => item.id === ke)
  if (asal < 0 || tujuan < 0 || asal === tujuan) return
  const [item] = socialAkun.splice(asal, 1)
  socialAkun.splice(tujuan, 0, item)
  terapkanSosial({ daftar: true, akun: true })
}

function geserSosial(id, arah) {
  const asal = socialAkun.findIndex(item => item.id === id)
  const tujuan = asal + arah
  if (asal < 0 || tujuan < 0 || tujuan >= socialAkun.length) return
  const [item] = socialAkun.splice(asal, 1)
  socialAkun.splice(tujuan, 0, item)
  terapkanSosial({ daftar: true, akun: true })
}

function gambarDaftarSosial() {
  if (!socialListEl) return
  socialListEl.replaceChildren()
  for (const item of socialAkun) {
    const row = document.createElement('div')
    row.className = 'social-item'
    row.dataset.id = item.id
    row.draggable = true
    const grip = document.createElement('span')
    grip.className = 'grip'
    grip.textContent = '\u283F'
    grip.title = 'Tarik untuk mengubah urutan'
    const cek = document.createElement('input')
    cek.type = 'checkbox'
    cek.checked = !!item.tampil
    cek.setAttribute('aria-label', 'Tampilkan ' + item.nama + ' di poster')
    cek.addEventListener('change', () => {
      item.tampil = cek.checked
      terapkanSosial()
    })
    const teks = document.createElement('div')
    teks.className = 'soc-teks'
    const nama = document.createElement('div')
    nama.className = 'soc-name'
    nama.textContent = item.nama
    const handle = document.createElement('div')
    handle.className = 'soc-handle'
    handle.dataset.handleFor = item.id
    handle.textContent = item.handle || '(kosong)'
    teks.append(nama, handle)
    const pindah = document.createElement('span')
    pindah.className = 'soc-move'
    for (const [label, arah, judul] of [['\u2191', -1, 'Naikkan'], ['\u2193', 1, 'Turunkan']]) {
      const tombol = document.createElement('button')
      tombol.type = 'button'
      tombol.className = 'soc-move-btn'
      tombol.textContent = label
      tombol.title = judul + ' ' + item.nama
      tombol.addEventListener('click', () => geserSosial(item.id, arah))
      pindah.append(tombol)
    }
    row.append(grip, cek, ikonSosial(item), teks, pindah)
    row.addEventListener('dragstart', event => {
      seretSosial = item.id
      row.classList.add('dragging')
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        try { event.dataTransfer.setData('text/plain', item.id) } catch {}
      }
    })
    row.addEventListener('dragend', () => { row.classList.remove('dragging'); seretSosial = null })
    row.addEventListener('dragover', event => { event.preventDefault(); row.classList.add('drop') })
    row.addEventListener('dragleave', () => row.classList.remove('drop'))
    row.addEventListener('drop', event => {
      event.preventDefault()
      row.classList.remove('drop')
      pindahSosial(seretSosial, item.id)
      seretSosial = null
    })
    socialListEl.append(row)
  }
}

function gambarAkunSosial() {
  if (!socialAccountsEl) return
  socialAccountsEl.replaceChildren()
  for (const item of socialAkun) {
    const row = document.createElement('div')
    row.className = 'social-account'
    const label = document.createElement('label')
    label.append(document.createTextNode(item.nama))
    const input = document.createElement('input')
    input.type = 'text'
    input.maxLength = 60
    input.value = item.handle
    input.placeholder = 'Tulis akun ' + item.nama
    input.dataset.socialInput = item.id
    input.addEventListener('input', () => {
      item.handle = input.value
      const ringkas = socialListEl && socialListEl.querySelector('[data-handle-for="' + item.id + '"]')
      if (ringkas) ringkas.textContent = input.value || '(kosong)'
      simpanSosial()
      render()
      save()
    })
    label.append(input)
    row.append(ikonSosial(item), label)
    socialAccountsEl.append(row)
  }
}

function syncSosialDialog() {
  const ukuran = gayaUntuk('socials').size
  if (socialFontSize) socialFontSize.value = String(ukuran)
  if (socialFontValue) socialFontValue.textContent = ukuran + '%'
}

function bukaSosialDialog() {
  gambarDaftarSosial()
  gambarAkunSosial()
  syncSosialDialog()
  socialBackdrop.hidden = false
  document.body.classList.add('modal-terbuka')
  const pertama = socialAccountsEl && socialAccountsEl.querySelector('input')
  if (pertama) setTimeout(() => pertama.focus(), 30)
}

function tutupSosialDialog() {
  socialBackdrop.hidden = true
  document.body.classList.remove('modal-terbuka')
  statusSosial('')
}

function kembalikanSosial() {
  socialAkun = structuredClone(SOSIAL_BAWAAN)
  simpanSosial()
  gambarDaftarSosial()
  gambarAkunSosial()
  render()
  save()
  statusSosial('Sosial media dikembalikan ke bawaan.')
}

document.querySelector('#open-social-dialog')?.addEventListener('click', bukaSosialDialog)
document.querySelector('#close-social-dialog')?.addEventListener('click', tutupSosialDialog)
document.querySelector('#social-done')?.addEventListener('click', tutupSosialDialog)
document.querySelector('#social-reset')?.addEventListener('click', kembalikanSosial)
document.querySelector('#reset-social')?.addEventListener('click', kembalikanSosial)
socialBackdrop?.addEventListener('click', event => { if (event.target === socialBackdrop) tutupSosialDialog() })
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && socialBackdrop && !socialBackdrop.hidden) tutupSosialDialog()
})
socialFontSize?.addEventListener('input', () => {
  socialFontValue.textContent = socialFontSize.value + '%'
  gayaAset.socials = Object.assign(gayaUntuk('socials'), { size: Number(socialFontSize.value) || 100 })
  simpanGayaAset()
  if (typeof syncLayerSize === 'function') syncLayerSize()
  render()
  save()
})

bangunTabDetail()
bukaBagian('template')
/* Poster langsung tampil pada ukuran akhirnya: sembunyikan sampai ukuran pratinjau
   benar-benar terhitung, lalu tampilkan tanpa efek zoom/geser. */
let posterSiap = false
function tampilkanPoster() {
  if (posterSiap) return
  posterSiap = true
  render()
  posterWrap.classList.add('siap')
}
/* Tunggu font & tata letak benar-benar selesai supaya poster tidak "mengecil" setelah tampil. */
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => setTimeout(tampilkanPoster, 40))
} else {
  setTimeout(tampilkanPoster, 200)
}
setTimeout(tampilkanPoster, 900)
showLayerPanel()
showOrnamentGallery()
showSavedLayouts()
loadTemplateArtwork(template)
for (const layer of decorationLayers) if (!hiddenLayers.has(layer.id)) loadDecorationLayer(layer)

/* ------------------------------------------------------------------
   Data dari backend admin (template, hiasan, jenis, penyebab, wilayah).
   Bila backend tidak tersedia, aplikasi tetap memakai daftar bawaan.
   ------------------------------------------------------------------ */
/* Alamat gambar dari backend dipakai apa adanya bila satu domain; kalau aplikasi
   dibuka dari origin lain (mis. ?api=https://...), alamat /api/... diberi awalan API. */
function alamatMedia(url) {
  if (!url || typeof url !== 'string') return url
  if (!studioApi || !url.startsWith('/')) return url
  return studioApi.replace(/\/$/, '') + url
}

function applyServerData(data) {
  let changed = false
  if (data.settings && typeof data.settings === 'object') {
    const nama = typeof data.settings.name === 'string' ? data.settings.name.trim() : ''
    if (nama) agency = nama
    const logoSebenarnya = typeof data.settings.logo === 'string' ? data.settings.logo : ''
    if (logoSebenarnya !== logoKustom) {
      logoKustom = logoSebenarnya
      loadFixedLogo()
    }
    backsoundUrl = typeof data.settings.backsound === 'string' ? data.settings.backsound : ''
    backsoundNama = typeof data.settings.backsoundName === 'string' ? data.settings.backsoundName : ''
    changed = true
    if (typeof perbaruiKontrolVideo === 'function') perbaruiKontrolVideo()
  }
  if (Array.isArray(data.pipeArt) && data.pipeArt.length) {
    for (const [id, item] of Object.entries(backdrops)) if (item.server && item.kind === 'foto') delete backdrops[id]
    for (const item of data.pipeArt) {
      backdrops[item.id] = {
        name: item.name,
        colors: FOTO_COLORS,
        art: alamatMedia(item.image) || null,
        kind: 'foto',
        badges: false,
        server: true
      }
    }
    changed = true
  }
  if (Array.isArray(data.templates) && data.templates.length) {
    for (const [id, item] of Object.entries(backdrops)) {
      if (!item.custom && item.kind !== 'foto') delete backdrops[id]
    }
    for (const item of data.templates) {
      backdrops[item.id] = {
        name: item.name,
        colors: Array.isArray(item.colors) && item.colors.length === 3 ? item.colors : ['#071c35', '#125071', '#9eecff'],
        art: alamatMedia(item.image) || null,
        kind: 'animasi',
        animation: item.animation === 'water' ? 'water' : undefined,
        badges: false,
        server: true
      }
    }
    if (!Object.hasOwn(backdrops, template)) template = data.templates[0].id
    changed = true
  }
  if (Array.isArray(data.templates) && data.templates.length) {
    showAnimatedGallery()
    showPhotoGallery()
  }
  if (Array.isArray(data.decorations) && data.decorations.length) {
    for (const key of Object.keys(decorationNames)) delete decorationNames[key]
    for (const key of Object.keys(decorationFiles)) delete decorationFiles[key]
    const lokal = ornamentTemplates.filter(item => item.type === 'custom' || item.sourceKey)
    for (const item of data.decorations) {
      decorationNames[item.id] = item.name
      decorationFiles[item.id] = alamatMedia(item.image)
    }
    ornamentTemplates = [
      ...data.decorations.map(item => ({ id: item.id, type: item.id, name: item.name })),
      ...lokal.filter(item => !data.decorations.some(server => server.id === item.id))
    ]
    showOrnamentGallery()
    changed = true
  }
  if (Array.isArray(data.causes) && data.causes.length) {
    causes = data.causes.map(item => ({
      id: item.id,
      alias: item.id.startsWith('penyebab-') ? item.id.slice('penyebab-'.length) : item.id,
      title: item.name,
      text: (item.body && item.body.text) || ''
    }))
    populateCauseOptions()
    changed = true
  }
  if (Array.isArray(data.areas)) {
    areaLists = data.areas.map(item => ({
      id: item.id, title: item.name, text: ((item.body && item.body.items) || []).join('\n')
    }))
    populateAreaMenu(areaMenu.value)
    changed = true
  }
  if (Array.isArray(data.types) && data.types.length) {
    const select = form.elements.type
    const current = select.value
    const daftar = data.types.map(item => item.name)
    select.replaceChildren(...data.types.map(item => new Option(item.name, item.name)),
      new Option('Judul Sendiri', 'Judul Sendiri'))
    select.value = daftar.includes(current) || current === 'Judul Sendiri' ? current : daftar[0]
    changed = true
  }
  if (changed) {
    update()
    loadTemplateArtwork(template)
  }
}

async function loadServerData() {
  try {
    const response = await fetch(studioApi + '/api/data', { cache: 'no-store' })
    if (!response.ok) return
    applyServerData(await response.json())
  } catch (error) {
    /* offline / backend mati: daftar bawaan tetap dipakai */
  }
}
loadServerData()

/* ---------- Popup Tatanan (tombol di samping Potrait/Persegi/Story/Bebas) ---------- */
const panelTatanan = document.querySelector('#panel-tatanan')
const tombolBukaTatanan = document.querySelector('#buka-tatanan')
const daftarTatananEl = document.querySelector('#tatanan-daftar')
const statusTatananEl = document.querySelector('#tatanan-status')
const namaTatananEl = document.querySelector('#tatanan-nama')
const sertakanUkuranEl = document.querySelector('#tatanan-sertakan-ukuran')

function statusPopupTatanan(pesan) {
  if (!statusTatananEl) return
  statusTatananEl.textContent = pesan
  statusTatananEl.hidden = !pesan
}

function renderTatananPopup() {
  if (!daftarTatananEl) return
  daftarTatananEl.replaceChildren()
  if (!savedLayouts.length) {
    const kosong = document.createElement('p')
    kosong.className = 'tatanan-kosong'
    kosong.textContent = 'Belum ada tatanan. Atur poster sesuai keinginan, lalu tekan "Tambah tatanan dari tampilan ini".'
    daftarTatananEl.append(kosong)
    return
  }
  for (const item of savedLayouts) {
    const kartu = document.createElement('div')
    kartu.className = 'tatanan-kartu'
    kartu.dataset.aktif = String(item.id === tatananAktifId)
    kartu.setAttribute('role', 'listitem')
    const info = document.createElement('div')
    info.className = 'info'
    const nama = document.createElement('strong')
    nama.textContent = item.name || 'Tanpa nama'
    const foto = Number(item.photos || 0)
    const ukuran = item.size ? (labelUkuran[item.size] || item.size) : 'Semua ukuran'
    const kanvas = item.size === 'custom' && item.canvas
      ? item.canvas.width + '×' + (item.canvas.auto ? 'otomatis' : item.canvas.height) : ''
    const ket = document.createElement('small')
    ket.textContent = [ukuran, foto ? foto + ' foto' : 'tanpa foto', kanvas].filter(Boolean).join(' · ')
    info.append(nama, ket)
    const pakai = document.createElement('button')
    pakai.type = 'button'
    pakai.className = 'btn primary'
    pakai.textContent = 'Terapkan'
    pakai.addEventListener('click', async () => {
      await pakaiTatanan(item.id)
      renderTatananPopup()
      statusPopupTatanan('Tatanan "' + (item.name || 'tanpa nama') + '" diterapkan.')
    })
    kartu.append(info, pakai)
    daftarTatananEl.append(kartu)
  }
}

function bukaPopupTatanan(buka = true) {
  if (!panelTatanan) return
  panelTatanan.dataset.buka = String(buka)
  panelTatanan.setAttribute('aria-hidden', String(!buka))
  if (tombolBukaTatanan) tombolBukaTatanan.dataset.aktif = String(buka)
  if (!buka) {
    const hapusPanel = document.querySelector('#panel-hapus-tatanan')
    const konfirmasi = document.querySelector('#panel-konfirmasi-hapus')
    if (hapusPanel) hapusPanel.hidden = true
    if (konfirmasi) konfirmasi.hidden = true
    return
  }
  renderTatananPopup()
  if (!namaTatananEl.value) {
    namaTatananEl.value = 'Tatanan ' + (savedLayouts.length + 1) + ' — ' + labelUkuran[posterSize]
  }
}

tombolBukaTatanan?.addEventListener('click', () => bukaPopupTatanan(panelTatanan?.dataset.buka !== 'true'))
document.querySelector('#sinkron-tatanan')?.addEventListener('click', () => {
  sinkronkanSemuaTatanan()
})

document.querySelector('#tutup-tatanan')?.addEventListener('click', () => bukaPopupTatanan(false))
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const konfirmasi = document.querySelector('#panel-konfirmasi-hapus')
  const daftarHapus = document.querySelector('#panel-hapus-tatanan')
  if (konfirmasi && !konfirmasi.hidden) { konfirmasi.hidden = true; return }
  if (daftarHapus && !daftarHapus.hidden) { daftarHapus.hidden = true; return }
  if (panelTatanan?.dataset.buka === 'true') bukaPopupTatanan(false)
})

document.querySelector('#tambah-tatanan')?.addEventListener('click', () => {
  const nama = (namaTatananEl.value || '').trim() ||
    ('Tatanan ' + (savedLayouts.length + 1) + ' — ' + labelUkuran[posterSize])
  const layout = buatTatanan(nama)
  if (!sertakanUkuranEl.checked) {
    layout.size = ''
    layout.canvas = null
  }
  const next = [...savedLayouts, layout]
  if (!storeLocal(savedLayoutsKey, next)) {
    statusPopupTatanan('Penyimpanan browser penuh. Hapus tatanan lama terlebih dahulu.')
    return
  }
  savedLayouts = next
  tatananAktifId = layout.id
  renderTatananPopup()
  showSavedLayouts(layout.id)
  showPresetLayouts()
  namaTatananEl.value = 'Tatanan ' + (savedLayouts.length + 1) + ' — ' + labelUkuran[posterSize]
  kirimTatananServer(layout)
  statusPopupTatanan('Tatanan "' + name + '" ditambahkan.')
})

/* Kepala popup tatanan bisa digeser. */
;(function pasangGeserTatanan() {
  const kepala = panelTatanan?.querySelector('.head')
  if (!kepala) return
  let geser = null
  kepala.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (event.target.closest && event.target.closest('button'))) return
    const kotak = panelTatanan.getBoundingClientRect()
    panelTatanan.style.transform = 'none'
    panelTatanan.style.left = kotak.left + 'px'
    panelTatanan.style.top = kotak.top + 'px'
    geser = { id: event.pointerId, dx: event.clientX - kotak.left, dy: event.clientY - kotak.top }
    try { kepala.setPointerCapture(event.pointerId) } catch {}
  })
  kepala.addEventListener('pointermove', event => {
    if (!geser || event.pointerId !== geser.id) return
    const lebar = panelTatanan.offsetWidth
    const tinggi = panelTatanan.offsetHeight
    panelTatanan.style.left = Math.max(4, Math.min(window.innerWidth - lebar - 4, event.clientX - geser.dx)) + 'px'
    panelTatanan.style.top = Math.max(4, Math.min(window.innerHeight - tinggi - 4, event.clientY - geser.dy)) + 'px'
  })
  const lepas = () => { geser = null }
  kepala.addEventListener('pointerup', lepas)
  kepala.addEventListener('pointercancel', lepas)
  kepala.addEventListener('lostpointercapture', lepas)
})()

/* ---------- Gear: daftar hapus tatanan + konfirmasi ---------- */
const panelHapusTatanan = document.querySelector('#panel-hapus-tatanan')
const daftarHapusEl = document.querySelector('#daftar-hapus-tatanan')
const panelKonfirmasiHapus = document.querySelector('#panel-konfirmasi-hapus')
const teksKonfirmasiHapus = document.querySelector('#teks-konfirmasi-hapus')
let tatananAkanDihapus = ''

function renderDaftarHapus() {
  if (!daftarHapusEl) return
  daftarHapusEl.replaceChildren()
  if (!savedLayouts.length) {
    const kosong = document.createElement('p')
    kosong.className = 'tatanan-kosong'
    kosong.textContent = 'Belum ada tatanan untuk dihapus.'
    daftarHapusEl.append(kosong)
    return
  }
  for (const item of savedLayouts) {
    const baris = document.createElement('div')
    baris.className = 'hapus-baris'
    baris.setAttribute('role', 'listitem')
    const info = document.createElement('div')
    info.className = 'info'
    const nama = document.createElement('strong')
    nama.textContent = item.name || 'Tanpa nama'
    const ukuran = item.size ? (labelUkuran[item.size] || item.size) : 'Semua ukuran'
    const ket = document.createElement('small')
    ket.textContent = ukuran + (Number(item.photos || 0) ? ' · ' + item.photos + ' foto' : ' · tanpa foto')
    info.append(nama, ket)
    const hapus = document.createElement('button')
    hapus.type = 'button'
    hapus.className = 'btn danger'
    hapus.textContent = 'Hapus'
    hapus.addEventListener('click', () => mintaKonfirmasiHapus(item.id))
    baris.append(info, hapus)
    daftarHapusEl.append(baris)
  }
}

function bukaDaftarHapus(buka = true) {
  if (!panelHapusTatanan) return
  panelHapusTatanan.hidden = !buka
  if (!buka) return
  if (panelKonfirmasiHapus) panelKonfirmasiHapus.hidden = true
  renderDaftarHapus()
}

function mintaKonfirmasiHapus(id) {
  const item = savedLayouts.find(x => x.id === id)
  if (!item || !panelKonfirmasiHapus) return
  tatananAkanDihapus = id
  if (teksKonfirmasiHapus) {
    teksKonfirmasiHapus.textContent = 'Yakin Anda ingin menghapus tatanan "' +
      (item.name || 'tanpa nama') + '"? Tindakan ini tidak bisa dibatalkan.'
  }
  panelKonfirmasiHapus.hidden = false
}

document.querySelector('#gear-tatanan')?.addEventListener('click', () => {
  bukaDaftarHapus(panelHapusTatanan?.hidden !== false)
})
document.querySelector('#tutup-hapus-tatanan')?.addEventListener('click', () => bukaDaftarHapus(false))
document.querySelector('#batal-hapus')?.addEventListener('click', () => {
  if (panelKonfirmasiHapus) panelKonfirmasiHapus.hidden = true
  tatananAkanDihapus = ''
})
document.querySelector('#ya-hapus')?.addEventListener('click', () => {
  const id = tatananAkanDihapus
  const item = savedLayouts.find(x => x.id === id)
  tatananAkanDihapus = ''
  if (panelKonfirmasiHapus) panelKonfirmasiHapus.hidden = true
  if (!id) return
  hapusTatanan(id)
  renderTatananPopup()
  renderDaftarHapus()
  statusPopupTatanan('Tatanan "' + (item?.name || 'tanpa nama') + '" dihapus.')
  if (!savedLayouts.length) bukaDaftarHapus(false)
})

/* ---------- Mode lapangan (mobile): wizard cepat ---------- */
const modeFieldBtn = document.querySelector('#mode-field')
const lapanganEl = document.querySelector('#lapangan')
const lapBarEl = document.querySelector('#lapangan-bar')
const lapFileInput = document.querySelector('#lap-file')
const lapGelombang = document.querySelector('#lap-gelombang')
const lapPeringatan = document.querySelector('#lap-peringatan')
const lapTemplateEl = document.querySelector('#lap-template')
const namaMediaLap = ['', '']
let modeLapangan = false
let lapLangkah = 1
let lapJumlahMedia = 1
let lapHalamanTemplate = 0
let lapSlotAktif = 0
let lapLanjutSekali = false

try { modeLapangan = localStorage.getItem('kabar-air-mode-lapangan') === 'true' } catch {}

function lapPanel(n) {
  return document.querySelector('#lap-' + n)
}

function lapPindahPoster(keLapangan) {
  const bungkus = document.querySelector('#poster-wrap')
  const panggungLap = document.querySelector('#lap-poster')
  const panggungAsli = document.querySelector('.stage')
  if (!bungkus || !panggungLap || !panggungAsli) return
  if (keLapangan) {
    if (bungkus.parentElement !== panggungLap) panggungLap.append(bungkus)
    panggungLap.hidden = false
  } else {
    if (bungkus.parentElement !== panggungAsli) panggungAsli.append(bungkus)
    panggungLap.hidden = true
    if (typeof tampilkanPoster === 'function') tampilkanPoster()
  }
}

function lapTampilkan(n) {
  lapLangkah = n
  /* Langkah 4 = poster penuh: overlay ditutup, poster dipindah ke panggung khusus + bar tatanan. */
  for (const nomor of [1, 2, 6, 3, 5, 4]) {
    const panel = lapPanel(nomor)
    if (panel) panel.hidden = nomor !== n || n === 4
  }
  /* Langkah banner tampil sebagai lembar dari bawah tanpa menggelapkan layar. */
  lapanganEl?.classList.toggle('sheet', n === 6)
  if (lapanganEl) lapanganEl.hidden = !(modeLapangan && n !== 4)
  if (lapBarEl) lapBarEl.hidden = !(modeLapangan && n === 4)
  if (n === 4) {
    lapPindahPoster(true)
    render()
    bangunTemplateLapangan()
  } else if (n === 3 || n === 6) {
    lapPindahPoster(false)
    if (n === 6 && typeof bangunBannerLapangan === 'function') bangunBannerLapangan()
  } else {
    lapPindahPoster(false)
  }
}

function lapChip(label, aktif, saatKlik) {
  const tombol = document.createElement('button')
  tombol.type = 'button'
  tombol.className = 'lap-chip'
  tombol.textContent = label
  tombol.setAttribute('aria-pressed', String(Boolean(aktif)))
  tombol.addEventListener('click', () => {
    /* Simpan induk dulu: saatKlik() bisa membangun ulang daftar chip (replaceChildren). */
    const induk = tombol.parentElement
    saatKlik()
    if (induk && induk.isConnected) {
      for (const saudara of induk.querySelectorAll('.lap-chip')) {
        if (saudara !== tombol) saudara.setAttribute('aria-pressed', 'false')
      }
      tombol.setAttribute('aria-pressed', 'true')
    }
  })
  return tombol
}

function setNilai(nama, nilai) {
  const isi = form.elements[nama]
  if (!isi) return
  isi.value = nilai
  isi.dispatchEvent(new Event('input', { bubbles: true }))
  isi.dispatchEvent(new Event('change', { bubbles: true }))
}


/* ---- Aturan waktu: selesai pengerjaan harus setelah mulai pengerjaan ---- */
function lapDua(n) {
  return String(n).padStart(2, '0')
}

function lapTanggalISO(d) {
  return d.getFullYear() + '-' + lapDua(d.getMonth() + 1) + '-' + lapDua(d.getDate())
}

function lapGabung(tanggal, jam) {
  if (!tanggal) return null
  const bagian = String(jam || '00:00').split(':')
  const jamAngka = Number(bagian[0]) || 0
  const menitAngka = Number(bagian[1]) || 0
  const hasil = new Date(tanggal + 'T' + lapDua(jamAngka) + ':' + lapDua(menitAngka) + ':00')
  return isNaN(hasil.getTime()) ? null : hasil
}

function lapMulaiWaktu() {
  return lapGabung(form.elements.startDate.value, form.elements.startTime.value || '00:00')
}

function lapSelesaiWaktu() {
  return lapGabung(form.elements.endDate.value, form.elements.endTime.value || '00:00')
}

function lapPesanLangkah1(pesan) {
  const kotak = document.querySelector('#lap-peringatan-1')
  if (!kotak) return
  kotak.textContent = pesan
  kotak.hidden = !pesan
}

function lapBangunSelesai() {
  const modeSelesai = document.querySelector('#lap-mode-selesai')
  const jadwalSelesai = document.querySelector('#lap-selesai-jadwal')
  const tanggalSelesai = document.querySelector('#lap-tanggal-selesai')
  const waktuSelesai = document.querySelector('#lap-waktu-selesai')
  const sampai = form.elements.finishMode.value === 'until'
  if (jadwalSelesai) jadwalSelesai.hidden = sampai
  if (modeSelesai) {
    modeSelesai.replaceChildren()
    modeSelesai.append(lapChip('Sampai selesai', sampai, () => {
      setNilai('finishMode', 'until')
      lapPesanLangkah1('')
      lapBangunSelesai()
    }))
    modeSelesai.append(lapChip('Tanggal & jam', !sampai, () => {
      setNilai('finishMode', 'scheduled')
      lapPesanLangkah1('')
      lapBangunSelesai()
    }))
  }
  if (sampai) return

  const mulai = lapMulaiWaktu()
  if (mulai) {
    /* Tanggal selesai tidak boleh mendahului tanggal mulai. */
    const tanggalSelesaiKini = form.elements.endDate.value
    const selesaiKini = lapGabung(tanggalSelesaiKini, form.elements.endTime.value || '00:00')
    if (!tanggalSelesaiKini || !selesaiKini || selesaiKini.getTime() <= mulai.getTime()) {
      const tanggalMulai = lapTanggalISO(mulai)
      if (tanggalSelesaiKini !== tanggalMulai) setNilai('endDate', tanggalMulai)
    }
  }
  if (tanggalSelesai) {
    tanggalSelesai.replaceChildren()
    const dasar = mulai ? new Date(mulai) : new Date()
    const labelAwal = ['Tgl mulai', '+1 hari', '+2 hari', '+3 hari']
    for (let i = 0; i < 4; i++) {
      const tanggal = new Date(dasar.getFullYear(), dasar.getMonth(), dasar.getDate() + i)
      const nilai = lapTanggalISO(tanggal)
      const label = labelAwal[i] + ' · ' + lapDua(tanggal.getDate()) + '/' + lapDua(tanggal.getMonth() + 1)
      tanggalSelesai.append(lapChip(label, nilai === form.elements.endDate.value, () => {
        setNilai('finishMode', 'scheduled')
        setNilai('endDate', nilai)
        lapPesanLangkah1('')
        lapBangunSelesai()
      }))
    }
  }

  if (waktuSelesai) {
    const tanggalSama = mulai && form.elements.endDate.value === form.elements.startDate.value
    const batas = tanggalSama ? (mulai.getHours() * 60 + mulai.getMinutes()) : -1
    const nilaiLama = form.elements.endTime.value
    waktuSelesai.replaceChildren()
    for (let menit = 0; menit < 24 * 60; menit += 30) {
      const nilai = lapDua(Math.floor(menit / 60)) + ':' + lapDua(menit % 60)
      const opsi = new Option(menit <= batas ? nilai + ' (sebelum mulai)' : nilai, nilai)
      if (menit <= batas) opsi.disabled = true
      waktuSelesai.add(opsi)
    }
    const sah = (nilai) => {
      if (!nilai) return false
      const bagian = nilai.split(':').map(Number)
      return (bagian[0] * 60 + bagian[1]) > batas
    }
    if (sah(nilaiLama)) {
      waktuSelesai.value = nilaiLama
    } else {
      let menitAwal = Math.ceil((batas + 1) / 30) * 30
      if (menitAwal > 23 * 60 + 30) {
        /* Mulai di 23:30 — selesai otomatis dipindah ke hari berikutnya. */
        const lanjut = new Date(mulai)
        lanjut.setDate(lanjut.getDate() + 1)
        setNilai('endDate', lapTanggalISO(lanjut))
        setNilai('endTime', '00:30')
        lapBangunSelesai()
        return
      }
      const cadangan = lapDua(Math.floor(menitAwal / 60)) + ':' + lapDua(menitAwal % 60)
      waktuSelesai.value = cadangan
      if (nilaiLama !== cadangan) setNilai('endTime', cadangan)
    }
    waktuSelesai.onchange = () => {
      setNilai('finishMode', 'scheduled')
      setNilai('endTime', waktuSelesai.value)
      lapPesanLangkah1('')
    }
  }
}

function lapJamTeks(nilai) {
  const bagian = String(nilai || '').split(':')
  return lapDua(Number(bagian[0]) || 0) + ':' + lapDua(Number(bagian[1]) || 0)
}

function bangunPilihanLapangan() {
  /* 1. Jenis pengumuman */
  const jenis = document.querySelector('#lap-jenis')
  if (jenis) {
    jenis.replaceChildren()
    const pilihJenis = form.elements.type
    for (const opsi of [...pilihJenis.options]) {
      jenis.append(lapChip(opsi.textContent, opsi.value === pilihJenis.value, () => setNilai('type', opsi.value)))
    }
  }
  /* 2. Penyebab gangguan */
  const penyebab = document.querySelector('#lap-penyebab')
  if (penyebab) {
    penyebab.replaceChildren()
    const pilihPenyebab = form.elements.cause
    const daftar = [...pilihPenyebab.options]
    for (const opsi of daftar.slice(0, 12)) {
      penyebab.append(lapChip(opsi.textContent, opsi.value === pilihPenyebab.value, () => setNilai('cause', opsi.value)))
    }
  }
  /* 3. Mulai pengerjaan */
  const tanggal = document.querySelector('#lap-tanggal')
  if (tanggal) {
    tanggal.replaceChildren()
    const sekarang = new Date()
    const iso = (d) => d.toISOString().slice(0, 10)
    const hari = (tambah) => { const d = new Date(sekarang); d.setDate(d.getDate() + tambah); return iso(d) }
    const aktifTanggal = form.elements.startDate.value
    for (const [label, nilai] of [['Hari ini', hari(0)], ['Besok', hari(1)], ['Lusa', hari(2)]]) {
      tanggal.append(lapChip(label, aktifTanggal === nilai, () => {
        setNilai('startDate', nilai)
        lapPesanLangkah1('')
        lapBangunSelesai()
      }))
    }
  }

  const waktu = document.querySelector('#lap-waktu')
  if (waktu) {
    if (!waktu.options.length) {
      for (let jam = 0; jam < 24; jam++) {
        for (const menit of ['00', '30']) {
          const nilai = String(jam).padStart(2, '0') + ':' + menit
          waktu.add(new Option(nilai, nilai))
        }
      }
    }
    if (form.elements.startTime.value) waktu.value = form.elements.startTime.value
    waktu.onchange = () => {
      setNilai('startTime', waktu.value)
      lapPesanLangkah1('')
      lapBangunSelesai()
    }
  }
  /* 4. Selesai pengerjaan: sampai selesai atau tanggal + jam (tidak boleh sebelum mulai) */
  lapBangunSelesai()
  lapPesanLangkah1('')
}

/* Langkah 2: imbauan */
function lapTampilkanImbauan() {
  const teks = document.querySelector('#lap-imbauan')
  const kotak = document.querySelector('#lap-imbauan-form')
  const judul = document.querySelector('#lap-imbauan-judul')
  const sunting = document.querySelector('#lap-imbauan-edit')
  const judulIsi = form.elements.adviceTitle.value || 'IMBAUAN PELANGGAN'
  const isi = form.elements.advice.value || 'Belum ada imbauan.'
  if (teks) {
    teks.textContent = judulIsi + '\n' + isi
    teks.hidden = false
  }
  if (kotak) kotak.hidden = true
  if (judul) judul.value = form.elements.adviceTitle.value
  if (sunting) sunting.value = form.elements.advice.value
}

/* Langkah 3: media pengerjaan */
function lapPerbaruiMedia() {
  const jumlah = Number(form.elements.photoLayout.value) || 0
  lapJumlahMedia = jumlah
  for (const tombol of document.querySelectorAll('#lap-jumlah-media .lap-chip')) {
    tombol.setAttribute('aria-pressed', String(Number(tombol.dataset.media) === jumlah))
  }
  lapHalamanTemplate = 0
  for (const nomor of [1, 2]) {
    const slot = document.querySelector('#lap-slot-' + nomor)
    if (slot) slot.hidden = nomor > jumlah
    const isi = photos[nomor - 1]
    const nama = document.querySelector('#lap-nama-' + nomor)
    const terima = document.querySelector('#lap-terima-' + nomor)
    const thumb = document.querySelector('#lap-thumb-' + nomor)
    const kamera = document.querySelector('#lap-kamera-' + nomor)
    const galeri = document.querySelector('#lap-galeri-' + nomor)
    const video = Boolean(isi && (adalahVideo(isi) || isi.tagName === 'VIDEO'))
    if (nama) {
      nama.textContent = isi
        ? (namaMediaLap[nomor - 1] || (video ? 'Video siap dipakai' : 'Foto siap dipakai'))
        : 'Belum ada media'
    }
    if (terima) {
      terima.hidden = !isi
      terima.textContent = video ? '✓ Video sudah diterima' : '✓ Foto sudah diterima'
    }
    if (thumb) {
      thumb.replaceChildren()
      if (isi) {
        if (video) {
          const pratinjau = document.createElement('video')
          /* Item video disimpan sebagai objek {video, url, nama}, bukan elemen
             <video> langsung — alamatnya ada di url / video.src. */
          pratinjau.src = adalahVideo(isi) ? (isi.url || isi.video?.src || '') : isi.src
          pratinjau.muted = true
          pratinjau.playsInline = true
          pratinjau.setAttribute('playsinline', '')
          pratinjau.preload = 'metadata'
          thumb.append(pratinjau)
        } else {
          const gambar = document.createElement('img')
          gambar.src = isi.src
          gambar.alt = 'Pratinjau media ' + nomor
          thumb.append(gambar)
        }
      } else {
        thumb.textContent = '🖼'
      }
      thumb.hidden = !isi
    }
    if (slot) slot.classList.toggle('terisi', Boolean(isi))
    if (kamera) kamera.textContent = isi ? '📷 Ganti foto / rekam ulang' : '📷 Rekam / foto di lokasi'
    if (galeri) galeri.textContent = isi ? 'Ganti dari galeri' : 'Pilih dari galeri'
  }
}

/* Progres nyata 0–100% pada animasi gelombang mode lapangan. */
function lapProgres(pesan, bagian) {
  const teks = document.querySelector('#lap-gelombang-teks')
  const isi = document.querySelector('#lap-progres-isi')
  const angka = document.querySelector('#lap-progres-angka')
  if (teks && pesan) teks.textContent = pesan
  const persen = Math.max(0, Math.min(100, Math.round((Number(bagian) || 0) * 100)))
  if (isi) isi.style.width = persen + '%'
  if (angka) angka.textContent = persen + '%'
}

function lapPesan(pesan) {
  if (!lapPeringatan) return
  lapPeringatan.textContent = pesan
  lapPeringatan.hidden = !pesan
}

async function lapUnggah(file, slot) {
  if (!file) return
  if (lapGelombang) {
    lapGelombang.hidden = false
    lapProgres('Memproses ' + (file.type.startsWith('video') ? 'video' : 'foto') + '…', 0)
  }
  lapPesan('')
  try {
    const berkasVideo = TIPE_VIDEO.includes(file.type) || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)
    const lapor = (pesan, bagian) => {
      lapProgres(pesan, bagian)
    }
    const saatTahap = tahap => {
      if (!lapGelombang) return
      lapGelombang.hidden = tahap === 'potong' || tahap === 'audio'
      if (tahap === 'muat' || tahap === 'susun') lapProgres('', 0)
    }
    const media = berkasVideo ? await siapkanVideo(file, lapor, saatTahap) : await loadImageFile(file)
    lepasVideo(photos[slot - 1])
    photos[slot - 1] = media
    namaMediaLap[slot - 1] = file.name
    if (removePhotos[slot - 1]) removePhotos[slot - 1].hidden = false
    mediaStatus.textContent = 'Media ' + slot + ' ditambahkan dari mode lapangan.'
    render()
    if (typeof perbaruiKontrolVideo === 'function') perbaruiKontrolVideo()
  } catch (error) {
    lapPesan(error.message)
  } finally {
    if (lapGelombang) lapGelombang.hidden = true
    lapPerbaruiMedia()
  }
}

/* Langkah 4: deretan tatanan tersimpan sesuai jumlah media (0 / 1 / 2), 7 per halaman + > */
function daftarTatananLapangan() {
  const media = Number(form.elements.photoLayout.value) || 0
  const ukuran = posterSize
  const cocokMedia = savedLayouts.filter(item => Number(item.photos || 0) === media)
  /* Hanya tatanan dengan ukuran yang sedang dipakai (Potrait / Persegi / Story).
     Tatanan lama yang belum menyimpan ukuran dipakai sebagai cadangan. */
  const ketat = cocokMedia.filter(item => item.size === ukuran)
  const tanpaUkuran = cocokMedia.filter(item => !item.size)
  const daftar = ketat.length ? ketat : tanpaUkuran
  return { daftar, semua: false }
}


/* ---------- Banner di popup media mode lapangan ---------- */
let lapBannerKategori = 'animasi'

function bangunBannerLapangan() {
  const pilih = document.querySelector('#lap-banner-pilih')
  const daftar = document.querySelector('#lap-banner-daftar')
  const info = document.querySelector('#lap-banner-info')
  const thumb = document.querySelector('#lap-banner-thumb')
  if (!pilih || !daftar) return
  for (const tombol of pilih.querySelectorAll('[data-banner]')) {
    const aktif = tombol.dataset.banner === lapBannerKategori
    tombol.setAttribute('aria-pressed', String(aktif))
    tombol.classList.toggle('aktif', aktif)
  }
  daftar.hidden = false
  daftar.replaceChildren()
  const mauFoto = lapBannerKategori === 'foto'
  for (const [id, backdrop] of Object.entries(backdrops)) {
    const foto = backdrop.kind === 'foto'
    if (mauFoto !== foto) continue
    const tile = document.createElement('button')
    tile.type = 'button'
    tile.className = 'lap-banner-tile'
    tile.title = backdrop.name
    tile.setAttribute('aria-pressed', String(id === template))
    tile.setAttribute('aria-label', 'Pakai banner ' + backdrop.name)
    if (backdrop.art) {
      const gambar = document.createElement('img')
      gambar.src = backdrop.art
      gambar.alt = ''
      gambar.addEventListener('error', () => gambar.remove())
      tile.append(gambar)
    } else {
      const warna = document.createElement('span')
      warna.style.cssText = 'display:block;width:100%;height:100%;background:linear-gradient(135deg,' +
        (backdrop.colors && backdrop.colors[0] || '#0b2c4d') + ',' +
        (backdrop.colors && backdrop.colors[1] || '#0f8ac1') + ')'
      tile.append(warna)
    }
    tile.addEventListener('click', () => {
      selectBuiltin(id)
      bangunBannerLapangan()
    })
    daftar.append(tile)
  }
  if (!daftar.children.length) {
    const kosong = document.createElement('span')
    kosong.className = 'lap-kosong'
    kosong.textContent = mauFoto ? 'Belum ada banner foto — pakai Upload Banner.' : 'Belum ada banner animasi.'
    daftar.append(kosong)
  }
  const aktif = backdrops[template]
  if (info) info.textContent = 'Banner: ' + (aktif ? aktif.name : '—')
  if (thumb) {
    thumb.replaceChildren()
    if (aktif && aktif.art) {
      const gambar = document.createElement('img')
      gambar.src = aktif.art
      gambar.alt = ''
      thumb.append(gambar)
      thumb.hidden = false
    } else {
      thumb.hidden = true
    }
  }
}




/* ---------- Cubit (pinch) & geser banner langsung pada poster (mode lapangan) ---------- */
const panggungSentuh = document.querySelector('#poster-wrap')
let sentuhBanner = null

function jarakSentuh(a, b) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}

function sentuhBannerAktif() {
  return modeLapangan && lapLangkah === 6
}

panggungSentuh?.addEventListener('touchstart', event => {
  if (!sentuhBannerAktif()) return
  if (event.touches.length >= 2) {
    sentuhBanner = {
      jenis: 'cubit',
      jarak: jarakSentuh(event.touches[0], event.touches[1]),
      zoom: zoomBannerAktif()
    }
  } else if (event.touches.length === 1) {
    sentuhBanner = {
      jenis: 'geser',
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
      awal: panBannerAktif() || { x: 0, y: 0 }
    }
  }
}, { passive: true })

panggungSentuh?.addEventListener('touchmove', event => {
  if (!sentuhBannerAktif() || !sentuhBanner) return
  if (event.touches.length >= 2 && sentuhBanner.jenis === 'cubit') {
    event.preventDefault()
    const faktor = jarakSentuh(event.touches[0], event.touches[1]) / Math.max(1, sentuhBanner.jarak)
    aturZoomBanner(Math.round(sentuhBanner.zoom * faktor * 100))
    return
  }
  if (event.touches.length === 1 && sentuhBanner.jenis === 'geser') {
    event.preventDefault()
    const kotak = canvas.getBoundingClientRect()
    const perPiksel = canvas.width / Math.max(1, kotak.width) / posterScale
    geserBanner(
      sentuhBanner.awal.x + (event.touches[0].clientX - sentuhBanner.x) * perPiksel,
      sentuhBanner.awal.y + (event.touches[0].clientY - sentuhBanner.y) * perPiksel)
  }
}, { passive: false })

for (const jenis of ['touchend', 'touchcancel']) {
  panggungSentuh?.addEventListener(jenis, event => {
    if (!event.touches || event.touches.length === 0) sentuhBanner = null
    else if (event.touches.length === 1 && sentuhBanner && sentuhBanner.jenis === 'cubit') {
      /* Satu jari tersisa: lanjutkan sebagai geser dari posisi sekarang. */
      sentuhBanner = {
        jenis: 'geser',
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
        awal: panBannerAktif() || { x: 0, y: 0 }
      }
    }
  })
}

for (const tombol of document.querySelectorAll('#lap-banner-pilih [data-banner]')) {
  tombol.addEventListener('click', () => {
    const jenis = tombol.dataset.banner
    if (jenis === 'upload') {
      document.querySelector('#upload-banner-photo')?.click()
      return
    }
    lapBannerKategori = jenis
    bangunBannerLapangan()
  })
}

function bangunTemplateLapangan() {
  if (!lapTemplateEl) return
  lapTemplateEl.replaceChildren()
  const media = Number(form.elements.photoLayout.value) || 0
  const pilihan = daftarTatananLapangan()
  const daftar = pilihan.daftar
  const label = document.querySelector('#lap-bar-label')
  if (label) {
    const dasar = (labelUkuran[posterSize] || 'Poster') + ' · ' +
      (media ? media + ' media' : 'tanpa media')
    label.textContent = 'Tatanan tersimpan · ' + dasar
  }
  if (!daftar.length) {
    /* Jangan tampilkan paragraf panjang yang menutupi layar; cukup penanda kecil. */
    const kosong = document.createElement('span')
    kosong.className = 'lap-kosong'
    kosong.textContent = 'Belum ada tatanan ' + (labelUkuran[posterSize] || '') +
      (media ? ' ' + media + ' media' : '')
    lapTemplateEl.append(kosong)
    return
  }
  const mulai = lapHalamanTemplate * 7
  const potong = daftar.slice(mulai, mulai + 7)
  if (lapHalamanTemplate > 0) {
    const mundur = document.createElement('button')
    mundur.type = 'button'
    mundur.className = 'lap-nav'
    mundur.textContent = '‹'
    mundur.setAttribute('aria-label', 'Tatanan sebelumnya')
    mundur.addEventListener('click', () => { lapHalamanTemplate = Math.max(0, lapHalamanTemplate - 1); bangunTemplateLapangan() })
    lapTemplateEl.append(mundur)
  }
  potong.forEach((item, index) => {
    const tombol = document.createElement('button')
    tombol.type = 'button'
    tombol.textContent = String(mulai + index + 1)
    tombol.title = item.name || 'Tatanan'
    tombol.setAttribute('aria-pressed', String(item.id === tatananAktifId))
    tombol.addEventListener('click', async () => {
      await pakaiTatanan(item.id)
      setTimeout(bangunTemplateLapangan, 80)
    })
    lapTemplateEl.append(tombol)
  })
  if (mulai + 7 < daftar.length) {
    const maju = document.createElement('button')
    maju.type = 'button'
    maju.className = 'lap-nav'
    maju.textContent = '›'
    maju.setAttribute('aria-label', 'Tatanan berikutnya')
    maju.addEventListener('click', () => { lapHalamanTemplate += 1; bangunTemplateLapangan() })
    lapTemplateEl.append(maju)
  }
}

function aturModeLapangan(aktif) {
  modeLapangan = aktif
  document.body.classList.toggle('mode-lapangan', aktif)
  if (lapanganEl) lapanganEl.hidden = !aktif
  if (lapBarEl) lapBarEl.hidden = !(aktif && lapLangkah === 4)
  if (modeFieldBtn) {
    modeFieldBtn.textContent = aktif ? '🖥' : '📱'
    modeFieldBtn.title = aktif ? 'Kembali ke tampilan desktop' : 'Mode lapangan (mobile)'
    modeFieldBtn.setAttribute('aria-pressed', String(aktif))
  }
  try { localStorage.setItem('kabar-air-mode-lapangan', String(aktif)) } catch {}
  if (aktif) {
    bangunPilihanLapangan()
    lapTampilkan(1)
    render()
  } else {
    lapPindahPoster(false)
  }
}

/* Alamat tetap memisahkan halaman: /mob = mode lapangan, /deks = editor desktop.
   Tombol mode di header berpindah alamat, bukan sekadar menumpuk state. */
function jalurModeLapangan() { return /^\/mob(\/|$)/.test(location.pathname) }
function jalurModeDekstop() { return /^\/deks(\/|$)/.test(location.pathname) }

modeFieldBtn?.addEventListener('click', () => {
  if (jalurModeLapangan()) { location.href = '/deks'; return }
  if (jalurModeDekstop()) { location.href = '/mob'; return }
  aturModeLapangan(!modeLapangan)
})

document.querySelector('#lap-lanjut-1')?.addEventListener('click', () => {
  if (!form.elements.startDate.value || !form.elements.startTime.value) {
    lapPesanLangkah1('Lengkapi tanggal dan jam mulai pengerjaan dulu.')
    return
  }
  const mulai = lapMulaiWaktu()
  if (form.elements.finishMode.value !== 'until') {
    if (!form.elements.endDate.value || !form.elements.endTime.value) {
      lapPesanLangkah1('Lengkapi tanggal dan jam selesai pengerjaan.')
      return
    }
    const selesai = lapSelesaiWaktu()
    if (!selesai || !mulai) {
      lapPesanLangkah1('Tanggal/jam pengerjaan belum sah. Periksa kembali.')
      return
    }
    if (selesai.getTime() <= mulai.getTime()) {
      lapPesanLangkah1('Selesai pengerjaan harus setelah mulai pengerjaan (' +
        lapJamTeks(form.elements.startTime.value) + '). Pilih tanggal/jam selesai yang lebih akhir.')
      return
    }
  }
  lapPesanLangkah1('')
  lapTampilkanImbauan()
  lapTampilkan(2)
})

document.querySelector('#lap-kembali-2')?.addEventListener('click', () => lapTampilkan(1))

document.querySelector('#lap-edit-imbauan')?.addEventListener('click', () => {
  const teks = document.querySelector('#lap-imbauan')
  const kotak = document.querySelector('#lap-imbauan-form')
  const judul = document.querySelector('#lap-imbauan-judul')
  const sunting = document.querySelector('#lap-imbauan-edit')
  const tombolEdit = document.querySelector('#lap-edit-imbauan')
  if (!kotak || !sunting) return
  const terbuka = !kotak.hidden
  if (terbuka) {
    /* Simpan: judul dan isi imbauan sekaligus. */
    setNilai('adviceTitle', judul ? judul.value : '')
    setNilai('advice', sunting.value)
    lapTampilkanImbauan()
    if (tombolEdit) tombolEdit.textContent = 'Edit'
    return
  }
  if (judul) judul.value = form.elements.adviceTitle.value
  sunting.value = form.elements.advice.value
  kotak.hidden = false
  if (teks) teks.hidden = true
  if (tombolEdit) tombolEdit.textContent = 'Simpan'
  if (judul) judul.focus()
})

document.querySelector('#lap-lanjut-2')?.addEventListener('click', () => {
  const kotak = document.querySelector('#lap-imbauan-form')
  const sunting = document.querySelector('#lap-imbauan-edit')
  const judul = document.querySelector('#lap-imbauan-judul')
  if (kotak && !kotak.hidden) {
    setNilai('adviceTitle', judul ? judul.value : '')
    setNilai('advice', sunting ? sunting.value : '')
  }
  lapPerbaruiMedia()
  lapPesan('')
  lapLanjutSekali = false
  lapTampilkan(6)
})

document.querySelector('#lap-kembali-3')?.addEventListener('click', () => lapTampilkan(6))

document.querySelector('#lap-lanjut-6')?.addEventListener('click', () => lapTampilkan(3))
document.querySelector('#lap-kembali-6')?.addEventListener('click', () => lapTampilkan(2))

for (const tombol of document.querySelectorAll('#lap-jumlah-media .lap-chip')) {
  tombol.addEventListener('click', () => {
    setNilai('photoLayout', tombol.dataset.media)
    lapPerbaruiMedia()
    lapPesan('')
    lapLanjutSekali = false
  })
}

for (const tombol of document.querySelectorAll('.lap-slot [data-slot]')) {
  tombol.addEventListener('click', () => {
    lapSlotAktif = Number(tombol.dataset.slot)
    if (!lapFileInput) return
    if (tombol.dataset.kamera === '1') lapFileInput.setAttribute('capture', 'environment')
    else lapFileInput.removeAttribute('capture')
    lapFileInput.value = ''
    lapFileInput.click()
  })
}

lapFileInput?.addEventListener('change', () => {
  const file = lapFileInput.files?.[0]
  if (file && lapSlotAktif) lapUnggah(file, lapSlotAktif)
})

document.querySelector('#lap-lanjut-3')?.addEventListener('click', () => {
  const jumlah = Number(form.elements.photoLayout.value) || 0
  if (jumlah) {
    const kosong = [1, 2].slice(0, jumlah).filter(nomor => !photos[nomor - 1])
    if (kosong.length) {
      /* Jangan biarkan lanjut: kolom media di poster akan kosong. */
      lapPesan('Media ' + kosong.join(' dan ') + ' belum diisi. Unggah/rekam dulu, ' +
        'atau pilih "Tidak ada Media".')
      return
    }
  }
  lapPesan('')
  lapBangunUkuran()
  lapTampilkan(5)
})

/* ---- Popup Ukuran Desain (Potrait / Persegi / Story) + Finish ---- */
function lapBangunUkuran() {
  for (const tombol of document.querySelectorAll('#lap-ukuran [data-ukuran]')) {
    const ukuran = tombol.dataset.ukuran
    tombol.setAttribute('aria-pressed', String(ukuran === posterSize))
    const preset = sizePresets[ukuran]
    const ket = tombol.querySelector('em')
    if (ket && preset) {
      const tinggi = preset.height === undefined ? 'otomatis' : preset.height + ' px'
      ket.textContent = (preset.width || 1080) + ' × ' + tinggi
    }
  }
}

for (const tombol of document.querySelectorAll('#lap-ukuran [data-ukuran]')) {
  tombol.addEventListener('click', () => {
    setPosterSize(tombol.dataset.ukuran)
    lapBangunUkuran()
    render()
    save()
  })
}

document.querySelector('#lap-kembali-ukuran')?.addEventListener('click', () => lapTampilkan(3))

document.querySelector('#lap-finish')?.addEventListener('click', () => {
  lapTampilkan(4)
})

document.querySelector('#lap-ubah-data')?.addEventListener('click', () => {
  bangunPilihanLapangan()
  lapTampilkan(1)
})

document.querySelector('#lap-unduh')?.addEventListener('click', () => {
  document.querySelector('#download')?.click()
})


if (jalurModeLapangan()) aturModeLapangan(true)
else if (jalurModeDekstop()) aturModeLapangan(false)
else if (modeLapangan) aturModeLapangan(true)

/* ---------- Sinkron tatanan otomatis tiap 5 detik ---------- */
sinkronTatanan()
setInterval(() => {
  if (!document.hidden) sinkronTatanan()
}, 5000)
