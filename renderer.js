/* =====================================================================
   renderer.js  —  UYGULAMANIN BEYNİ

   JavaScript "ne olsun?" sorusunu cevaplar: tıklayınca, yazınca,
   süre dolunca ne yapılacağı burada yazılır.

   TEK FİKİR: Bu uygulamanın her özelliği aynı 3 adımla çalışır.
       1) VERİYİ DEĞİŞTİR   (örn. yeni görevi listeye ekle)
       2) KAYDET            (bilgisayara yaz, kapatınca kaybolmasın)
       3) EKRANI YENİDEN ÇİZ (renderAll)
   Ekrandaki öğeleri tek tek düzeltmeyiz; veri değişince ekranı
   verinin son hâline göre baştan çizeriz. Böylece ekran ile veri
   asla birbirinden kopmaz.

   BÖLÜMLER
     1) Kolay ayarlar              9) Pomodoro
     2) Küçük yardımcılar         10) Takvim
     3) Veri (hafıza)             11) Alışkanlıklar
     4) Sekmeler ve tema          12) Kutlama animasyonu
     5) Üst kısım                 13) Tıklama sesi
     6) Kategoriler               14) Ayarlar sekmesi
     7) Görevler                  15) Hepsini çiz ve başlat
     8) Tekrar eden görevler
   ===================================================================== */


/* =====================================================================
   1) KOLAY AYARLAR
   ---------------------------------------------------------------------
   Kod bilmeden değiştirebileceğin şeyler burada.
   ===================================================================== */

const LOCALE = 'en-US'              // tarih dili. Türkçe için 'tr-TR' yaz
const SOUND_FILE = 'cute.mp3'       // tıklama sesi dosyası (index.html ile aynı klasörde)
const CONFETTI_COUNT = 60           // kutlamada kaç konfeti düşsün
const CONFETTI_COLORS = ['#e5607f', '#b8c45a', '#5b9bd5', '#f0a04b', '#a67bd1', '#ffd93d']

// İlk açılıştaki kategoriler. Ayarlar sekmesinden yenisini ekleyebilirsin.
const DEFAULT_CATEGORIES = {
  school:   { label: 'School',   color: '#5b9bd5' },
  home:     { label: 'Home',     color: '#f0a04b' },
  personal: { label: 'Personal', color: '#a67bd1' }
}

// JavaScript haftanın günlerini Pazar = 0, Pazartesi = 1 ... diye numaralar
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']


/* =====================================================================
   2) KÜÇÜK YARDIMCILAR
   ---------------------------------------------------------------------
   Aşağıda sık sık kullanacağımız küçük araçlar.
   ===================================================================== */

// $('list') yazınca HTML'deki id="list" olan öğeyi bulur (kısayol)
const $ = id => document.getElementById(id)

// KAYDETME: localStorage, uygulamanın bilgisayardaki küçük not defteridir.
// Kapatıp açsan da kalır, ama sadece yazı saklar. Bu yüzden listeleri
// JSON.stringify ile yazıya çeviririz, okurken JSON.parse ile geri döndürürüz.
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)   // kayıt yoksa yedek değeri ver
  } catch {
    return fallback                                    // kayıt bozuksa yedek değeri ver
  }
}

// 5 -> "05"  (saat ve tarihlerde iki haneli yazmak için)
const pad = n => String(n).padStart(2, '0')

// Tarihi "2026-11-22" gibi bir yazıya çevirir.
// Görevlerin tarihini, takvimi, alışkanlıkları hep bu yazıyla takip ederiz.
// (JavaScript'te aylar 0'dan başlar, o yüzden ay için +1 ekliyoruz.)
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Tersi: "2026-11-22" yazısını tarihe çevirir
function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const todayKey = () => keyOf(new Date())

// Her görev/kural için benzersiz bir numara üretir
const newId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000)

// Küçük bir buton üretir (görev satırlarındaki 🍅 📅 × butonları için)
function makeButton(className, text, title, onClick) {
  const btn = document.createElement('button')
  btn.className = className
  btn.textContent = text
  if (title) btn.title = title
  btn.addEventListener('click', onClick)
  return btn
}

// Kategori etiketi (chip) üretir. color verilmezse pembe olur.
function makeChip(label, color, active, onClick) {
  const chip = document.createElement('button')
  chip.className = 'chip' + (active ? ' active' : '')
  chip.textContent = label
  if (color) chip.style.setProperty('--c', color)   // CSS'teki var(--c) bunu okur
  chip.addEventListener('click', onClick)
  return chip
}


/* =====================================================================
   3) VERİ (HAFIZA)
   ---------------------------------------------------------------------
   Uygulamanın bildiği her şey bu değişkenlerde durur.
   Kayıtlı veri varsa oradan okunur, yoksa boş başlar.
   ===================================================================== */

// Kategoriler: { school: { label: 'School', color: '#5b9bd5' }, ... }
let CATEGORIES = load('categories', DEFAULT_CATEGORIES)
const firstCat = () => Object.keys(CATEGORIES)[0]

// Görevler: her görev şöyle bir kayıttır:
//   { id, text: 'grocery', done: false, date: '2026-11-22', cat: 'home', ruleId: null }
// ruleId: tekrar eden bir görevden üretildiyse o kuralın numarası, değilse null.
let tasks = load('tasks', []).map(t => ({
  id: t.id ?? newId(),
  text: t.text,
  done: !!t.done,                                 // !! = true/false'a çevir
  date: t.date ?? todayKey(),                     // eski kayıtlarda tarih yoksa bugün
  cat: CATEGORIES[t.cat] ? t.cat : firstCat(),    // geçersiz kategori varsa ilkini ver
  ruleId: t.ruleId ?? null
}))

// Tekrar eden görev kuralları: { id, text, cat, repeat: 'daily' ya da 0-6, start, skip: [] }
let repeats = load('repeats', []).map(r => ({ ...r, skip: r.skip ?? [] }))

// Alışkanlıklar: { id, name, log: { '2026-11-22': true } }
let habits = load('habits', [])

// Gün başına biten pomodoro sayısı: { '2026-11-22': 3 }
let pomoLog = load('pomoLog', {})

// Tema: 'pastel' ya da 'dark'
let theme = load('theme', 'pastel')

// Ayarlar: kayıtlı olanlar varsayılanların üstüne yazılır (... = "yay")
let settings = { focusMin: 25, breakMin: 5, sound: true, ...load('settings', {}) }

// O an ekranda gösterilen şeyler (bunlar kaydedilmez)
let selected = todayKey()                              // seçili gün
let calMonth = new Date(); calMonth.setDate(1)         // takvimde gösterilen ay
let currentCat = firstCat()                            // yeni görev için seçili kategori
let activeFilter = 'all'                               // listede hangi kategori gösteriliyor
let dragId = null                                      // sürüklenen görevin numarası
let celebrateTimer = null

// Kaydetme kısayolları
const persistTasks = () => save('tasks', tasks)
const persistRepeats = () => save('repeats', repeats)
const persistHabits = () => save('habits', habits)


/* =====================================================================
   4) SEKMELER VE TEMA
   ===================================================================== */

// Sekme değiştirir: istenen sekmeye "active" sınıfı ekler, diğerlerinden çıkarır.
// (CSS, "active" olmayan sekmeleri gizliyor.)
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(section =>
    section.classList.toggle('active', section.id === 'tab-' + name))
  document.querySelectorAll('.tabs button').forEach(btn =>
    btn.classList.toggle('active', btn.dataset.tab === name))
}
document.querySelectorAll('.tabs button').forEach(btn =>
  btn.addEventListener('click', () => switchTab(btn.dataset.tab)))

// Temayı uygular. body'ye data-theme yazınca CSS'teki karanlık renkler devreye girer.
function applyTheme() {
  document.body.dataset.theme = theme
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙'
}
$('themeBtn').addEventListener('click', () => {
  theme = theme === 'dark' ? 'pastel' : 'dark'
  save('theme', theme)
  applyTheme()
})


/* =====================================================================
   5) ÜST KISIM  (tarih kartı + ilerleme çubuğu)
   ===================================================================== */

function renderHeader() {
  // Tarih kartı seçili günü gösterir
  const d = fromKey(selected)
  $('weekday').textContent = d.toLocaleDateString(LOCALE, { weekday: 'long' })
  $('day').textContent = d.getDate()
  $('month').textContent = d.toLocaleDateString(LOCALE, { month: 'long' })

  // İlerleme: seçili günün görevlerinden kaçı bitti?
  const dayTasks = tasks.filter(t => t.date === selected)
  const done = dayTasks.filter(t => t.done).length
  $('count').textContent = `${done} / ${dayTasks.length} tasks done`
  $('fill').style.width = dayTasks.length ? (done / dayTasks.length) * 100 + '%' : '0%'
}

// Tarih kartına tıklayınca bugüne dön
$('dateCard').addEventListener('click', () => {
  selected = todayKey()
  calMonth = new Date(); calMonth.setDate(1)
  renderAll()
})


/* =====================================================================
   6) KATEGORİLER
   ===================================================================== */

// Görev eklerken kullanılan etiketler + listeyi süzen etiketler
function renderChips() {
  const picker = $('catPicker')
  const filter = $('catFilter')
  picker.innerHTML = ''     // önce eskileri temizle
  filter.innerHTML = ''

  // Object.entries: { school: {...}, home: {...} } -> [['school', {...}], ['home', {...}]]
  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    picker.appendChild(makeChip(cat.label, cat.color, key === currentCat, () => {
      currentCat = key
      renderChips()
    }))
  })

  filter.appendChild(makeChip('All', null, activeFilter === 'all', () => {
    activeFilter = 'all'
    renderAll()
  }))
  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    filter.appendChild(makeChip(cat.label, cat.color, key === activeFilter, () => {
      activeFilter = key
      renderAll()
    }))
  })
}

// Kategori başına ilerleme çubukları: "School 2/4", "Home 1/1" ...
function renderCatProgress() {
  const box = $('catProgress')
  box.innerHTML = ''
  const dayTasks = tasks.filter(t => t.date === selected)

  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const mine = dayTasks.filter(t => t.cat === key)
    if (mine.length === 0) return        // bu kategoride görev yoksa satırı atla
    const done = mine.filter(t => t.done).length

    const row = document.createElement('div')
    row.className = 'cp-row'

    const name = document.createElement('span')
    name.className = 'cp-name'
    name.textContent = cat.label

    const bar = document.createElement('div')
    bar.className = 'cp-bar'
    const fill = document.createElement('div')
    fill.className = 'cp-fill'
    fill.style.width = (done / mine.length) * 100 + '%'
    fill.style.background = cat.color
    bar.appendChild(fill)

    const count = document.createElement('span')
    count.textContent = `${done}/${mine.length}`

    row.append(name, bar, count)
    box.appendChild(row)
  })
}


/* =====================================================================
   7) GÖREVLER
   ===================================================================== */

// Seçili günün görevlerini listeye çizer
function renderTasks() {
  const list = $('list')
  list.innerHTML = ''     // önce listeyi boşalt, sonra baştan çiz

  // Sadece seçili günün ve seçili filtrenin görevleri
  const visible = tasks.filter(t =>
    t.date === selected && (activeFilter === 'all' || t.cat === activeFilter))

  visible.forEach(task => {
    const li = document.createElement('li')
    li.className = 'task' + (task.done ? ' done' : '')
    makeDraggable(li, task)

    // 1) Tamamlandı kutucuğu
    const check = document.createElement('input')
    check.type = 'checkbox'
    check.checked = task.done
    check.addEventListener('change', () => {
      task.done = check.checked          // veriyi değiştir
      persistTasks()                     // kaydet
      renderAll()                        // ekranı çiz
      if (task.done && allDoneOn(task.date)) celebrate()   // hepsi bittiyse kutla
    })

    // 2) Kategori etiketi (tıklayınca sıradaki kategoriye geçer)
    const cat = CATEGORIES[task.cat]
    const badge = document.createElement('small')
    badge.className = 'badge'
    badge.textContent = cat.label
    badge.style.background = cat.color
    badge.title = 'Click to change category'
    badge.addEventListener('click', () => {
      const keys = Object.keys(CATEGORIES)
      // sıradakine geç; sona gelince % işlemi başa döndürür
      task.cat = keys[(keys.indexOf(task.cat) + 1) % keys.length]
      persistTasks()
      renderAll()
    })

    // 3) Görev yazısı (tekrar eden görevlerin başında 🔁 olur)
    const text = document.createElement('span')
    text.textContent = (task.ruleId ? '🔁 ' : '') + task.text

    // 4) 🍅 Bu görev için pomodoro başlat
    const pomoBtn = makeButton('small', '🍅', 'Focus on this task', () => {
      pomo.taskId = task.id
      if (!pomo.running) startPomo()
      renderPomo()
    })

    // 5) 📅 Başka güne taşı (gizli bir tarih kutusunu açar)
    const dateInput = document.createElement('input')
    dateInput.type = 'date'
    dateInput.className = 'hidden-date'
    dateInput.value = task.date
    dateInput.addEventListener('change', () => {
      if (!dateInput.value) return
      skipDate(task)                     // tekrar eden görevse eski günü "atla" listesine yaz
      task.date = dateInput.value
      persistTasks()
      renderAll()
    })
    const dateBtn = makeButton('small', '📅', 'Move to another day', () => {
      if (dateInput.showPicker) dateInput.showPicker()
      else dateInput.click()
    })

    // 6) × Sil
    const del = makeButton('delete', '×', '', () => {
      skipDate(task)                     // tekrar eden görevse bu gün geri gelmesin
      tasks = tasks.filter(t => t.id !== task.id)   // "bu numara dışındakileri tut"
      if (pomo.taskId === task.id) pomo.taskId = null
      persistTasks()
      renderAll()
    })

    li.append(check, badge, text, pomoBtn, dateBtn, dateInput, del)
    list.appendChild(li)
  })
}

// Sürükle-bırak ile sıralama. Dört olay birlikte çalışır:
//   dragstart: tutmaya başladım   dragover: bir kartın üstündeyim
//   drop: bıraktım                dragend: sürükleme bitti
function makeDraggable(li, task) {
  li.draggable = true

  li.addEventListener('dragstart', () => {
    dragId = task.id                     // hangi görevi tuttuğumu hatırla
    li.classList.add('dragging')
  })
  li.addEventListener('dragend', () => {
    dragId = null
    li.classList.remove('dragging')
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'))
  })
  li.addEventListener('dragover', e => {
    e.preventDefault()                   // bunu yazmazsak tarayıcı bırakmaya izin vermez
    li.classList.add('drag-over')
  })
  li.addEventListener('dragleave', () => li.classList.remove('drag-over'))
  li.addEventListener('drop', e => {
    e.preventDefault()
    li.classList.remove('drag-over')
    if (dragId === null || dragId === task.id) return

    const from = tasks.findIndex(t => t.id === dragId)   // tuttuğum kaçıncı sırada
    const to = tasks.findIndex(t => t.id === task.id)    // bıraktığım yer kaçıncı
    const [moved] = tasks.splice(from, 1)                // listeden çıkar
    tasks.splice(to, 0, moved)                           // yeni yerine koy
    persistTasks()
    renderTasks()
  })
}

// Yeni görev ekler (tekrar seçiliyse görev yerine bir "kural" kaydeder)
function addTask() {
  const value = $('taskInput').value.trim()    // trim: baş/sondaki boşlukları sil
  if (!value) return                           // boşsa hiçbir şey yapma
  const repeat = $('repeatSelect').value       // 'none', 'daily' ya da '0'...'6'

  if (repeat === 'none') {
    tasks.push({ id: newId(), text: value, done: false, date: selected, cat: currentCat, ruleId: null })
    persistTasks()
  } else {
    repeats.push({
      id: newId(),
      text: value,
      cat: currentCat,
      repeat: repeat === 'daily' ? 'daily' : Number(repeat),
      start: selected,         // kural bu günden itibaren geçerli
      skip: []                 // silinen / taşınan günler
    })
    persistRepeats()
  }

  $('taskInput').value = ''
  $('repeatSelect').value = 'none'
  renderAll()
}
$('addBtn').addEventListener('click', addTask)
$('taskInput').addEventListener('keydown', e => { if (e.key === 'Enter') addTask() })

// O günün bütün görevleri bitti mi? (en az bir görev olmalı)
function allDoneOn(dateKey) {
  const dayTasks = tasks.filter(t => t.date === dateKey)
  return dayTasks.length > 0 && dayTasks.every(t => t.done)   // every: "hepsi" şartı
}


/* =====================================================================
   8) TEKRAR EDEN GÖREVLER
   ---------------------------------------------------------------------
   "Her gün" ya da "her pazartesi" seçince bir KURAL kaydedilir.
   Bir güne bakıldığında, o günde geçerli kuralların görev kopyaları
   (eksikse) üretilir.
   ===================================================================== */

const describeRepeat = r => r === 'daily' ? 'every day' : `every ${DAY_NAMES[r]}`

// Bu kural verilen günde geçerli mi?
function ruleApplies(rule, key) {
  if (key < rule.start) return false            // başlangıçtan önce üretme
                                                // ("2026-11-22" gibi yazılar alfabetik
                                                //  karşılaştırılınca tarih sırası çıkar)
  if (rule.skip.includes(key)) return false     // silinmiş ya da taşınmış gün
  if (rule.repeat === 'daily') return true
  return fromKey(key).getDay() === rule.repeat  // haftanın günü uyuyor mu
}

// Tekrar eden görevin bir kopyası silinince/taşınınca o günü "atla" listesine yaz.
// Yoksa program "bu günün kopyası yok" deyip hemen yenisini üretirdi.
function skipDate(task) {
  const rule = repeats.find(r => r.id === task.ruleId)
  if (rule && !rule.skip.includes(task.date)) {
    rule.skip.push(task.date)
    persistRepeats()
  }
}

// Verilen gün için eksik kopyaları üretir
function ensureRepeats(dateKey) {
  let changed = false
  repeats.forEach(rule => {
    if (!ruleApplies(rule, dateKey)) return
    if (tasks.some(t => t.ruleId === rule.id && t.date === dateKey)) return   // zaten var
    tasks.push({
      id: newId(), text: rule.text, done: false,
      date: dateKey, cat: rule.cat, ruleId: rule.id
    })
    changed = true
  })
  if (changed) persistTasks()
}


/* =====================================================================
   9) POMODORO
   ---------------------------------------------------------------------
   Odaklan (varsayılan 25 dk) -> mola (5 dk) -> tekrar odaklan.
   ===================================================================== */

// "get seconds()" her okunduğunda ayarlardaki güncel dakikayı saniyeye çevirir
const MODES = {
  focus: { label: 'Focus', get seconds() { return settings.focusMin * 60 } },
  break: { label: 'Break', get seconds() { return settings.breakMin * 60 } }
}

// Sayacın o anki durumu
const pomo = {
  mode: 'focus',              // şu an odak mı mola mı
  left: MODES.focus.seconds,  // kalan saniye
  running: false,             // çalışıyor mu
  timer: null,                // her saniye çalışan zamanlayıcı
  taskId: null                // hangi görev için çalışıyor
}

const fmtTime = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`   // 1500 -> "25:00"

function renderPomo() {
  $('pomoMode').textContent = MODES[pomo.mode].label
  $('pomoTime').textContent = fmtTime(pomo.left)
  $('pomoStart').textContent = pomo.running ? 'Pause' : 'Start'
  $('pomoCount').textContent = `Today: ${pomoLog[todayKey()] || 0} 🍅`

  const task = tasks.find(t => t.id === pomo.taskId)
  $('pomoTask').textContent = task ? `Working on: ${task.text}` : 'No task selected'

  // Pencere başlığında kalan süre görünsün
  document.title = pomo.running ? `${fmtTime(pomo.left)} - To-Do List` : 'To-Do List'
}

// Masaüstü bildirimi gönder (izin yoksa sessizce geç)
function notify(title, body) {
  try { new Notification(title, { body }) } catch {}
}

// Kısa bir bip sesi çıkar (süre bitince)
function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = 880
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
  } catch {}
}

function startPomo() {
  if (pomo.running) return
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()      // bildirim izni iste
  }
  pomo.running = true
  // setInterval: içindeki kodu her 1000 milisaniyede (1 saniye) tekrar çalıştırır
  pomo.timer = setInterval(() => {
    pomo.left--
    if (pomo.left <= 0) finishPomo()
    else renderPomo()
  }, 1000)
  renderPomo()
}

function pausePomo() {
  clearInterval(pomo.timer)              // zamanlayıcıyı durdur
  pomo.running = false
  renderPomo()
}

// Süre dolunca: bildir, say, diğer moda geç
function finishPomo() {
  clearInterval(pomo.timer)
  pomo.running = false
  beep()

  if (pomo.mode === 'focus') {
    pomoLog[todayKey()] = (pomoLog[todayKey()] || 0) + 1
    save('pomoLog', pomoLog)
    notify('🍅 Focus finished!', 'Time for a short break.')
    pomo.mode = 'break'
  } else {
    notify('Break is over', 'Ready for another round?')
    pomo.mode = 'focus'
  }
  pomo.left = MODES[pomo.mode].seconds
  renderPomo()
}

$('pomoStart').addEventListener('click', () => pomo.running ? pausePomo() : startPomo())
$('pomoReset').addEventListener('click', () => {
  pausePomo()
  pomo.mode = 'focus'
  pomo.left = MODES.focus.seconds
  renderPomo()
})


/* =====================================================================
   10) TAKVİM
   ===================================================================== */

function renderCalendar() {
  const y = calMonth.getFullYear()
  const m = calMonth.getMonth()
  $('calTitle').textContent = calMonth.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' })

  const grid = $('calGrid')
  grid.innerHTML = ''

  // Haftanın günleri (hafta Pazartesi ile başlıyor)
  ;['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(name => {
    const el = document.createElement('div')
    el.className = 'cal-dow'
    el.textContent = name
    grid.appendChild(el)
  })

  // Ayın 1'i haftanın hangi günü? Ondan önce kaç boş kutu koyacağımızı buluruz.
  const emptyCount = (new Date(y, m, 1).getDay() + 6) % 7
  // Ayın kaç gün çektiği: "sonraki ayın 0. günü" = bu ayın son günü
  const daysInMonth = new Date(y, m + 1, 0).getDate()

  for (let i = 0; i < emptyCount; i++) {
    const empty = document.createElement('div')
    empty.className = 'cal-cell empty'
    grid.appendChild(empty)
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = keyOf(new Date(y, m, day))
    const cell = document.createElement('button')
    cell.className = 'cal-cell'
    if (key === todayKey()) cell.classList.add('today')
    if (key === selected) cell.classList.add('selected')
    cell.textContent = day

    // Nokta: bitmemiş görev var mı, ya da bu gün için henüz üretilmemiş tekrar var mı?
    const hasOpenTask = tasks.some(t => t.date === key && !t.done)
    const hasRepeat = repeats.some(r =>
      ruleApplies(r, key) && !tasks.some(t => t.ruleId === r.id && t.date === key))
    if (hasOpenTask || hasRepeat) {
      const dot = document.createElement('span')
      dot.className = 'dot'
      cell.appendChild(dot)
    }

    // Güne tıklayınca o günü seç ve görev sekmesine dön
    cell.addEventListener('click', () => {
      selected = key
      renderAll()
      switchTab('tasks')
    })
    grid.appendChild(cell)
  }
}

$('prevMonth').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar() })
$('nextMonth').addEventListener('click', () => { calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar() })


/* =====================================================================
   11) ALIŞKANLIKLAR
   ===================================================================== */

// Üst üste kaç gündür yapılıyor? (seri / streak)
function streakOf(habit) {
  let count = 0
  const d = new Date()
  if (!habit.log[keyOf(d)]) d.setDate(d.getDate() - 1)   // bugün henüz yapılmadıysa dünden say
  while (habit.log[keyOf(d)]) {                          // yapılmış olduğu sürece geriye git
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
}

function renderHabits() {
  const list = $('habitList')
  list.innerHTML = ''

  habits.forEach(habit => {
    const li = document.createElement('li')
    li.className = 'habit'

    // Üst satır: isim, seri, silme butonu
    const top = document.createElement('div')
    top.className = 'habit-top'
    const name = document.createElement('span')
    name.className = 'name'
    name.textContent = habit.name
    const streak = document.createElement('span')
    streak.className = 'streak'
    streak.textContent = `🔥 ${streakOf(habit)}`
    const del = makeButton('delete', '×', '', () => {
      habits = habits.filter(h => h.id !== habit.id)
      persistHabits()
      renderHabits()
    })
    top.append(name, streak, del)

    // Alt satır: son 7 günün kutucukları (en eski solda, bugün sağda)
    const week = document.createElement('div')
    week.className = 'week'
    for (let back = 6; back >= 0; back--) {
      const d = new Date()
      d.setDate(d.getDate() - back)
      const key = keyOf(d)

      const box = document.createElement('button')
      box.className = 'day-box'
      if (habit.log[key]) box.classList.add('done')
      if (back === 0) box.classList.add('today')
      box.textContent = d.toLocaleDateString(LOCALE, { weekday: 'narrow' })   // M, T, W ...
      box.title = key
      box.addEventListener('click', () => {
        if (habit.log[key]) delete habit.log[key]     // işaretliyse kaldır
        else habit.log[key] = true                    // değilse işaretle
        persistHabits()
        renderHabits()
      })
      week.appendChild(box)
    }

    li.append(top, week)
    list.appendChild(li)
  })
}

function addHabit() {
  const value = $('habitInput').value.trim()
  if (!value) return
  habits.push({ id: newId(), name: value, log: {} })
  $('habitInput').value = ''
  persistHabits()
  renderHabits()
}
$('habitAdd').addEventListener('click', addHabit)
$('habitInput').addEventListener('keydown', e => { if (e.key === 'Enter') addHabit() })


/* =====================================================================
   12) KUTLAMA ANİMASYONU
   ---------------------------------------------------------------------
   Bir günün bütün görevleri bitince konfeti yağar ve "Great job!" çıkar.
   ===================================================================== */

function celebrate() {
  const box = $('celebrate')

  // Eski konfetileri temizle
  box.querySelectorAll('.confetti').forEach(c => c.remove())

  // Rastgele konum, renk ve hızda konfeti kareleri üret
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const piece = document.createElement('i')
    piece.className = 'confetti'
    piece.style.left = Math.random() * 100 + '%'
    piece.style.background = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
    piece.style.animationDelay = Math.random() * 0.8 + 's'
    piece.style.animationDuration = 1.8 + Math.random() * 1.4 + 's'
    box.appendChild(piece)
  }

  // Katmanı göster. ("void box.offsetWidth" tarayıcıyı hemen yeniden hesaplamaya
  // zorlar; böylece art arda kutlamada animasyon baştan başlar.)
  box.classList.remove('show')
  void box.offsetWidth
  box.classList.add('show')

  // 3,5 saniye sonra gizle
  clearTimeout(celebrateTimer)
  celebrateTimer = setTimeout(() => box.classList.remove('show'), 3500)
}


/* =====================================================================
   13) TIKLAMA SESİ
   ===================================================================== */

const clickSound = new Audio(SOUND_FILE)
clickSound.volume = 0.6        // 0 = sessiz, 1 = en yüksek

function playClick() {
  if (!settings.sound) return              // ayarlardan kapatılmışsa çalma
  clickSound.currentTime = 0               // hızlı tıklamalarda baştan çal
  clickSound.play().catch(() => {})        // dosya bulunamazsa program çökmesin
}

// Tek bir dinleyici bütün butonları ve kutucukları yakalar.
// (Sonradan oluşturulan butonlar da otomatik dahildir.)
document.addEventListener('click', e => {
  if (e.target.closest('button, input[type="checkbox"]')) playClick()
})


/* =====================================================================
   14) AYARLAR SEKMESİ
   ===================================================================== */

// Kayıtlı ayarları form kutularına yaz
function fillSettingsForm() {
  $('focusMin').value = settings.focusMin
  $('breakMin').value = settings.breakMin
  $('soundOn').checked = settings.sound
}

// Yazılan dakika 1-120 arasındaysa kabul et, değilse eskisini koru
function readMinutes(id, fallback) {
  const n = Math.round(Number($(id).value))
  return n >= 1 && n <= 120 ? n : fallback
}

function saveSettings() {
  settings.focusMin = readMinutes('focusMin', settings.focusMin)
  settings.breakMin = readMinutes('breakMin', settings.breakMin)
  settings.sound = $('soundOn').checked
  save('settings', settings)
  fillSettingsForm()                                          // geçersiz değer yazıldıysa düzelt
  if (!pomo.running) pomo.left = MODES[pomo.mode].seconds     // sayaç duruyorsa yeni süreyi göster
  renderPomo()
}
;['focusMin', 'breakMin', 'soundOn'].forEach(id =>
  $(id).addEventListener('change', saveSettings))

// --- Kendi kategorini ekle / sil ---

function addCategory() {
  const name = $('newCatName').value.trim()
  if (!name) return
  const key = 'c' + Date.now()                                // benzersiz bir ad
  CATEGORIES[key] = { label: name, color: $('newCatColor').value }
  save('categories', CATEGORIES)
  $('newCatName').value = ''
  currentCat = key                                            // yeni kategori otomatik seçili olsun
  renderAll()
}

function deleteCategory(key) {
  if (Object.keys(CATEGORIES).length <= 1) return             // en az bir kategori kalmalı
  delete CATEGORIES[key]
  const fallback = firstCat()
  // Silinen kategorideki görevler ilk kategoriye geçsin
  tasks.forEach(t => { if (t.cat === key) t.cat = fallback })
  repeats.forEach(r => { if (r.cat === key) r.cat = fallback })
  if (currentCat === key) currentCat = fallback
  if (activeFilter === key) activeFilter = 'all'
  save('categories', CATEGORIES)
  persistTasks()
  persistRepeats()
  renderAll()
}
$('newCatAdd').addEventListener('click', addCategory)
$('newCatName').addEventListener('keydown', e => { if (e.key === 'Enter') addCategory() })

// Ayarlardaki kategori listesi (renk karesi + isim + silme)
function renderCategoryList() {
  const list = $('catList')
  list.innerHTML = ''

  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const li = document.createElement('li')

    const swatch = document.createElement('span')
    swatch.className = 'swatch'
    swatch.style.background = cat.color

    const name = document.createElement('span')
    name.className = 'name'
    name.textContent = cat.label

    li.append(swatch, name)
    if (Object.keys(CATEGORIES).length > 1) {
      li.appendChild(makeButton('delete', '×', '', () => deleteCategory(key)))
    }
    list.appendChild(li)
  })
}

// Ayarlardaki tekrar eden görev listesi (kuralı silmek için)
function renderRules() {
  const list = $('ruleList')
  list.innerHTML = ''

  if (repeats.length === 0) {
    const empty = document.createElement('li')
    empty.textContent = 'No repeating tasks yet.'
    list.appendChild(empty)
    return
  }

  repeats.forEach(rule => {
    const li = document.createElement('li')

    const name = document.createElement('span')
    name.className = 'name'
    name.textContent = `${rule.text} (${describeRepeat(rule.repeat)})`

    const del = makeButton('delete', '×', '', () => {
      repeats = repeats.filter(r => r.id !== rule.id)
      // Bugünden itibaren, henüz yapılmamış kopyaları da sil
      tasks = tasks.filter(t => !(t.ruleId === rule.id && !t.done && t.date >= todayKey()))
      persistRepeats()
      persistTasks()
      renderAll()
    })

    li.append(name, del)
    list.appendChild(li)
  })
}


/* =====================================================================
   15) HEPSİNİ ÇİZ VE BAŞLAT
   ===================================================================== */

// Veri değişince çağırdığımız ana fonksiyon: ekranın her yerini yeniden çizer
function renderAll() {
  ensureRepeats(selected)     // önce bugünün eksik tekrar eden görevlerini üret
  renderHeader()
  renderChips()
  renderCatProgress()
  renderTasks()
  renderCalendar()
  renderHabits()
  renderPomo()
  renderCategoryList()
  renderRules()
}

// Uygulama açılırken yapılan ilk işler
applyTheme()
fillSettingsForm()
renderAll()
