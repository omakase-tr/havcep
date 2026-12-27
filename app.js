/* havcep - çalışan prototip (v1.4). (Eski adı patiye; kayıtlı verinin kaybolmaması için depolama anahtarı aynı kaldı.) Sunucu yok: veriler bu cihazda (localStorage) saklanır.
   Fiyatlar data.js'den gelir; data.js Excel modelinden üretilir. Irk listesi breeds.js'dedir. */
"use strict";
const D = window.PATIYE_DATA;
const KEY = "patiye.v1";
const ITEM = Object.fromEntries(D.items.map((i) => [i.code, i]));
const GIFT = D.items.find((i) => i.gift);
const HEDIYE = D.hediyeAdet || 0;
const SELLABLE = D.items.filter((i) => !i.gift);
const ALLERGENS = [["tavuk", "Tavuk"], ["sigir", "Sığır"], ["kuzu", "Kuzu"], ["tahil", "Tahıl"], ["sut", "Süt"]];
const CATS = [["all", "Tümü"], ["sec", "Seçtiklerin"], ["ihtiyac", "İhtiyaç"], ["odul", "Ödül"], ["cigneme", "Çiğneme"], ["bakim", "Bakım"], ["oyuncak", "Oyuncak ve aktivite"]];
const DAYS = [1, 5, 10, 15, 20, 25, 28];
const TOYS = [["pelus", "Peluş"], ["top", "Top"], ["halat", "Halat"], ["cigneme", "Çiğneme oyuncağı"], ["dayanikli", "Kauçuk / dayanıklı"], ["sesli", "Sesli / gıcırtılı"], ["zeka", "Zeka / ödül saklamalı"], ["firlatma", "Fırlatma / frizbi"]];
const TOY_SIZES = [["kucuk", "Küçük"], ["orta", "Orta"], ["buyuk", "Büyük"]];
const NOTE_MAX = 300;
// Aşı/uygulama türleri: yalnızca hızlı giriş içindir, öneri değildir.
// Türkiye'de köpeklere yaygın yapılan aşı ve koruyucu uygulamalar. Yalnızca kayıt girmeyi kolaylaştırır; hangisinin ne zaman yapılacağını veteriner hekim belirler.
const VACCINE_GROUPS = [
  ["Karma aşılar", [
    ["Karma aşı (DHPPi)", "Gençlik hastalığı (distemper), hepatit, parvovirüs, parainfluenza"],
    ["Karma aşı + Leptospiroz (DHPPi+L)", "Karma aşı ile leptospiroz bir arada"],
    ["Yavru aşısı (Puppy DP)", "Parvovirüs ve gençlik hastalığı; yavrularda ilk aşı"],
  ]],
  ["Kuduz", [["Kuduz", "Kuduz virüsü"]]],
  ["Diğer aşılar", [
    ["Bronşin (KC)", "Köpek öksürüğü: Bordetella ve parainfluenza"],
    ["Leptospiroz (L4)", "Leptospira bakterileri"],
    ["Corona (CCoV)", "Köpek koronavirüsü (bağırsak)"],
    ["Lyme (Borrelia)", "Kenelerle bulaşan Lyme hastalığı"],
    ["Giardia", "Giardia bağırsak paraziti"],
    ["Mantar aşısı", "Deri mantarı (dermatofit)"],
  ]],
  ["Parazit uygulamaları", [
    ["İç parazit uygulaması", "Bağırsak kurtları"],
    ["Dış parazit uygulaması (pire/kene)", "Pire ve kene"],
    ["Kalp kurdu koruyucu", "Kalp kurdu (Dirofilaria)"],
  ]],
];
const VACCINE_TYPES = VACCINE_GROUPS.flatMap(([, l]) => l.map(([n]) => n));
const vacGroupOf = (name) => { const g = (VACCINE_GROUPS.find(([, l]) => l.some(([n]) => n === name || n.split(" (")[0] === name)) || ["Kendi eklediğin"])[0]; return g === name ? "Aşı" : g; };
const REMIND_HOUR = 9;
const LOCK_DAYS = 5; // ödeme ve sepet kilidi teslimattan kaç gün önce
const DAILY_TIPS = {
  A: "Gezide yanında olsun; bitmek üzereyse bir sonraki kutuya tek seferlik ekleyebilirsin.",
  B: "Patileri ve ağız çevresini gezi sonrası sil. Parfümsüz, alkolsüz.",
  C: "Günlük ödülün bir kısmı; verdiğin kadarını mamadan düş.",
  D: "Eğitim anları için küçük parçalara böl.",
  E: "Günde bir çubuk yeterli; yanında su olsun.",
  F: "Çiğnerken yanında ol; küçülen parçayı kaldır.",
  G: "Tek protein. Kalanını hava almayan kapta sakla.",
  H: "Peluşu ilk gün kısa oyunlarla tanıt.",
  I: "Güçlü çiğneyiciler için. Hasar görürse kullanımı bırak.",
  J: "Özel hediye cebi: bu ay ona özel. Fotoğrafını paylaşmayı unutma.",
  K: "Göz kenarını dıştan içe doğru nazikçe sil; her göz için ayrı yaprak kullan.",
  L: "Küçük ağızlar için mini boy. Eğitimde tek seferde bir parça yeter.",
  M: "Küçük ırk boyunda peluş; ilk gün kısa oyunlarla tanıt.",
  N: "İçine ödül ya da ezilmiş mama doldur; dondurursan oyun süresi uzar.",
  O: "Büyük ırklar için uzun süreli çiğneme. Küçülen parçayı kaldır, yanında ol.",
  P: "İçine ödül doldur; büyük çene için dayanıklı kauçuk. Hasar görürse kullanımı bırak.",
  Q: "Çekiştirme oyunu için. Kopan iplikleri hemen ayıkla.",
  R: "Günlük ödülün bir kısmı yerine ver; paketteki günlük miktarı aşma. Takviye kullanıyorsan veterinerine sor.",
  S: "Doğal çiğneme ödülü; yanında su olsun, küçülen parçayı kaldır.",
  T: "Haftada birkaç kez, kısa sürelerle başla; insan diş macunu kullanma.",
  U: "Mata yoğurt ya da ıslak mama sür; yalama sakinleştirir. Kullandıktan sonra yıka.",
  W: "İlk gün evde birkaç dakika giydir, ödülle tanıt. Cırt cırtı sıkı ama iki parmak sığacak kadar bırak; ıslak ve tuzlu yoldan sonra patiyi sil.",
  V: "Gezi sonrası temiz patiye ince bir kat sür; kuruyana kadar yalamasına izin verme.",
};
const SZ_IDX = { mini: 0, orta: 1, "büyük": 2 };
const SZ_TAG = { mini: "Küçük ırk", buyuk: "Büyük ırk" };
const dogSize = () => sizeClass(S.dog.weight);
const fitsSize = (i) => i.size === "hepsi" || (i.size === "mini" ? dogSize() === "mini" : dogSize() === "büyük");
const nm = (i) => i.name.replace(/ \((küçük|büyük) ırk\)|, (küçük|büyük) ırk(?=\))/, ""); // boy etiketi ayrı gösterilir
const nmB = (i) => (i.code === "W" ? `Balon ayakkabı 4'lü${validPaw(S.dog.paw) ? ` (beden ${bootSize(S.dog.paw)})` : " (beden: pati ölçüsü bekleniyor)"}` : nm(i));
const qs = (i) => ((i.qv ? i.qv[SZ_IDX[dogSize()]] : i.qStd) || 0); // standart kutu adedi, köpeğin boyuna göre
// Logo: cepten bakan köpek (ön yüz cep, sarkık kulaklar, dikiş çizgisi)
const LOGO = (n = 64) => `<svg class="logo" width="${n}" height="${n}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2E5E4E"/><ellipse cx="15" cy="31" rx="6" ry="12" transform="rotate(18 15 31)" fill="#D9822B"/><ellipse cx="49" cy="31" rx="6" ry="12" transform="rotate(-18 49 31)" fill="#D9822B"/><path d="M15 22h34v16a17 17 0 01-34 0z" fill="#F7F1E3"/><path d="M18 27h28" stroke="#2E5E4E" stroke-width="1.6" stroke-dasharray="2.6 2.2" stroke-linecap="round"/><circle cx="26" cy="36" r="2.4" fill="#1F2A26"/><circle cx="38" cy="36" r="2.4" fill="#1F2A26"/><ellipse cx="32" cy="43" rx="3.4" ry="2.5" fill="#1F2A26"/><path d="M32 45.5v2.5" stroke="#1F2A26" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const WORD = '<span class="word">hav<b>cep</b></span>';
const TAGLINE = "Her ay köpeğine özel bir kutu.";
// "Biliyor muydun?" kartı: öneri değil, köpeklerle ilgili bilgi. Kaynaklar README'de.
const FACTS = [
  ["Burun izi kimlik gibidir", "Her köpeğin burun yüzeyindeki desen kendine özgüdür; insanlardaki parmak izi gibi."],
  ["300 milyon koku reseptörü", "Köpeğin burnunda yaklaşık 300 milyon koku reseptörü bulunur. İnsanda bu sayı yaklaşık 6 milyondur."],
  ["Islak burun koku toplar", "Burnun üstündeki ince nem tabakası havadaki koku moleküllerini yakalamaya yardım eder."],
  ["İkinci bir koku organı", "Köpeklerin damağının üstünde vomeronazal (Jacobson) organı vardır; diğer hayvanların bıraktığı kimyasal izleri algılar."],
  ["Renkleri farklı görür", "Köpeklerin gözünde iki tür renk hücresi vardır. Mavi ve sarı tonlarını ayırt eder, kırmızıyla yeşili zor ayırır."],
  ["Üçüncü göz kapağı", "Köpeklerin gözünün iç köşesinde, gözü koruyan ve nemlendiren üçüncü bir göz kapağı bulunur."],
  ["Kulakları çok daha hassas", "Köpekler yaklaşık 45.000 Hz'e kadar sesleri duyar. İnsan kulağının sınırı yaklaşık 20.000 Hz'dir."],
  ["Terlemez, soluyarak serinler", "Köpekler yalnızca pati yastıklarından biraz terler. Asıl serinleme yolu dili dışarıda hızlı solumaktır."],
  ["42 diş", "Yetişkin bir köpeğin 42 kalıcı dişi vardır. Yavruların ise 28 süt dişi olur."],
  ["Su içerken dil kepçe olur", "Köpek su içerken dilinin ucunu geriye kıvırır ve hızla çekerek bir su sütunu oluşturur, sonra ağzını kapatır."],
  ["Daha az tat tomurcuğu", "Köpeklerin yaklaşık 1.700 tat tomurcuğu vardır; insanlarda bu sayı 9.000 civarındadır."],
  ["Kapalı gözlerle doğar", "Yavru köpekler gözleri ve kulak kanalları kapalı doğar. Gözler genellikle iki hafta civarında açılır."],
  ["Benekler sonradan gelir", "Dalmaçyalı yavrular bembeyaz doğar; benekleri ilk haftalarda yavaş yavaş belirir."],
  ["Mavi dilli ırklar", "Chow Chow ve Shar Pei ırklarının dili koyu mavi ya da siyaha yakın renktedir."],
  ["Havlamayan köpek", "Basenji havlamaz; bunun yerine yodele benzeyen kendine özgü bir ses çıkarır."],
  ["Altı parmaklı ırk", "Norveç Lundehund'un her patisinde en az altı parmak vardır. Kayalık yamaçlarda tutunmak için gelişmiştir."],
  ["Pistin en hızlısı", "Greyhound saatte yaklaşık 70 km hıza ulaşabilir; en hızlı köpek ırkı olarak bilinir."],
  ["Kangal", "Kangal, Anadolu'nun yerli çoban köpeğidir. Sürüleri kurt gibi yırtıcılara karşı korumak için yetiştirilmiştir."],
  ["Bakışmanın kimyası", "Bir araştırmada köpek ve sahibi birbirinin gözüne baktığında ikisinde de oksitosin hormonunun yükseldiği görüldü."],
  ["İşaret etmeyi anlar", "Köpekler insanın parmakla işaret ettiği yere bakmayı çok küçük yaşta anlar. Kurtlar bunu çoğunlukla yapmaz."],
  ["Kuyruğun yönü bir şey söyler", "Araştırmalara göre köpekler hoşlandıkları bir şeyle karşılaşınca kuyruğu daha çok sağa doğru sallıyor."],
  ["Rüya görüyor olabilir", "Uyuyan köpeklerin beyin dalgaları insanların rüya gördüğü uyku evresine benzer. Pati seğirmeleri bundan olabilir."],
  ["Bıyıklar hava akımını hisseder", "Köpeklerin bıyıkları çevredeki hava akımını ve yakındaki nesneleri algılayan dokunma organlarıdır."],
  ["Mısır cipsi kokusu", "Bazı patilerin mısır cipsini andıran kokusu, pati yastıklarında doğal olarak yaşayan bakterilerden gelir."],
  ["En az 15.000 yıllık dostluk", "Köpekler insanların evcilleştirdiği ilk hayvandır. Tahminler en az 15.000 yıl öncesini gösteriyor."],
  ["Yörüngedeki ilk canlı", "Laika adlı köpek 1957'de Sputnik 2 ile Dünya yörüngesine çıkan ilk canlı oldu."],
  ["Adı yanıltıcı", "Avustralya Çoban Köpeği aslında Amerika Birleşik Devletleri'nde geliştirilmiş bir ırktır."],
  ["Aralarındaki fark dev", "Chihuahua ile İrlanda Kurt Tazısı aynı türdür. Biri 3 kg civarında, diğeri 50 kg'ı aşabilir."],
  ["Vücudu daha sıcak", "Sağlıklı bir köpeğin normal vücut sıcaklığı yaklaşık 38-39 °C'dir; insanınkinden yüksektir."],
  ["Kokusuyla mahkemede", "Bloodhound'un iz takibi, ABD'de bazı mahkemelerde delil olarak kabul edilmiştir."],
];
const CARDS = [ // ürün olmayan ceplere konan aktivite kartları
  ["Saklambaç oyunu", "Bir ödülü odada sakla, 'ara' komutuyla bulmasını iste. 5 dakika yeter."],
  ["Yeni rota günü", "Bugün gezi rotasını değiştir; yeni kokular zihinsel egzersizdir."],
  ["Bekle komutu", "Mamasını koyduktan sonra 3 saniye bekletmeyi dene; her gün 1 saniye artır."],
  ["Masaj zamanı", "Kulak arkası ve göğüs bölgesine 2 dakika sakin masaj."],
  ["Pati kontrolü", "Pati aralarını ve tırnakları kontrol et; gezi sonrası sil."],
  ["Fotoğraf günü", "En sevdiği köşede bir fotoğraf çek; ay sonunda albüm olur."],
  ["Oyuncak rotasyonu", "Eski bir oyuncağı kaldır, sakladığın birini geri ver."],
  ["Sakin an", "10 dakika birlikte sessizce otur; dinlenmeyi ödüllendir."],
];

/* Irk araması */
const norm = (x) => String(x || "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const parseBreeds = (arr) => arr.map((r) => { const p = r.split("|"); return { name: p[0], keys: p.map(norm) }; });
const SPECIAL = parseBreeds(window.PATIYE_BREEDS_SPECIAL || []);
const BREEDS = parseBreeds(window.PATIYE_BREEDS || []).sort((a, b) => a.name.localeCompare(b.name, "tr"));
function searchBreeds(q, limit = 30) {
  const n = norm(q);
  if (!n) return [];
  const words = n.split(" ");
  const scored = [];
  for (const b of [...SPECIAL, ...BREEDS]) {
    let best = 0;
    for (const k of b.keys) {
      if (k === n) best = Math.max(best, 100);
      else if (k.startsWith(n)) best = Math.max(best, 80);
      else if (k.split(" ").some((w) => w.startsWith(n))) best = Math.max(best, 60);
      else if (words.every((w) => k.includes(w))) best = Math.max(best, 40);
    }
    if (best) scored.push([best, b.name]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1], "tr"));
  return scored.slice(0, limit).map((x) => x[1]);
}

/* ------------------------------------------------------------ durum */
const blank = () => ({
  step: "welcome", tab: "kutu",
  dog: { name: "", birth: "", breed: "", weight: "", sex: "", allergies: [], food: "", homeFood: "hayir", activity: "orta", chew: "orta", toys: [], toySize: "", toyNote: "", paw: "" },
  weights: [],
  plan: null,        // "std" | "kis"
  basket: {},        // her ay düzenli gelen ürünler (kişiselleştirilmiş)
  oneTime: {},       // yalnızca sıradaki düzenlenebilir kutuya eklenen ürünler
  oneTimeFor: null,  // tek seferliklerin ait olduğu teslimat tarihi (ISO)
  pendingBasket: null,
  draft: null,       // kutu düzenleme ekranındaki kaydedilmemiş değişiklikler
  deliveryDay: 25, address: "", status: "active", skipDate: null, pausedUntil: null,
  paidBox: null,     // o kutunun ödeme anındaki içeriği ve tutarı
  resumedAt: null,   // aradan dönüş ya da yeniden başlatma günü
  paidFor: null,     // ödemesi alınmış, yoldaki kutunun tarihi (atlama/duraklatma/gün değişikliği bunu etkilemez)
  lastBox: null,     // en son teslim edilen kutunun tarihi
  cancelledAt: null, dayChangedAt: null,
  advOrders: [],     // Aralık Advent takvimi siparişleri (kendine veya hediye)
  contact: { email: "", phone: "" },  // iletişim bilgilerim (Ayarlar)
  consent: { kvkk: null, renew: null, mail: false, sms: false, mktAt: null }, // aydınlatma ve şart onay tarihleri, pazarlama izinleri
  vaccines: [],
  ratings: {},
  notified: {},     // gönderilen aşı bildirimleri (tekrarı önlemek için)
  opened: {},        // takvimde açılan cepler
  boxes: {},         // teslim edilen kutuların sabitlenmiş cep listesi (son 3)
  rcode: {},         // puanlanan cebin ürün kodu (bayıldıkları listesi için)
  startedAt: null,
  demoDelivered: null,
});
let S = load();
// Bozuk ya da eski biçimli kayıt (elle düzenlenmiş, yarım kalmış, başka sürümden kalmış) uygulamayı çökertmesin
function sanitize(s) {
  const B = blank(), isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const isDate = (x) => { if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false; const [y, m, d] = x.split("-").map(Number), t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d; };
  for (const k of ["basket", "oneTime", "opened", "ratings", "rcode", "boxes"]) if (k in s && !isObj(s[k])) s[k] = isObj(B[k]) ? B[k] : {};
  for (const k of ["vaccines", "weights", "points", "advOrders"]) if (!Array.isArray(s[k])) s[k] = [];
  s.vaccines = s.vaccines.filter((v) => isObj(v) && typeof v.name === "string" && v.name.trim()).map((v) => ({ ...v, done: isDate(v.done) ? v.done : null, next: isDate(v.next) ? v.next : null, remind: v.remind !== false }));
  s.weights = s.weights.filter((w) => isObj(w) && Number.isFinite(+w.kg) && !isNaN(new Date(w.d)));
  s.points = s.points.filter((x) => isObj(x) && typeof x.k === "string" && Number.isFinite(x.p) && isDate(x.d)).map((x) => ({ ...x, w: String(x.w || "") }));
  s.advOrders = s.advOrders.filter(isObj);
  for (const k of ["lastBox", "startedAt", "paidFor", "skipDate", "pausedUntil", "cancelledAt", "lastSync", "dayChangedAt", "resumedAt", "oneTimeFor"]) if (s[k] != null && !isDate(s[k])) s[k] = null;
  s.deliveryDay = Number.isInteger(+s.deliveryDay) && +s.deliveryDay >= 1 && +s.deliveryDay <= 31 ? +s.deliveryDay : B.deliveryDay;
  if (!["takvim", "kutu", "asi", "profil", "abone", "puan", "ayarlar"].includes(s.tab)) s.tab = "kutu";
  const d = s.dog;
  for (const k of ["name", "weight", "paw", "food", "note", "sex"]) if (d[k] != null && typeof d[k] !== "string") d[k] = String(d[k]);
  if (d.birth && !isDate(d.birth)) d.birth = "";
  for (const k of ["allergies", "toys"]) d[k] = Array.isArray(d[k]) ? d[k].filter((x) => typeof x === "string") : typeof d[k] === "string" && d[k] ? [d[k]] : [];
  if (s.step === "app" && !s.startedAt) { const n = new Date(); s.startedAt = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; }
}
function load(from) {
  let s;
  if (from) s = Object.assign(blank(), from);
  else try { s = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { s = blank(); }
  // geçici arayüz durumlarını temizle
  for (const k of Object.keys(s)) if (k.startsWith("_")) delete s[k];
  s.dog = Object.assign(blank().dog, s.dog && typeof s.dog === "object" ? s.dog : {}); // eski kayıtlara yeni alanları ekle
  if (typeof s.dog.breed !== "string") s.dog.breed = "";
  sanitize(s);
  // alerjiyle çakışan ürün sepette kalmasın (eski kayıtlar, sonradan etiketlenen ürünler)
  const al = s.dog.allergies || [];
  for (const it of window.PATIYE_DATA.items) if (it.tags.some((t) => al.includes(t))) for (const k of ["basket", "oneTime"]) if (s[k] && s[k][it.code]) s[k] = { ...s[k], [it.code]: 0 };
  return s;
}
let saveWarned = false;
function save() {
  const out = {};
  for (const [k, v] of Object.entries(S)) if (!k.startsWith("_")) out[k] = v;
  out.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(out)); saveWarned = false; } catch (e) {
    // depolama kapalı ya da dolu: uygulama çalışmaya devam eder ama kullanıcı bilmeli (oturumda bir kez)
    if (!saveWarned) { saveWarned = true; setTimeout(() => toast("Değişiklikler bu cihaza kaydedilemedi (depolama dolu ya da gizli mod). Uygulama kapanınca kaybolabilir."), 0); }
  }
  cloudSave(out);
}
// Claude'da yayınlanan sürümde veriler ayrıca kişiye özel bulut kaydında tutulur (telefon değişse ya da tarayıcı verisi silinse de kalır).
let cloud = null, cloudTimer = 0, cloudPending = null;
function cloudSave(out) {
  cloudPending = out;
  if (!cloud) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => { const o = cloudPending; cloudPending = null; cloud.set({ v: JSON.stringify(o), at: o.savedAt }).catch(() => {}); }, 700);
}
async function cloudInit() {
  const c = window.claude; if (!c || !c.use) return;
  try {
    const [db, user] = await Promise.all([c.use("db"), c.use("user")]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc("data/users/" + id + "/app");
    const snap = await ref.get();
    let localAt = 0; try { localAt = (JSON.parse(localStorage.getItem(KEY)) || {}).savedAt || 0; } catch (e) { /* yok */ }
    if (snap.exists) {
      const d = snap.data();
      if ((d.at || 0) > localAt && d.v) {
        try { localStorage.setItem(KEY, d.v); } catch (e) { /* yok */ }
        let r; try { r = JSON.parse(d.v); } catch (e) { r = null; }
        if (r) { S = Object.assign(load(r)); lastView = ""; render(); }
      }
    } else if (snap.metadata && snap.metadata.fromCache) return; // önbellek: buluttakini bilmiyoruz, üzerine yazma
    cloud = ref;
    if (cloudPending || (!snap.exists && localAt)) { try { cloudSave(cloudPending || JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* yok */ } }
  } catch (e) { /* bulut yoksa yalnızca bu cihaz */ }
}
function set(patch) { Object.assign(S, patch); save(); render(); }

/* ------------------------------------------------------------ yardımcılar */
const tl = (x, d = 2) => (+x || 0).toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d }) + " TL";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel) => document.querySelector(sel);
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmtDate = (d) => pd(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
// "YYYY-MM-DD" metnini yerel gece yarısı olarak oku (UTC kaymasını önler)
const pd = (x) => { if (x instanceof Date) return new Date(x.getFullYear(), x.getMonth(), x.getDate()); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(x); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monthDay = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
const round2 = (x) => Math.round(x * 100) / 100;
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (b > 0 ? b : 0), 0);

// Türkçe iyelik eki: Zeytin'in, Paşa'nın, Fıstık'ın, Badem'in, Lokum'un
function gen(name) {
  const n = String(name || "").trim();
  if (!n) return "Köpeğinin";
  const vow = n.toLocaleLowerCase("tr-TR").match(/[aeıioöuü]/g);
  const last = vow ? vow[vow.length - 1] : "e";
  const suf = { a: "ın", ı: "ın", e: "in", i: "in", o: "un", u: "un", ö: "ün", ü: "ün" }[last];
  const endsVowel = /[aeıioöuü]$/i.test(n.toLocaleLowerCase("tr-TR"));
  return `${n}'${endsVowel ? "n" : ""}${suf}`;
}
function ageText(birth) {
  if (!birth) return "";
  const b = pd(birth), n = today();
  const m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0);
  if (m < 0 || isNaN(m)) return "";
  return m < 12 ? `${m} aylık` : `${Math.floor(m / 12)} yaş`;
}
function ageMonths(birth) {
  if (!birth) return 24;
  const b = pd(birth), n = today();
  return (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0);
}
// Yalnızca düz sayı: "12", "12,5". "12abc", "1e1" gibi değerler geçersiz (parseFloat bunları kabul ediyordu)
const strictNum = (v) => { const t = String(v == null ? "" : v).trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
const validWeight = (w) => { const k = strictNum(w); return k >= 0.5 && k <= 100; };
// Pati ölçüsü: ön patinin en geniş yeri (mm). Ayakkabı bedeli bundan seçilir (tablo TAHMİN; tedarikçinin beden tablosuyla güncellenmeli)
const BOOT_SIZES = [["XS", 35], ["S", 45], ["M", 55], ["L", 65], ["XL", 75], ["XXL", 130]];
const validPaw = (v) => { const k = strictNum(v); return k >= 15 && k <= 130; };
const bootSize = (mm) => (validPaw(mm) ? BOOT_SIZES.find(([, max]) => parseFloat(String(mm).replace(",", ".")) <= max)[0] : "");
const pawText = (mm) => (validPaw(mm) ? `${String(mm).replace(".", ",")} mm · ayakkabı bedeni ${bootSize(mm)}` : "");
const PAW_HELP = "Köpeğin ayaktayken ön patisini kağıda bastır; izin en geniş yerini cetvelle ölç.";
function sizeClass(kg) { kg = parseFloat(String(kg).replace(",", ".")) || 0; return kg < 10 ? "mini" : kg < 25 ? "orta" : "büyük"; }
let toastTimer;
function toast(msg, action) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  clearTimeout(toastTimer);
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" class="tact">${esc(action.label)}</button>` : ""}`;
  if (action) t.querySelector(".tact").onclick = (e) => { e.stopPropagation(); t.remove(); action.run(); };
  $("#app").appendChild(t);
  toastTimer = setTimeout(() => t.remove(), action ? 5000 : 2600);
}

/* ------------------------------------------------------------ takvim ve tarih kuralları */
function autoResume() {
  if (S.status === "paused" && S.pausedUntil && pd(S.pausedUntil) <= today()) { S.status = "active"; S.pausedUntil = null; save(); }
}
// Sıradaki teslimat: duraklatma ve "1 ay atla" dikkate alınır
// Planlanan sıradaki teslimat (n tarihinden sonra): duraklatma ve atlanan kutu dikkate alınır
function scheduleFrom(n) {
  let d = monthDay(n.getFullYear(), n.getMonth(), S.deliveryDay);
  if (d <= n) d = monthDay(n.getFullYear(), n.getMonth() + 1, S.deliveryDay);
  // ödeme günü geçtikten sonra başlatılan, devam ettirilen ya da günü değiştirilen abonelikte o ayın kutusu yetişmez
  const since = inApp() ? [S.startedAt, S.resumedAt, S.dayChangedAt].filter(Boolean).map(pd).sort((a, b) => b - a)[0] : today();
  for (let g = 0; g < 8; g++) {
    if (since && chargeDateOf(d) < since) { d = monthDay(d.getFullYear(), d.getMonth() + 1, S.deliveryDay); continue; }
    if (S.status === "paused" && S.pausedUntil) { const until = pd(S.pausedUntil); while (d < until) d = monthDay(d.getFullYear(), d.getMonth() + 1, S.deliveryDay); }
    if (S.skipDate && iso(d) === S.skipDate) { d = monthDay(d.getFullYear(), d.getMonth() + 1, S.deliveryDay); continue; }
    break;
  }
  return d;
}
// Sıradaki teslimat: ödemesi alınmış kutu her durumda önce gelir
function nextDelivery() {
  if (S.paidFor && pd(S.paidFor) > today()) return pd(S.paidFor);
  return scheduleFrom(today());
}
// Ödeme ve teslim kayıtlarını günceller (her çizimde)
function syncBilling() {
  if (S.step !== "app") return;
  const t = today(); let ch = false;
  if (S.skipNext) { const keep = S.skipDate; S.skipDate = null; S.skipDate = keep || iso(scheduleFrom(t)); delete S.skipNext; ch = true; } // eski kayıt
  lockPaidBox(); // eski kayıtlarda ödenmiş kutunun içeriği henüz sabitlenmemiş olabilir
  if (S.paidFor && pd(S.paidFor) <= t) { S.lastBox = S.paidFor; S.paidFor = null; ch = true; awardBox(S.lastBox); }
  if (S.skipDate && addDays(pd(S.skipDate), 31) < t) { S.skipDate = null; ch = true; }
  if (S.lastBox && !(S.points || []).some((x) => x.k === "kutu:" + S.lastBox)) awardBox(S.lastBox);
  // Son açılıştan bu yana ödeme günü gelmiş kutuları sırayla işle. Uygulama ödeme ile teslimat
  // arasındaki 5 günde hiç açılmadıysa o kutu kaybolmasın; aradaki teslimatlar da sayılsın.
  // Durum (ara, atlama, iptal) yalnızca uygulama açıkken değiştiği için bugünkü durum o günleri de anlatır.
  if (!S.paidFor && S.startedAt && S.status !== "cancelled" || (S.status === "cancelled" && S.cancelledAt && !S.paidFor)) {
    let cur = pd(S.lastSync || [S.lastBox, iso(addDays(pd(S.startedAt), -1))].filter(Boolean).sort().pop());
    for (let g = 0; g < 14; g++) {
      const d = scheduleFrom(cur);
      if (chargeDateOf(d) > t) break;
      if (S.status === "cancelled" && chargeDateOf(d) >= pd(S.cancelledAt)) break;
      cur = d;
      if (pd(S.startedAt) > chargeDateOf(d) || (S.lastBox && iso(d) <= S.lastBox) || (S.dayChangedAt && pd(S.dayChangedAt) > chargeDateOf(d))) continue;
      ch = true;
      if (d <= t) { S.lastBox = iso(d); awardBox(S.lastBox); } else { S.paidFor = iso(d); lockPaidBox(); break; }
    }
  }
  if (S.lastSync !== iso(t)) { S.lastSync = iso(t); ch = true; }
  if (ch) save();
}
// Ödeme alınınca kutunun içeriği, tek seferlikleri ve tutarı sabitlenir. Sonraki değişiklikler bir sonraki kutuya yazılır.
function lockPaidBox() {
  if (!S.paidFor || (S.paidBox && S.paidBox.date === S.paidFor)) return;
  const mine = S.oneTimeFor === S.paidFor, ot = mine ? S.oneTime : {};
  S.paidBox = { date: S.paidFor, ot, base: baseItems(), total: round2(monthlyPrice() + oneTimeTotals(ot).urun) };
  snapBox(S.paidFor, cepList(ot), true);
  if (mine) { S.oneTime = {}; S.oneTimeFor = null; }
  save();
}
const paidBox = () => (S.paidFor && pd(S.paidFor) > today() && S.paidBox && S.paidBox.date === S.paidFor ? S.paidBox : null);
// Sıradaki kutunun tek seferlikleri (kilitliyse ödenmiş olanlar)
const nextOneTime = () => { const p = paidBox(); return p ? p.ot : S.step !== "app" || S.oneTimeFor === iso(nextDelivery()) ? S.oneTime : {}; };
const baseItems = () => (S.plan === "std" ? Object.fromEntries(SELLABLE.map((i) => [i.code, qs(i)])) : { ...S.basket });
const chargeDateOf = (d) => addDays(d, -LOCK_DAYS);
// Değişikliklerin uygulanacağı ilk kutu: ödemesi alınmış kutu kilitlidir
const inApp = () => S.step === "app" || !!(S.draft && S.draft.ctx === "app"); // kutu düzenleme ekranı da uygulamanın içi
const isLocked = (d) => inApp() && ((S.paidFor && iso(d) === S.paidFor) || chargeDateOf(d) <= today());
function editableDelivery() {
  const d = nextDelivery();
  return isLocked(d) ? scheduleFrom(d) : d;
}
function lockedDelivery() {
  const d = nextDelivery();
  return isLocked(d) ? d : null;
}
// Tek seferlikler yalnızca ait oldukları kutu için geçerlidir; tarih geçince temizlenir
function cleanOneTime() {
  if (!sum(S.oneTime) || !S.oneTimeFor || S.step !== "app") return;
  const f = pd(S.oneTimeFor), nd = nextDelivery();
  // teslim günü geldiyse kutu teslim edilmiştir: içeriği kutu kaydına yazılır, tek seferlikler temizlenir
  if (f <= today()) { snapBox(iso(f), cepList(S.oneTime)); S.oneTime = {}; S.oneTimeFor = null; save(); return; }
  // duraklatma, atlama, iptal veya teslimat günü değişince tek seferlikler sıradaki uygun kutuya taşınır
  const ok = S.oneTimeFor === S.paidFor || (S.status !== "cancelled" && S.oneTimeFor === iso(editableDelivery()));
  if (!ok) {
    if (S.status === "cancelled") { S.oneTime = {}; S.oneTimeFor = null; } else S.oneTimeFor = iso(editableDelivery());
    save();
  }
}

/* ------------------------------------------------------------ iş kuralları */
function blockedBy(item) { return item.tags.filter((t) => S.dog.allergies.includes(t)); } // etiketler tedarikçiyle doğrulanmalı
const isAllowed = (item) => !blockedBy(item).length;
function stripBlocked(b) {
  const out = { ...b }; let removed = 0;
  for (const i of D.items) if (out[i.code] && !isAllowed(i)) { removed += out[i.code]; out[i.code] = 0; }
  return [out, removed];
}
function basketTotals(b) {
  let urun = 0, cep = HEDIYE;
  for (const [c, q] of Object.entries(b || {})) if (q > 0 && ITEM[c] && !ITEM[c].gift) { urun += ITEM[c].price * q; cep += q; }
  urun = round2(urun);
  return { urun, cep, total: round2(urun + D.hizmet), okMin: urun >= D.minSepet, okCep: cep >= D.cepMin && cep <= D.cepMax };
}
function oneTimeTotals(o = S.oneTime) {
  let urun = 0, cep = 0;
  for (const [c, q] of Object.entries(o || {})) if (q > 0 && ITEM[c] && !ITEM[c].gift) { urun += ITEM[c].price * q; cep += q; }
  return { urun: round2(urun), cep };
}
function recommend() {
  // Öneri kuralları (PDF bölüm 4). Köpeğin boyuna uygun standart içerikten başlar.
  const b = {};
  SELLABLE.forEach((i) => { b[i.code] = qs(i); });
  const size = dogSize(), puppy = ageMonths(S.dog.birth) < 12;
  const big = size === "büyük", mini = size === "mini";
  const toys = S.dog.toys || [];
  const has = (...t) => toys.some((x) => t.includes(x));
  if (big) { b.B = 2; }
  if (S.dog.chew === "guclu") { b.H = 0; b.M = 0; if (big) { b.P = 1; b.O = 1; } else if (mini) b.N = 1; else { b.I = 1; b.G = 1; } }
  if (S.dog.chew === "hafif") { b.F = 0; b.O = 0; b.S = 0; if (mini) b.M = 1; else b.H = 1; }
  if (S.dog.homeFood !== "hayir") { b.C = 0; b.L = 0; b.E = Math.max(b.E, 1); }
  if (S.dog.activity === "cok") { b.A += 1; b.B += 1; }
  if (S.dog.allergies.length) b.D = Math.max(b.D, 1);
  if (toys.length) {
    const likesSoft = has("pelus", "sesli");
    const likesTough = has("dayanikli", "cigneme", "halat", "top", "firlatma", "zeka");
    if (likesSoft && S.dog.chew !== "guclu") { if (mini) b.M = Math.max(b.M, 1); else b.H = Math.max(b.H, 1); }
    if (has("halat") && !mini) b.Q = Math.max(b.Q, 1);
    if (has("zeka")) b.U = Math.max(b.U, 1);
    if (likesTough && !has("halat", "zeka")) { if (mini) b.N = Math.max(b.N, 1); else if (big) b.P = Math.max(b.P, 1); else b.I = Math.max(b.I, 1); }
    if (likesTough && !likesSoft) { b.H = 0; b.M = 0; }
  }
  if (big && ageMonths(S.dog.birth) >= 84) b.R = Math.max(b.R, 1); // 7 yaş+ büyük ırk: eklem destekli ödül
  if (puppy) { b.F = 0; b.G = 0; b.I = 0; b.O = 0; b.P = 0; b.S = 0; if (mini) b.M = 1; else b.H = 1; }
  const no = disliked();
  for (const i of SELLABLE) if (!isAllowed(i) || no.includes(i.code)) b[i.code] = 0;
  const fill = (mini ? ["D", "L", "T", "V", "M", "B"] : big ? ["D", "S", "O", "T", "Q", "B"] : ["D", "G", "F", "T", "H", "B"])
    .filter((x) => isAllowed(ITEM[x]) && !no.includes(x) && !(puppy && ["G", "F", "I", "O", "S"].includes(x)));
  let guard = 0;
  while (fill.length && basketTotals(b).urun < D.minSepet && guard++ < 20) { const c = fill[guard % fill.length]; b[c] += 1; }
  return b;
}
function stdAdjustments() {
  const out = [`Boyuna göre içerik: ${dogSize()} boy kutusu (${dogSize() === "mini" ? "mini ödül, göz bakım mendili, mini peluş, pati balmı" : dogSize() === "büyük" ? "çift kaka torbası, dana kulağı, kalın halat oyuncak" : "dental ödül, doğal kemik, peluş oyuncak"}).`];
  for (const i of SELLABLE) if (qs(i) > 0 && !isAllowed(i)) out.push(`${nm(i)} yerine alerjine uygun, aynı fiyat bandında bir ürün.`);
  if (S.dog.homeFood !== "hayir") out.push("Ev yemeği nedeniyle ödül gramajı azaltılır, diş bakım ürünü öne alınır.");
  if (S.dog.chew === "guclu") out.push("Peluş yerine dayanıklı oyuncak (fiyat değişmez).");
  if (ageMonths(S.dog.birth) < 12) out.push("Yavru: yumuşak ödül ve diş kaşıma oyuncağı.");
  const tp = toyPrefText();
  if (tp) out.push(`Oyuncak tercihi: ${tp}. Oyuncak bu tercihe göre seçilir (fiyat değişmez).`);
  if (S.dog.toyNote) out.push(`Notun kutuyu hazırlayan ekibe iletilir: "${S.dog.toyNote}"`);
  return out;
}
const fmtShort = (d) => pd(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
function notifState() {
  if (!("Notification" in window) || !window.isSecureContext) return "unsupported";
  return Notification.permission;
}
// Yarın veya bugün olan aşılar
function dueReminders() {
  const t = iso(today()), tm = iso(addDays(today(), 1));
  return S.vaccines.map((v, idx) => ({ v, idx })).filter(({ v }) => v.next && v.remind !== false && (v.next === t || v.next === tm))
    .map((x) => ({ ...x, when: x.v.next === t ? "today" : "tomorrow" }));
}
function reminderText(r) {
  return r.when === "today" ? `Bugün ${gen(S.dog.name).replace(/'.*$/, "")} için ${r.v.name} günü.` : `Yarın ${r.v.name} günü (${fmtShort(r.v.next)}).`;
}
function reminderBanner() {
  const due = dueReminders();
  if (!due.length) return "";
  return `<div class="alert remind" role="status"><b>Aşı hatırlatması</b>${due.map((r) => `<div>${esc(reminderText(r))}</div>`).join("")}<div class="tiny" style="margin-top:4px">Randevunu veterinerinle teyit etmeyi unutma.</div></div>`;
}
function notifyDue() {
  if (S.step !== "app" || notifState() !== "granted") return;
  const hour = new Date().getHours();
  let changed = false;
  const old = iso(addDays(today(), -60));
  for (const [k, d] of Object.entries(S.notified || {})) if (!d || d < old) { delete S.notified[k]; changed = true; }
  for (const r of dueReminders()) {
    if (hour < REMIND_HOUR && r.when === "today") continue; // aşı günü bildirimi saat 09:00'dan sonra
    const key = `${r.v.name}|${r.v.next}|${r.when}`;
    if (S.notified[key]) continue;
    S.notified[key] = iso(today()); changed = true;
    showNotif("havcep · aşı hatırlatması", { body: reminderText(r) + " Veterinerinle teyit et.", tag: key, icon: "icon-180.png", badge: "icon-180.png" });
  }
  if (changed) save();
}
// iPhone ve Android'de ana ekrana eklenen uygulama bildirimi yalnızca service worker üzerinden gösterebilir
async function showNotif(title, opts) {
  try {
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (reg && reg.showNotification) { await reg.showNotification(title, opts); return true; }
  } catch (e) { /* aşağıdaki yolu dene */ }
  try { new Notification(title, opts); return true; } catch (e) { return false; }
}
// Telefon takvimi için .ics: tüm gün etkinlik + 1 gün önce ve aşı günü 09:00 alarmı
function icsFor(list) {
  const p = (x) => String(x).replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ev = list.map((v) => {
    const d = v.next.replace(/-/g, ""), e = iso(addDays(pd(v.next), 1)).replace(/-/g, "");
    return ["BEGIN:VEVENT", `UID:havcep-${d}-${norm(v.name).replace(/ /g, "-")}@havcep.local`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, `SUMMARY:${p(`${S.dog.name || "Köpek"}: ${v.name}`)}`,
      `DESCRIPTION:${p("havcep aşı hatırlatması. Tarih ve aşı türü veteriner hekim tarafından belirlenir; tıbbi tavsiye değildir.")}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${p(`Yarın ${v.name}`)}`, `TRIGGER:-PT${24 - REMIND_HOUR}H`, "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${p(`Bugün ${v.name}`)}`, `TRIGGER:PT${REMIND_HOUR}H`, "END:VALARM", "END:VEVENT"].join("\r\n");
  });
  const fold = (line) => { const enc = new TextEncoder(); let out = "", cur = "", n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out += cur + "\r\n "; cur = ""; n = 1; } cur += ch; n += b; } return out + cur; };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//havcep//asi//TR", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n").split("\r\n").map(fold).join("\r\n");
}
async function downloadIcs(list, name) {
  const c = window.claude;
  const dl = c && c.use ? await c.use("downloads").catch(() => null) : null;
  if (dl) {
    window.__lastIcs = icsFor(list);
    try { await dl.save({ filename: name, data: icsFor(list) }); return true; }
    catch (e) { toast(e && e.code === "declined" ? "İndirme iptal edildi." : "Takvim dosyası bu görünümde indirilemiyor; uygulamayı tarayıcıda açmayı dene."); return false; }
  }
  const blob = new Blob([icsFor(list)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  window.__lastIcs = icsFor(list); // test için
  return true;
}
function toyPrefText() {
  const t = (S.dog.toys || []).map((k) => (TOYS.find((x) => x[0] === k) || [k, k])[1].toLocaleLowerCase("tr-TR"));
  const sz = (TOY_SIZES.find((x) => x[0] === S.dog.toySize) || [])[1];
  return [t.join(", "), sz ? `${sz.toLocaleLowerCase("tr-TR")} boy` : ""].filter(Boolean).join(" · ");
}
const monthlyPrice = () => (S.plan === "std" ? D.pStd : basketTotals(S.basket).total);
const nextBoxPrice = () => { const p = paidBox(); return p ? p.total : round2(monthlyPrice() + oneTimeTotals(nextOneTime()).urun); };
const planName = () => (S.plan === "std" ? "Standart" : "Kişiselleştirilmiş");

// Takvim cepleri: ürünler + hediyeler; boş kalan cepler aktivite kartı olur
// Teslim edilen kutunun içeriği sabitlenir: sonradan sepet, kilo ya da plan değişse de elindeki kutunun takvimi değişmez
function snapBox(bk, list, force) {
  if ((S.demoDelivered && !force) || (S.boxes || {})[bk]) return;
  const keys = Object.keys(S.boxes || {}).sort().slice(-2);
  S.boxes = Object.fromEntries([...keys.map((k) => [k, S.boxes[k]]), [bk, list]]);
}
function boxList(bk) {
  if (!S.demoDelivered && S.boxes && S.boxes[bk]) return S.boxes[bk];
  const list = cepList(S.oneTimeFor === bk ? S.oneTime : null);
  if (!S.demoDelivered) { snapBox(bk, list); save(); }
  return list;
}
function cepList(extra) {
  const units = [];
  const b = baseItems();
  for (const src of [b, extra || {}]) for (const [c, q] of Object.entries(src)) if (ITEM[c] && !ITEM[c].gift) for (let k = 0; k < q; k++) units.push(c);
  const target = S.plan === "std" ? Math.max(D.cepStd, units.length + HEDIYE) : Math.min(D.cepMax, Math.max(D.cepMin, units.length + HEDIYE));
  const order = ["W", "H", "M", "I", "N", "P", "Q", "U", "C", "L", "D", "R", "F", "G", "O", "S", "E", "T", "K", "V", "B", "A"];
  units.sort((x, y) => order.indexOf(x) - order.indexOf(y));
  const pockets = units.map((c) => ({ c }));
  let ci = 0;
  while (pockets.length + HEDIYE < target) pockets.push({ card: CARDS[ci++ % CARDS.length] });
  // ürünleri ve kartları dönüşümlü diz, hediyeleri ilk gün ve son güne koy
  const prod = pockets.filter((p) => p.c), cards = pockets.filter((p) => p.card);
  const mixed = [];
  while (prod.length || cards.length) { if (prod.length) mixed.push(prod.shift()); if (cards.length) mixed.push(cards.shift()); }
  const gifts = Array.from({ length: HEDIYE }, () => ({ c: GIFT ? GIFT.code : null, gift: true }));
  if (gifts.length) { mixed.unshift(gifts[0]); for (const g of gifts.slice(1)) mixed.push(g); }
  return mixed;
}
// Elde olan (teslim edilmiş) kutunun teslim tarihi
function currentBoxDate() {
  if (S.demoDelivered) return pd(S.demoDelivered);
  const n = today();
  const d = monthDay(n.getFullYear(), n.getMonth(), S.deliveryDay);
  const cands = [];
  if (S.lastBox) cands.push(pd(S.lastBox));
  // kayıt yoksa bu ayın teslim günü: atlanmadıysa, ödeme anında abonelik sürüyorduysa ve gün sonradan değişmediyse
  const ch = chargeDateOf(d);
  if (d <= n && S.startedAt && pd(S.startedAt) <= ch && S.skipDate !== iso(d) && !(S.cancelledAt && pd(S.cancelledAt) < ch) && !(S.dayChangedAt && pd(S.dayChangedAt) > ch)) cands.push(d);
  const ok = cands.filter((x) => x <= n && n < addDays(x, 31)).sort((a, b) => b - a);
  return ok[0] || null;
}

/* ------------------------------------------------------------ SVG */
const DOG = `<svg viewBox="0 0 120 120" class="avatar" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#EFE6D2"/><ellipse cx="34" cy="50" rx="13" ry="22" fill="#8A5A3B" transform="rotate(-20 34 50)"/><ellipse cx="86" cy="50" rx="13" ry="22" fill="#8A5A3B" transform="rotate(20 86 50)"/><ellipse cx="60" cy="64" rx="27" ry="25" fill="#C98B5E"/><ellipse cx="60" cy="76" rx="15" ry="11" fill="#F2DCC4"/><circle cx="50" cy="60" r="3.6" fill="#1F2A26"/><circle cx="70" cy="60" r="3.6" fill="#1F2A26"/><ellipse cx="60" cy="71" rx="5.5" ry="4" fill="#1F2A26"/></svg>`;
const IC = {
  takvim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  kutu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
  asi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 3l4 4M19 5l-9 9M14 6l4 4M8 12l4 4-4 4-4-4zM4 20l2-2"/></svg>',
  profil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  abone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/></svg>',
};


/* ------------------------------------------------------------ cep çizimleri (kodla çizilmiş, telifsiz) */
const POCKET_ICON = {
  A: '<rect x="12" y="12" width="24" height="24" rx="12" fill="#5E8C61"/><circle cx="24" cy="24" r="5" fill="#F7F1E3"/><path d="M36 24h6v8" stroke="#5E8C61" stroke-width="3" fill="none" stroke-linecap="round"/>',
  B: '<rect x="9" y="15" width="30" height="20" rx="5" fill="#8DB6C9"/><rect x="17" y="11" width="14" height="8" rx="3" fill="#F7F1E3" stroke="#8DB6C9" stroke-width="2"/><path d="M14 27h20" stroke="#F7F1E3" stroke-width="2" stroke-linecap="round"/>',
  C: '<path d="M14 30c-4 0-5-6-1-7-2-4 3-7 6-4l10-6c0-4 6-5 7-1 4 0 5 6 1 7 2 4-3 7-6 4l-10 6c0 4-6 5-7 1z" fill="#D9A15B"/>',
  D: '<circle cx="18" cy="20" r="6" fill="#B5643C"/><circle cx="30" cy="18" r="5" fill="#C98B5E"/><circle cx="26" cy="30" r="7" fill="#A0522D"/>',
  E: '<rect x="10" y="20" width="28" height="8" rx="4" fill="#6FA37B" transform="rotate(-25 24 24)"/><path d="M16 26l4-2M22 23l4-2M28 20l4-2" stroke="#F7F1E3" stroke-width="2" stroke-linecap="round" transform="rotate(-0 24 24)"/>',
  F: '<path d="M13 31c-4 0-5-6-1-7-2-4 3-7 6-4l12-7c0-4 6-5 7-1 4 0 5 6 1 7 2 4-3 7-6 4l-12 7c0 4-6 5-7 1z" fill="#EAD7B7" stroke="#C9A777" stroke-width="2"/>',
  G: '<rect x="14" y="10" width="20" height="28" rx="8" fill="#B56A4A"/><path d="M14 18h20M14 24h20M14 30h20" stroke="#8A4A30" stroke-width="2"/>',
  H: '<circle cx="24" cy="27" r="10" fill="#C98B5E"/><circle cx="16" cy="16" r="5" fill="#C98B5E"/><circle cx="32" cy="16" r="5" fill="#C98B5E"/><circle cx="24" cy="23" r="7" fill="#E0B48A"/><circle cx="21" cy="21" r="1.6" fill="#1F2A26"/><circle cx="27" cy="21" r="1.6" fill="#1F2A26"/><ellipse cx="24" cy="25.5" rx="2.2" ry="1.6" fill="#1F2A26"/>',
  I: '<circle cx="24" cy="24" r="13" fill="none" stroke="#D9822B" stroke-width="7"/><circle cx="24" cy="24" r="13" fill="none" stroke="#B4661C" stroke-width="2" stroke-dasharray="3 4"/>',
  J: '<rect x="10" y="20" width="28" height="18" rx="3" fill="#D9822B"/><rect x="8" y="15" width="32" height="7" rx="2" fill="#E89A4A"/><path d="M24 15v23" stroke="#F7F1E3" stroke-width="4"/><path d="M24 15c-3-6-10-6-8-1 1 2 5 2 8 1zM24 15c3-6 10-6 8-1-1 2-5 2-8 1z" fill="#F7F1E3"/>',
  K: '<rect x="10" y="16" width="28" height="18" rx="5" fill="#B9D3E0"/><circle cx="24" cy="25" r="5" fill="#F7F1E3"/><circle cx="24" cy="25" r="2" fill="#5D8AA8"/>',
  L: '<circle cx="15" cy="20" r="4" fill="#C98B5E"/><circle cx="25" cy="17" r="4" fill="#B5643C"/><circle cx="33" cy="24" r="4" fill="#C98B5E"/><circle cx="20" cy="29" r="4" fill="#A0522D"/><circle cx="29" cy="32" r="4" fill="#C98B5E"/>',
  M: '<circle cx="24" cy="28" r="7" fill="#E0B48A"/><circle cx="18" cy="20" r="3.5" fill="#E0B48A"/><circle cx="30" cy="20" r="3.5" fill="#E0B48A"/><circle cx="24" cy="25" r="5" fill="#F0CFA8"/><circle cx="22" cy="24" r="1.1" fill="#1F2A26"/><circle cx="26" cy="24" r="1.1" fill="#1F2A26"/>',
  N: '<path d="M18 12h12l-2 7 5 8-3 10H18l-3-10 5-8z" fill="#C0392B"/><circle cx="24" cy="13" r="3" fill="#8E2A1F"/>',
  O: '<path d="M10 33c8-2 20-14 26-22" stroke="#B5643C" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M14 31c6-2 16-11 21-18" stroke="#D9A15B" stroke-width="1.5" fill="none"/>',
  P: '<path d="M15 9h18l-3 9 7 10-4 13H15l-4-13 7-10z" fill="#C0392B"/><circle cx="24" cy="10" r="4" fill="#8E2A1F"/>',
  Q: '<path d="M10 24c4-6 8 6 12 0s8 6 12 0" stroke="#8DB6C9" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="9" cy="24" r="5" fill="#D9822B"/><circle cx="39" cy="24" r="5" fill="#D9822B"/>',
  R: '<path d="M12 30c-4 0-5-6-1-7-2-4 3-7 6-4l12-7c0-4 6-5 7-1 4 0 5 6 1 7 2 4-3 7-6 4l-12 7c0 4-6 5-7 1z" fill="#8DB6C9"/><path d="M22 20h4M24 18v4" stroke="#fff" stroke-width="2"/>',
  S: '<path d="M14 12c10-2 22 6 20 18-1 7-9 9-14 6-6-3-11-12-6-24z" fill="#C98B5E"/><path d="M18 17c6 0 12 5 12 11" stroke="#A0522D" stroke-width="2" fill="none"/>',
  T: '<rect x="21" y="8" width="6" height="26" rx="3" fill="#5E8C61"/><rect x="19" y="32" width="10" height="8" rx="2" fill="#DCE7E1" stroke="#5E8C61" stroke-width="2"/><rect x="31" y="20" width="8" height="18" rx="3" fill="#8DB6C9"/>',
  U: '<rect x="9" y="9" width="30" height="30" rx="8" fill="#E89A4A"/><path d="M15 17h18M15 24h18M15 31h18" stroke="#F7C58F" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 4"/>',
  V: '<rect x="15" y="16" width="18" height="20" rx="4" fill="#F7F1E3" stroke="#5E8C61" stroke-width="2.5"/><rect x="14" y="12" width="20" height="6" rx="2" fill="#5E8C61"/><circle cx="24" cy="27" r="3" fill="#D9822B"/><circle cx="20" cy="23" r="1.4" fill="#D9822B"/><circle cx="28" cy="23" r="1.4" fill="#D9822B"/>',
  W: '<path d="M14 10h12v16c0 2 2 3 4 3h6a4 4 0 014 4v3H12a2 2 0 01-2-2V14a4 4 0 014-4z" fill="#C0392B"/><path d="M10 34h30v3H10z" fill="#1F2A26"/><path d="M14 16h12M14 21h12" stroke="#F7F1E3" stroke-width="2"/>',
  card: '<rect x="11" y="9" width="26" height="30" rx="4" fill="#F7F1E3" stroke="#2E5E4E" stroke-width="2.5"/><path d="M24 17l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.9-3.8 5.4-.8z" fill="#D9822B"/>',
};
const picon = (k, size = 40) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${POCKET_ICON[k] || POCKET_ICON.card}</svg>`;
const FACE = {
  bayildi: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 13.5c1 2.5 3 3.5 4.5 3.5s3.5-1 4.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="9.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="9.5" r="1.3" fill="currentColor"/></svg>',
  idare: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 15h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="9.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="9.5" r="1.3" fill="currentColor"/></svg>',
  sevmedi: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 16.5c1-2 3-3 4.5-3s3.5 1 4.5 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="9.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="9.5" r="1.3" fill="currentColor"/></svg>',
};
const LOCK = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const BOX_ART = `<svg viewBox="0 0 160 110" class="boxart" aria-hidden="true"><ellipse cx="80" cy="102" rx="62" ry="6" fill="#000" opacity=".12"/><rect x="22" y="30" width="116" height="68" rx="10" fill="#F7F1E3"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${30 + (i % 5) * 21}" y="${40 + Math.floor(i / 5) * 27}" width="17" height="21" rx="4" fill="${i === 3 ? "#D9822B" : i % 3 ? "#E9DFC9" : "#DCE7E1"}"/>`).join("")}<rect x="16" y="20" width="128" height="16" rx="6" fill="#D9822B"/><path d="M80 20v78" stroke="#F7C58F" stroke-width="7" opacity=".9"/><path d="M80 20c-8-14-26-14-22-3 3 6 14 5 22 3zM80 20c8-14 26-14 22-3-3 6-14 5-22 3z" fill="#F7C58F"/></svg>`;
function greeting() { const h = new Date().getHours(); return h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar"; }
const pocketTitle = (p) => p.card ? p.card[0] : p.gift ? "Özel hediye" : ITEM[p.c].name.split("(")[0].trim();
const pocketKind = (p) => p.card ? "Aktivite kartı" : p.gift ? "Hediye" : ({ ihtiyac: "İhtiyaç", odul: "Ödül", cigneme: "Çiğneme", bakim: "Bakım", oyuncak: "Oyuncak" }[ITEM[p.c].cat] || "Ürün");
const pocketIconKey = (p) => (p.card ? "card" : p.c);
// Son puanı "Sevmedi" olan ödül, çiğneme ve oyuncaklar (önerilen sepete konmaz)
function disliked() {
  const last = {};
  for (const k of Object.keys(S.ratings || {}).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) { const c = (S.rcode || {})[k]; if (c && ITEM[c]) last[c] = S.ratings[k]; }
  return Object.keys(last).filter((c) => last[c] === "sevmedi" && ["odul", "cigneme", "oyuncak"].includes(ITEM[c].cat));
}
function favorites() {
  const out = {};
  for (const [k, v] of Object.entries(S.ratings || {})) { const c = (S.rcode || {})[k]; if (v === "bayildi" && c && ITEM[c] && !ITEM[c].gift) out[c] = true; }
  return Object.keys(out).map((c) => ITEM[c]).filter((i) => isAllowed(i));
}
/* ------------------------------------------------------------ Advent Secret Box (Aralık, tek seferlik; içerik gösterilmez) */
const ADV_MAX = 5;
/* ---------------------------------------------- satıcı bilgileri ve yasal metinler
   Boş alanlar uygulamada "[eklenecek]" görünür. Gerçek bilgilerle doldurulmalı. */
const COMPANY = { unvan: "", adres: "", mersis: "", vergi: "", eposta: "", tel: "", kep: "" };
const DOC_DRAFT = `<div class="alert warn">TASLAK. Bu metin uygulamanın nasıl çalıştığına göre hazırlanmış bir başlangıçtır; hukuki görüş değildir. Yayına almadan önce bir hukukçuya inceletilmeli ve köşeli parantezli yerler doldurulmalıdır.</div>`;
const co = (v, l) => (v ? esc(v) : `[${l}]`);
const DOCS = {
  aydinlatma: ["Aydınlatma metni", () => `${DOC_DRAFT}
<div class="card doc"><h3>Kişisel verilerin işlenmesine ilişkin aydınlatma metni</h3>
<p><b>Veri sorumlusu:</b> ${co(COMPANY.unvan, "şirket unvanı")}, ${co(COMPANY.adres, "adres")} (bundan sonra "havcep").</p>
<p><b>İşlenen veriler:</b> Ad-soyad ve iletişim bilgileri (e-posta, telefon), teslimat adresi; köpeğine ait bilgiler (adı, ırkı, doğum tarihi, kilo, pati ölçüsü, alerjiler, aşı kayıtları, tercihler); sipariş, abonelik ve ödeme işlem bilgileri (kart bilgisi havcep'te saklanmaz, ödeme kuruluşunda işlenir); destek yazışmaları; uygulama kullanım bilgileri.</p>
<p><b>Amaçlar:</b> Aboneliğin kurulması ve yürütülmesi, kutunun köpeğine göre hazırlanması ve teslimi, ödemenin alınması, aşı hatırlatmaları, müşteri desteği, yasal yükümlülüklerin yerine getirilmesi; izin vermen hâlinde kampanya ve yenilik iletileri.</p>
<p><b>Hukuki sebepler:</b> [Hukukçu tarafından her amaç için ayrı ayrı belirlenecek; ör. sözleşmenin kurulması ve ifası, hukuki yükümlülük, meşru menfaat, açık rıza.]</p>
<p><b>Aktarım:</b> Kargo ve lojistik firmaları, ödeme kuruluşu (iyzico/PayTR), barındırma ve e-posta/SMS hizmet sağlayıcıları, İleti Yönetim Sistemi ve yetkili kamu kurumları ile, yalnızca yukarıdaki amaçlar için gerekli ölçüde. [Yurt dışında sunucu kullanılıyorsa ayrıca belirtilecek.]</p>
<p><b>Toplama yöntemi:</b> Uygulama ve web sitesindeki formlar, destek yazışmaları, ödeme kuruluşu.</p>
<p><b>Saklama süresi:</b> [Veri türüne göre belirlenecek.]</p>
<p><b>Hakların:</b> 6698 sayılı Kanun'un 11. maddesi kapsamında; verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini ya da silinmesini isteme, aktarıldığı kişileri öğrenme, itiraz etme ve zararın giderilmesini isteme haklarına sahipsin.</p>
<p><b>Başvuru:</b> ${co(COMPANY.eposta, "e-posta")} ${COMPANY.kep ? "· KEP: " + esc(COMPANY.kep) : "· [KEP adresi]"} ya da ${co(COMPANY.adres, "posta adresi")}.</p>
<p class="tiny mut">Prototip notu: Bu sürümde veriler yalnızca bu cihazda tutulur, sunucuya gönderilmez.</p></div>`],
  sartlar: ["Abonelik şartları", () => `${DOC_DRAFT}
<div class="card doc"><h3>Abonelik ve otomatik yenileme şartları</h3>
<p><b>1. Abonelik:</b> Aylık abonelik, sen iptal edene kadar her ay otomatik yenilenir. Standart paket aylık ${tl(D.pStd, 0)}; Kişiselleştirilmiş pakette tutar seçtiğin ürünlere göre hesaplanır ve kutu ekranında gösterilir.</p>
<p><b>2. Ödeme:</b> Her teslimattan ${LOCK_DAYS} gün önce kayıtlı kartından o ayın tutarı çekilir ve kutu o gün kilitlenir. Kilitli kutuda yapılan değişiklikler bir sonraki kutuya geçer.</p>
<p><b>3. Atlama, ara verme ve iptal:</b> Profil &gt; Abonelik'ten bir ay atlayabilir, 2 ay ara verebilir ya da iptal edebilirsin. İptal, ödemesi henüz alınmamış kutular için geçerlidir; ödemesi alınmış kutu gönderilir ve son kutun olur.</p>
<p><b>4. Fiyat değişikliği:</b> Standart paket fiyatı değişirse yeni fiyat uygulanmadan önce [süre] önce bildirilir. Kişiselleştirilmiş pakette öneriler yalnızca sen onaylarsan fiyatı değiştirir.</p>
<p><b>5. Cayma hakkı ve istisnaları:</b> [Hukukçu tarafından doldurulacak.]</p>
<p><b>6. Advent Secret Box:</b> Abonelikten bağımsız, tek seferlik bir satıştır. İçeriği gizlidir; ${fmtDate(advSeason().cutoff)} tarihine kadar ücretsiz iptal edilebilir.</p>
<p><b>7. Satıcı:</b> ${co(COMPANY.unvan, "şirket unvanı")}, ${co(COMPANY.adres, "adres")}, ${co(COMPANY.eposta, "e-posta")}, ${co(COMPANY.tel, "telefon")}.</p></div>`],
  sirket: ["Şirket bilgileri", () => `<div class="card">${[["Unvan", COMPANY.unvan], ["Adres", COMPANY.adres], ["MERSİS no", COMPANY.mersis], ["Vergi dairesi / no", COMPANY.vergi], ["E-posta", COMPANY.eposta], ["Telefon", COMPANY.tel], ["KEP adresi", COMPANY.kep], ["WhatsApp destek", SUPPORT.wa ? "+" + SUPPORT.wa : ""]].map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v ? esc(v) : '<span class="mut">[eklenecek]</span>'}</b></div>`).join("")}</div>`],
};
function docScreen() { const [t, body] = DOCS[S._doc]; return shell(t, `${body()}<button type="button" class="btn ghost" data-go="__docBack" style="margin-top:12px">${S.step === "app" ? "Ayarlar'a dön" : "Kayda dön"}</button>`, { back: "__docBack", nav: S.step === "app" }); }
// Onay kutuları: bazı tarayıcılar yalnızca "change" gönderir; ikisi birden gelirse ikinci kez işlenmez
function onCheck(e) {
  const id = e.target.id, v = e.target.checked;
  if (id === "ckRenew" || id === "ckKvkk" || id === "ckMkt") {
    S["_" + id] = v; const f = $("#finish"); if (f) { f.disabled = !finishOk(); $("#addrHint").textContent = finishHint(); }
    return true;
  }
  if (id === "mMail" || id === "mSms") {
    const k = id === "mMail" ? "mail" : "sms";
    if (!!(S.consent || {})[k] === v) return true;
    S.consent = { ...S.consent, [k]: v, mktAt: iso(today()) }; save(); render();
    toast(v ? "İzin verildi." : (k === "mail" ? "E-posta" : "SMS") + " pazarlama iletilerinden çıktın.");
    return true;
  }
  return false;
}
document.addEventListener("change", (e) => { if (e.target && e.target.type === "checkbox") onCheck(e); });
// Kutum'daki katlanır içerik: ekran yeniden çizilince açık/kapalı durumu korunur
document.addEventListener("toggle", (e) => { if (e.target && e.target.classList && e.target.classList.contains("contents")) S._openContents = e.target.open; }, true);
const finishOk = () => S.address.trim().length >= 10 && !!S._ckRenew && !!S._ckKvkk;
const finishHint = () => (S.address.trim().length < 10 ? "Devam etmek için adresi yaz." : !S._ckRenew || !S._ckKvkk ? "Devam etmek için otomatik yenileme ve aydınlatma metni kutularını işaretle." : "");
const validEmail = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const validPhone = (v) => !v || /^(\+?90|0)?5\d{9}$/.test(String(v).replace(/[\s()-]/g, ""));
const contactHint = () => { const c = S.contact || {}, k = S.consent || {}; return !validEmail(c.email) ? "E-posta adresi eksik ya da hatalı görünüyor." : !validPhone(c.phone) ? "Telefon numarası 05xx xxx xx xx biçiminde olmalı." : k.mail && !c.email ? "Kampanya e-postalarına izin verdin; almak için e-posta adresini yaz." : k.sms && !c.phone ? "Kampanya SMS'lerine izin verdin; almak için telefonunu yaz." : "Yazdıkların otomatik kaydedilir."; };
/* ---------------------------------------------- WhatsApp destek hattı
   Numara uluslararası biçimde, başında + ve boşluk olmadan yazılır (ör. 905xxxxxxxxx). Boşken düğmeler uyarı verir.
   Çalışma saatleri TAHMİN; gerçek saatlerle değiştirilmeli. */
const SUPPORT = { wa: "", hours: "Hafta içi 09:00-18:00" };
const SUPPORT_TOPICS = [
  ["eksik", "Eksik ya da hasarlı ürün", "Kutumda eksik ya da hasarlı ürün var."],
  ["teslim", "Kutu ve teslimat", "Kutumun teslimatıyla ilgili bir sorum var."],
  ["abone", "Abonelik ve ödeme", "Aboneliğim ya da ödemem hakkında bir sorum var."],
  ["soru", "Başka bir soru", "Bir sorum var."],
];
function supportText(k) {
  const t = SUPPORT_TOPICS.find((x) => x[0] === k) || SUPPORT_TOPICS[3];
  const box = S.step === "app" ? (currentBoxDate() ? `${fmtDate(currentBoxDate())} kutusu` : `sıradaki kutu ${fmtDate(nextDelivery())}`) : "";
  return `Merhaba havcep, ${t[2]}\nKonu: ${t[1]}\nKöpeğim: ${S.dog.name || "-"}${S.plan ? `\nPaket: ${planName()}` : ""}${box ? `\nKutu: ${box}` : ""}${k === "eksik" ? "\nEksik/hasarlı ürün: \n(Fotoğrafını da ekleyebilirsin.)" : ""}`;
}
const supportUrl = (k) => `https://wa.me/${SUPPORT.wa}?text=${encodeURIComponent(supportText(k))}`;
function supportCard() {
  return `<h2 class="sec">Destek</h2><div class="card support"><div class="row" style="gap:10px;align-items:center"><span class="waic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.8 8.3c.3-.6.6-.6.9-.6h.6c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .5-.1.6l-.5.6c.6 1.1 1.5 2 2.6 2.6l.6-.5c.2-.2.4-.2.6-.1l1.7.7c.3.1.4.3.4.5v.6c0 .3 0 .6-.6.9-.6.3-1.9.6-4-.9-2-1.4-3.2-3.4-3.4-4.3-.2-.9.2-1.6.4-2.2z" fill="currentColor"/></svg></span>
<div style="flex:1"><h3 style="margin:0">WhatsApp destek hattı</h3><p class="tiny mut">${SUPPORT.hours}. Konuyu seç; mesajın köpeğinin ve kutunun bilgisiyle hazır açılır.</p></div></div>
<div class="sup">${SUPPORT_TOPICS.map(([k, l]) => (SUPPORT.wa ? `<a class="btn sm ghost" href="${supportUrl(k)}" target="_blank" rel="noopener" data-sup="${k}">${l}</a>` : `<button type="button" class="btn sm ghost" data-sup="${k}">${l}</button>`)).join("")}</div></div>`;
}
// Secret Box yalnızca satış döneminde satılır (TAHMİN: 1 Ekim - 20 Kasım; kampanya takvimine göre buradan değiştirilir).
// Bu dönemde uygulama her açıldığında bir kez "Satın al" duyurusu çıkar.
const ADV_SALE = { from: "10-01", to: "11-20" };
const advSaleOpen = () => { if (S._advDemo) return true; const md = iso(today()).slice(5); return md >= ADV_SALE.from && md <= ADV_SALE.to; };
const advMine = () => (S.advOrders || []).filter((o) => o.year === advSeason().year);
function promoSheet() {
  const se = advSeason();
  return `<button type="button" class="tourbg" id="promoNo" aria-label="Duyuruyu kapat" tabindex="-1"></button><div class="tour promo" role="dialog" aria-modal="true" aria-labelledby="promoT">
<div class="tourhead"><span class="tiny mut">Sınırlı süre · ${fmtDate(se.cutoff)} tarihine kadar</span><button type="button" class="link sm" id="promoX">Kapat</button></div>
<div class="promoart">${BOX_ART}</div>
<h2 id="promoT">Aralık ${se.year} Advent Secret Box</h2>
<p>24 cep, 1-24 Aralık her gün bir sürpriz. İçinde ne olduğu, cebi açana kadar gizli.</p>
<p class="promoprice"><b>${tl(D.pAdv, 0)}</b> <span class="tiny mut">/ adet · kargo dahil</span></p>
<div class="tourfoot"><button type="button" class="btn sm ghost" id="promoLater">Şimdi değil</button><button type="button" class="btn sm" id="promoBuy">Satın al</button></div></div>`;
}
const advDemoLink = () => `<p class="center demo" style="margin-top:14px">${advSaleOpen() && !S._advDemo ? "" : `<button type="button" class="link sm mut2" id="advDemo">${S._advDemo ? "Demo: satış dönemi görünümünü kapat" : "Demo: Secret Box satış dönemi"}</button>`}<button type="button" class="link sm mut2" id="advCalDemo">${S._advCal ? "Demo: Advent takvimini kapat" : "Demo: Advent takvimi (Aralık 5. gün)"}</button></p>`;
// "9 Ocak'a kadar", "3 Ekim'e kadar": ay adının son ünlüsüne göre ek
const kadar = (d) => { const t = fmtShort(d); return `${t}${/(Eylül|Ekim)$/.test(t) ? "'e" : "'a"} kadar`; };
// Advent takvimi yalnızca Secret Box'ı kendi köpeği için alanlara: 28 Kasım - 31 Aralık arası (demo ile her zaman)
const ADV_SALE_TEXT = "1 Ekim - 20 Kasım";
function advCalYear() {
  if (S._advCal) return S._advCal.y;
  const t = today(), y = t.getFullYear(), inWin = t.getMonth() === 11 || (t.getMonth() === 10 && t.getDate() >= 28);
  return inWin && (S.advOrders || []).some((o) => o.year === y && o.forWhom === "ben") ? y : null;
}
const advDay = (y) => (S._advCal ? S._advCal.day : today().getMonth() === 11 && today().getFullYear() === y ? today().getDate() : 0);
// Kutum'un başındaki Advent kartı. primary: bugünün hediyesi açılmamışsa ana eylem odur.
function adventEntry() {
  const y = advCalYear(); if (!y) return { html: "", primary: false };
  const day = advDay(y), o = S.advOpened || {};
  if (day < 1) return { html: `<div class="card adve"><p class="tiny mut">Advent Secret Box</p><h3 style="margin:2px 0">Takvimin yolda</h3><p class="small mut">1 Aralık'ta ilk cep açılır. 24 gün boyunca her gün bir hediye.</p></div>`, primary: false };
  const last = Math.min(day, 24), openedN = Object.keys(o).filter((k) => k.startsWith(y + ":")).length, todayOpen = day > 24 || !!o[`${y}:${day}`];
  return { primary: !todayOpen, html: `<div class="card adve"><div class="row" style="gap:12px;align-items:center"><div style="flex:1"><p class="tiny mut">Advent Secret Box · ${day > 24 ? "tamamlandı" : `${day}. gün`}</p>
<h3 style="margin:2px 0">${todayOpen ? (openedN < last ? `${last - openedN} hediye açılmayı bekliyor` : "Bugünün hediyesi açıldı") : "Bugünün hediyesi seni bekliyor"}</h3>
<div class="prog" role="progressbar" aria-label="Açılan hediyeler" aria-valuenow="${openedN}" aria-valuemin="0" aria-valuemax="24"><span style="width:${Math.round((openedN / 24) * 100)}%"></span></div><p class="tiny mut">${openedN}/24 açıldı</p></div></div>
<button type="button" class="btn ${todayOpen ? "ghost" : ""}" data-tab="takvim" id="toCeps" style="margin-top:10px">${todayOpen ? "Advent takvimine bak" : `${day}. günün hediyesini aç`}</button></div>` };
}
function advSeason(year) {
  const t = today(); let y = year || t.getFullYear();
  if (!year && t > new Date(y, 10, 20)) y += 1; // sipariş son günü 20 Kasım; sonrası gelecek yılın ön siparişi
  return { year: y, cutoff: new Date(y, 10, 20), ship: new Date(y, 10, 28) };
}
const SIZE_LABEL = { mini: "Mini (10 kg altı)", orta: "Orta (10-25 kg)", "büyük": "Büyük (25 kg üstü)" };
function advCard() {
  const se = advSeason();
  const mine = (S.advOrders || []).filter((o) => o.year === se.year);
  const canCancel = today() <= se.cutoff;
  if (!advSaleOpen() && !mine.length) return "";
  return `<div class="card advc"><div class="row" style="gap:12px;align-items:center"><div style="flex:1"><p class="tiny mut">${today().getFullYear() < se.year ? "Ön sipariş" : "Sipariş açık"}</p>
<h3 style="margin:2px 0">Aralık ${se.year} Advent Secret Box</h3><p class="small mut">24 cepli takvim: 1-24 Aralık her gün bir cep. İçinde ne olduğu sürpriz; her cebi açınca görürsün. Kargo dahil.</p>
<p style="margin-top:6px"><b>${tl(D.pAdv, 0)}</b> <span class="tiny mut">/ adet</span></p></div>${BOX_ART}</div>
${mine.map((o) => `<div class="advo"><div><b>${o.qty} × ${o.forWhom === "ben" ? esc(S.dog.name) + " için" : "Hediye: " + esc(o.name)}</b><p class="tiny mut">${SIZE_LABEL[o.size]} · ${fmtShort(se.ship)} kargoya verilir · ${tl(o.total)}</p></div>${canCancel ? `<button type="button" class="link sm" data-advcancel="${o.id}">İptal et</button>` : ""}</div>`).join("")}
<button type="button" class="btn ${mine.length ? "ghost" : ""}" id="advOpen" style="margin-top:10px">${mine.length ? "Bir tane daha sipariş ver" : "Sipariş ver"}</button>
<p class="tiny mut center" style="margin-top:6px">Son sipariş ve ücretsiz iptal: ${fmtDate(se.cutoff)}. Abonelikten bağımsızdır.</p></div>`;
}
function advForm() {
  const se = advSeason();
  const forWhom = S._advFor || "ben", qty = S._advQty || 1;
  const size = forWhom === "ben" ? dogSize() : (S._advSize || "orta");
  return shell("Advent Secret Box", `
<div class="hello wait"><div><p class="tiny">Aralık ${se.year}</p><h2>Advent Secret Box</h2><p class="small">${fmtDate(se.ship)} kargoya verilir, 1 Aralık'tan önce kapında.</p></div>${BOX_ART}</div>
<label class="f">Kimin için?</label><div class="seg mode">${[["ben", `${esc(S.dog.name)} için`], ["hediye", "Hediye olarak"]].map(([k, l]) => `<button type="button" class="${forWhom === k ? "on" : ""}" data-advfor="${k}" aria-pressed="${forWhom === k}">${l}</button>`).join("")}</div>
${forWhom === "hediye" ? `<label class="f" for="advName">Hediye edilecek köpeğin adı</label><input id="advName" maxlength="30" value="${esc(S._advName || "")}" placeholder="Örn. Boncuk">
<label class="f">Köpeğin boyu</label><div class="chips">${Object.keys(SIZE_LABEL).map((k) => chip(SIZE_LABEL[k], size === k, `data-advsize="${k}"`)).join("")}</div>
<label class="f" for="advAddr">Teslimat adresi</label><textarea id="advAddr" rows="2" maxlength="200" placeholder="Mahalle, sokak, no, ilçe, il">${esc(S._advAddr || "")}</textarea>
<label class="f" for="advNote">Hediye notu (isteğe bağlı)</label><input id="advNote" maxlength="80" value="${esc(S._advNote || "")}" placeholder="Kutuya kartla eklenir">`
  : `<p class="small mut" style="margin-top:8px">Kutu ${esc(gen(S.dog.name))} boyuna (${size} boy) ve alerjilerine uygun hazırlanır; içindekiler sürpriz. Teslimat adresi: ${esc(S.address)}</p>`}
<label class="f">Adet</label><div class="stp"><button type="button" data-advq="-1" ${qty <= 1 ? "disabled" : ""} aria-label="Azalt">−</button><b aria-live="polite">${qty}</b><button type="button" data-advq="1" ${qty >= ADV_MAX ? "disabled" : ""} aria-label="Artır">+</button></div>
<p class="tiny err" id="advErr" role="alert">${esc(S._advErr || "")}</p>
<div class="sumbar"><div class="t"><span>${qty} × ${tl(D.pAdv, 0)} · kargo dahil</span><b>${tl(D.pAdv * qty, 0)}</b></div>
<button type="button" class="btn" id="advOrder">Siparişi onayla</button><p class="tiny mut center">Prototip: ödeme alınmaz. Canlı sürümde kart ile ödenir. ${fmtDate(se.cutoff)} tarihine kadar ücretsiz iptal.</p></div>`, { back: "__advBack" });
}
function keepAdvForm() {
  for (const [id, k] of [["advName", "_advName"], ["advAddr", "_advAddr"], ["advNote", "_advNote"]]) { const e = $("#" + id); if (e) S[k] = e.value; }
}
function nextBoxCard() {
  if (S.status === "cancelled" && !S.paidFor) return `<div class="card nextbox"><p class="tiny mut">Abonelik</p><h3 style="margin:2px 0">İptal edildi</h3><p class="small mut">Yeni kutu gönderilmez. Aşı hatırlatmaların ve profilin çalışmaya devam eder.</p><button type="button" class="btn sm" id="reactivate" style="margin-top:10px">Aboneliği yeniden başlat</button></div>`;
  const nd = nextDelivery(), days = Math.max(0, Math.round((nd - today()) / 864e5));
  return `<div class="card nextbox"><div class="row" style="justify-content:space-between;align-items:center">
<div><p class="tiny mut">Sıradaki kutu</p><h3 style="margin:2px 0">${fmtShort(nd)}</h3><p class="tiny mut">${planName()} · ${tl(nextBoxPrice())}${oneTimeTotals(nextOneTime()).cep ? " (tek seferlikler dahil)" : ""}</p></div>
<div class="count"><b>${days}</b><span>gün</span></div></div>
${S.status === "cancelled" ? `<p class="tiny mut" style="margin-top:8px">Abonelik iptal edildi; ödemesi alınan bu kutu son kutundur.</p>` : `<div class="row" style="margin-top:10px">${S.plan === "kis" ? `<button type="button" class="btn sm ghost" id="editBox">Kutunu düzenle</button>` : ""}<button type="button" class="btn sm ghost" id="addOnce">Tek seferlik ekle</button></div>`}</div>`;
}

/* ------------------------------------------------------------ parçalar */
/* ---------------------------------------------- puanlar ve 12 aylık yarışma */
// Sezon tarihleri kampanya takvimine göre buradan değiştirilir.
// 1. sezon 1 Aralık 2026'da başlar; sonraki her sezon 1 Aralık'ta kendiliğinden başlar, 30 Kasım'da biter.
const SEASON_Y0 = 2026;
function seasonAt(d = today()) {
  const x = pd(d); const y = Math.max(SEASON_Y0, x.getMonth() === 11 ? x.getFullYear() : x.getFullYear() - 1);
  return { no: y - SEASON_Y0 + 1, start: `${y}-12-01`, end: `${y + 1}-11-30` };
}
const VAC_CAP = 10; // sezonda puan veren en fazla aşı kaydı
// [anahtar, başlık, puan, ayrıntılı açıklama, gidilecek sekme, düğme yazısı]
const RULES = [
  ["kutu", "Aylık kutu", "100", "Aboneliğin her ay devam ettiğinde, kutun teslim tarihine geldiği gün puan otomatik eklenir; senin bir şey yapman gerekmez. Ara verdiğin ya da atladığın ay kutu gelmediği için o ay bu puan yazılmaz.", "abone", "Aboneliğime git"],
  ["seri", "3 ay kesintisiz", "150", "Üç kutu art arda, araya atlanan ya da ara verilen ay girmeden teslim alınırsa bonus eklenir. 3., 6., 9. ve 12. kutuda tekrar kazanılır; yani sezon boyunca kesintisiz devam eden bir abone 4 kez, toplam 600 bonus puan alır.", "abone", "Aboneliğime git"],
  ["asiyap", "Aşı yapıldı", "50", "Aşılar sayfasında tarihi girilmiş bir aşıya 3 gün kala kartında \"Yapıldı olarak işaretle\" düğmesi çıkar. Aşı günü ile 7 gün sonrası arasında işaretlersen 50, daha geç (60 güne kadar) işaretlersen 25 puan alırsın. İşaretleyince bir sonraki aşı tarihi sorulur; karnede yazan tarihi girersen yeni hatırlatma kurulur. Aynı aşı 30 gün içinde ikinci kez puan getirmez.", "asi", "Aşılarıma git"],
  ["vac", "Aşı kaydı", "20", "Aşılar sayfasında \"+ Aşı ekle\" ile geçmişte yapılmış bir aşıyı yapıldığı tarihle birlikte eklediğinde puan alırsın. Böylece karnedeki eski aşıları uygulamaya taşımak da ödüllenir. Sezon boyunca en çok 10 kayıt puan getirir; aynı aşının aynı tarihli kaydı bir kez sayılır.", "asi", "Aşı ekle"],
  ["cep", "Advent cebi", "5", "Advent Secret Box'ı kendi köpeğin için aldıysan 1-24 Aralık her gün Advent takviminde bir hediye cebi açılır. Gününde açarsan 5, sonradan açarsan 2 puan alırsın; 24 günün hepsini gününde açan 120 puan toplar.", "takvim", "Advent takvimine git"],
  ["puanla", "Advent hediyesini puanla", "3", "Açtığın Advent hediyesini köpeğinin nasıl karşıladığına göre Bayıldı, İdare ya da Sevmedi diye işaretle. Her gün için bir kez puan verilir; seçimini sonradan değiştirebilirsin.", "takvim", "Advent takvimine git"],
  ["kilo", "Aylık kilo", "10", "Profil sayfasındaki Kilo kartından köpeğinin güncel kilosunu gir. Her takvim ayında bir kez puan verilir. Düzenli kilo kaydı, kutudaki ödül ve çiğneme ürünlerinin boyunu doğru seçmemize yardım eder.", "profil", "Kilo gir"],
  ["profil", "Profilini tamamla", "30", "Profilde pati ölçüsünü (balon ayakkabının bedeni için), sevdiği oyuncak türünü ve oyuncak boyunu doldurduğunda her sezon bir kez verilir. Üçü de dolduğu anda puan kendiliğinden eklenir.", "profil", "Profile git"],
  ["adv", "Advent Secret Box", "50", "Kutum sayfasındaki Advent Secret Box bölümünden verdiğin her sipariş için puan alırsın; kendi köpeğin için ya da hediye olarak verilen siparişler aynı şekilde sayılır.", "kutu", "Advent Secret Box'a git"],
];
const inSeason = (d = today()) => { const se = seasonAt(); return iso(d) >= se.start && iso(d) <= se.end; };
const seasonPts = () => { const se = seasonAt(); return (S.points || []).filter((x) => x.d >= se.start && x.d <= se.end); };
// Profil puanı her sezon bir kez (1. sezonun anahtarı eski kayıtlarla uyum için "profil")
const profilKey = () => (seasonAt().no === 1 ? "profil" : "profil:" + seasonAt().no);
const totalPts = () => seasonPts().reduce((a, x) => a + x.p, 0);
function award(key, pts, why) {
  if (S.step !== "app" || !inSeason()) return 0;
  if (S.demoDelivered && /^(cep|puanla):/.test(key)) return 0; // demo kutu puan getirmez
  const list = S.points || [];
  if (list.some((x) => x.k === key)) return 0;
  if (key.startsWith("vac:") && seasonPts().filter((x) => x.k.startsWith("vac:")).length >= VAC_CAP) return 0;
  S.points = [...list, { k: key, p: pts, w: why, d: iso(today()) }];
  save(); pointPop(pts, why);
  return pts;
}
// Aynı anda (ya da ekrandaki bildirim kaybolmadan) gelen puanlar tek bildirimde toplanır; ekranı kaplamaz
let popBatch = null;
function pointPop(pts, why) {
  if (!popBatch) { popBatch = []; queueMicrotask(flushPop); }
  popBatch.push([pts, why]);
}
function flushPop() {
  const add = popBatch || []; popBatch = null;
  let el = document.querySelector(".ppop:not(.out)");
  if (!el) { el = document.createElement("div"); el.className = "ppop"; el.setAttribute("role", "status"); el._items = []; document.body.appendChild(el); }
  el._items = el._items.concat(add);
  const total = el._items.reduce((a, [p]) => a + p, 0);
  const groups = new Map(); for (const [p, w] of el._items) groups.set(w, (groups.get(w) || 0) + 1);
  el.innerHTML = `<b>+${total}</b> puan${[...groups].map(([w, n]) => `<span>${n > 1 ? n + " × " : ""}${esc(w)}</span>`).join("")}`;
  clearTimeout(el._t1); clearTimeout(el._t2);
  const ms = Math.min(1500 + 600 * (groups.size - 1), 3300);
  el._t1 = setTimeout(() => el.classList.add("out"), ms); el._t2 = setTimeout(() => el.remove(), ms + 400);
}
// Kutu teslim puanı ve 3 aylık seri bonusu
function awardBox(date) {
  if (!inSeason(pd(date))) return; // sezon başlamadan teslim edilen kutu bu sezona sayılmaz
  if (!award("kutu:" + date, 100, "Aylık kutu teslim alındı")) return;
  const boxes = seasonPts().filter((x) => x.k.startsWith("kutu:")).map((x) => x.k.slice(5)).sort(); // seri her sezon baştan sayılır
  let run = 1;
  for (let i = boxes.length - 1; i > 0; i--) { if ((pd(boxes[i]) - pd(boxes[i - 1])) / 864e5 <= 40) run++; else break; }
  if (run % 3 === 0) award("seri:" + date, 150, "3 ay kesintisiz abonelik");
}
// Yaklaşan ya da geçmiş (60 güne kadar) aşı, son 30 günde yapılmadıysa "yapıldı" işaretlenebilir
function vacMarkable(v) {
  if (!v.next) return false;
  const d = Math.round((pd(v.next) - today()) / 864e5);
  if (d > 3 || d < -60) return false;
  return !(v.done && (today() - pd(v.done)) / 864e5 < 30);
}
const profileComplete = () => validPaw(S.dog.paw) && (S.dog.toys || []).length > 0 && !!S.dog.toySize;
// Puan kazanılabilecek açık işler (Puanlar ekranında kısayol olarak)
function pointChances() {
  const out = [];
  S.vaccines.forEach((v, i) => { if (vacMarkable(v)) { const d = Math.round((pd(v.next) - today()) / 864e5); if (d <= 3 && d >= -60) out.push(`<button type="button" class="chance" data-vacdone="${i}"><span>${esc(v.name)} yapıldı mı?</span><b>+${Math.abs(d) <= 7 ? 50 : 25}</b></button>`); } });
  const ym = iso(today()).slice(0, 7);
  if (!(S.points || []).some((x) => x.k === "kilo:" + ym)) out.push(`<button type="button" class="chance" data-tab="profil" data-focus="#newW"><span>Bu ayın kilosunu gir</span><b>+10</b></button>`);
  if (!profileComplete()) out.push(`<button type="button" class="chance" data-tab="profil" data-focus="${validPaw(S.dog.paw) ? '[data-multi=toys]' : '#pawP'}"><span>Profilini tamamla (pati, oyuncak)</span><b>+30</b></button>`);
  return out;
}

/* ---------------------------------------------- ilk açılış tanıtımı */
const TOUR = [
  { tab: "kutu", title: "Sıradaki kutun tek yerde", text: () => `Kutum'da sıradaki kutunun tarihini, tutarını ve içeriğini görürsün. Ödeme günü gelene kadar istediğin gibi değiştirirsin; ${esc(S.dog.name || "köpeğin")} için hazırlanır.` },
  { tab: "kutu", title: "Aralık'ta 24 günlük sürpriz", text: () => `Advent Secret Box satış döneminde Kutum'da çıkar. Alırsan 1-24 Aralık her gün bir hediye cebi açarsın; içinde ne olduğu açana kadar gizli.` },
  { tab: "asi", tab2: "profil", title: "Aşılar ve aile", text: () => `Aşılar'da aşı tarihlerini kaydedip 1 gün önce ve aşı günü hatırlatma alırsın. Profil'deki Abonelik bölümünden bir ay atlayabilir ya da ara verebilirsin.` },
];
function tourSheet() {
  const i = Math.max(0, Math.min(TOUR.length - 1, (S.tour || 1) - 1)), t = TOUR[i], last = i === TOUR.length - 1;
  return `<button type="button" class="tourbg" id="tourBg" aria-label="Tanıtımı kapat" tabindex="-1"></button><div class="tour" role="dialog" aria-modal="true" aria-labelledby="tourT">
<div class="tourhead">${LOGO(40)}<span class="tiny mut">${i + 1} / ${TOUR.length}</span><button type="button" class="link sm" id="tourSkip">Geç</button></div>
<h2 id="tourT">${t.title}</h2><p>${t.text()}</p>
<div class="tourfoot"><div class="tdots">${TOUR.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
<div class="row" style="gap:8px">${i ? `<button type="button" class="btn sm ghost" id="tourBack">Geri</button>` : ""}<button type="button" class="btn sm" id="tourNext">${last ? "Başlayalım" : "İleri"}</button></div></div></div>`;
}
// Kayıtta: seçilen gün ilk kutuyu geciktiriyorsa en erken geleni söyle
function earliestHint() {
  const keep = S.deliveryDay, opts = DAYS.map((d) => { S.deliveryDay = d; return [d, scheduleFrom(today())]; });
  S.deliveryDay = keep;
  const [bd, bdate] = opts.reduce((a, b) => (b[1] < a[1] ? b : a));
  const mine = opts.find(([d]) => d === keep);
  if (!mine || bd === keep || (mine[1] - bdate) / 864e5 < 7) return "";
  return `<b>En erken kutu için ${bd} gününü seç: ilk kutu ${fmtShort(bdate)} gelir.</b> <button type="button" class="link" data-day="${bd}">${bd} gününü seç</button><br>`;
}
// Kişiselleştirilmiş pakette kutu oluşturma da bir adım
const obTotal = () => (S.plan === "kis" ? 5 : 4);
function shell(title, body, { back, step, nav = true } = {}) {
  return `${title || back ? `<header class="top${step ? " wprog" : ""}">${back ? `<button type="button" class="back" data-go="${back}" aria-label="Geri">‹</button>` : ""}<h1>${title}</h1>${step ? `<span class="step">Adım ${step.replace("/", " / ")}</span>` : ""}${step ? `<div class="prog" role="progressbar" aria-label="Kayıt adımları" aria-valuemin="0" aria-valuemax="${step.split("/")[1]}" aria-valuenow="${step.split("/")[0]}"><i style="width:${(+step.split("/")[0] / +step.split("/")[1]) * 100}%"></i></div>` : ""}</header>` : ""}
<main>${body}</main>${nav ? tabbar() : ""}`;
}
const tabOn = (k) => S.tab === k || (k === "profil" && (S.tab === "abone" || S.tab === "puan" || S.tab === "ayarlar")) || (k === "kutu" && S.tab === "takvim");
// Profil sekmesinin içindeki iki bölüm: köpeğin profili ve abonelik
const subnav = () => `<div class="seg subnav" role="tablist" aria-label="Profil bölümleri"><button type="button" role="tab" data-tab="profil" class="${S.tab === "profil" ? "on" : ""}" aria-selected="${S.tab === "profil"}">${esc(S.dog.name || "Köpeğim")}</button><button type="button" role="tab" data-tab="abone" class="${S.tab === "abone" ? "on" : ""}" aria-selected="${S.tab === "abone"}">Abonelik</button><button type="button" role="tab" data-tab="puan" class="${S.tab === "puan" ? "on" : ""}" aria-selected="${S.tab === "puan"}">Puanlar</button><button type="button" role="tab" data-tab="ayarlar" class="${S.tab === "ayarlar" ? "on" : ""}" aria-selected="${S.tab === "ayarlar"}">Ayarlar</button></div>`;
function tabbar() {
  const t = [["kutu", "Kutum"], ["asi", "Aşılar"], ["profil", "Profil"]]; // Abonelik, Profil'in içinde; cep takvimi Kutum'un içinde
  const due = dueReminders().length;
  return `<nav class="tabbar" aria-label="Ana menü">${t.map(([k, l]) => `<button type="button" data-tab="${k}" class="${tabOn(k) ? "on" : ""}" ${tabOn(k) ? 'aria-current="page"' : ""}>${IC[k]}${k === "asi" && due ? `<span class="tdot" aria-label="${due} aşı hatırlatması"></span>` : ""}${l}</button>`).join("")}</nav>`;
}
const chip = (label, on, attrs) => `<button type="button" class="chip ${on ? "on" : ""}" aria-pressed="${on ? "true" : "false"}" ${attrs}>${label}</button>`;
function seg(opts, val) { return opts.map(([k, l]) => `<button type="button" data-v="${k}" class="${val === k ? "on" : ""}" aria-pressed="${val === k}">${l}</button>`).join(""); }
const line = (l, r, cls = "") => `<div class="ln ${cls}"><span>${l}</span><b>${r}</b></div>`;
function breedPicker() {
  const b = S.dog.breed;
  return `<div class="chips">${SPECIAL.map((x) => chip(esc(x.name), b === x.name, `data-breed="${esc(x.name)}"`)).join("")}</div>
${b && !SPECIAL.some((x) => x.name === b) ? `<div class="picked"><span>Seçili ırk: <b>${esc(b)}</b></span><button type="button" class="link" data-breed="">Değiştir</button></div>` : ""}
<input id="breedQ" type="search" placeholder="Irk ara (${BREEDS.length} ırk): örn. king charles" autocomplete="off" enterkeyhint="search" style="margin-top:8px" aria-label="Irk ara">
<div id="breedRes" class="bres" role="listbox" aria-label="Irk sonuçları"></div>`;
}
function breedResults(q) {
  if (!norm(q)) return "";
  const r = searchBreeds(q);
  if (!r.length) return `<div class="bnone">"${esc(q)}" bulunamadı. Yukarıdan <b>Kırma</b> ya da <b>Irkını bilmiyorum</b> seçebilir veya <button type="button" class="link" data-breed="${esc(q.trim().slice(0, 60))}">"${esc(q.trim().slice(0, 60))}" olarak kaydedebilirsin</button>.</div>`;
  return r.map((n) => `<button type="button" class="bopt" role="option" data-breed="${esc(n)}">${esc(n)}</button>`).join("");
}
function giftRow() {
  if (!GIFT || !HEDIYE) return "";
  return `<div class="item gift"><div class="nm">${HEDIYE} × ${esc(GIFT.name)}<em>Her kutuda, iki pakette de · isme göre hazırlanır</em></div><div class="pr">Ücretsiz</div></div>`;
}
const allergyNote = () => S.dog.allergies.length ? `<div class="alert info">${esc(gen(S.dog.name))} alerjisi nedeniyle ${S.dog.allergies.map((a) => ALLERGENS.find((x) => x[0] === a)[1].toLowerCase()).join(", ")} içeren ürünler kilitlendi.</div>` : "";

/* ------------------------------------------------------------ ekranlar */
function factCard() {
  const day = Math.floor(today().getTime() / 864e5);
  const [h, t] = FACTS[(((day + (S._fact || 0)) % FACTS.length) + FACTS.length) % FACTS.length];
  return `<div class="card soft fact"><p class="tiny mut">Beklerken · biliyor muydun?</p><div class="actcard">${LOGO(36)}<div><b>${esc(h)}</b><p class="small">${esc(t)}</p></div></div>
<button type="button" class="link" id="nextFact" style="margin-top:8px">Bir bilgi daha</button></div>`;
}
const screens = {
  welcome() {
    return shell("", `<div class="center" style="padding-top:30px">${LOGO(88)}
<h1 class="brand">${WORD}</h1>
<p class="mut" style="margin:8px 0 22px">${TAGLINE}<br>Boyuna, alerjilerine ve sevdiklerine göre hazırlanır.</p></div>
<div class="card"><p class="small">Her kutuda <b>${HEDIYE} özel hediye</b> ücretsiz.</p>
${line("Standart · boya göre içerik", `${tl(D.pStd, 0)}/ay`)}${line("Kişiselleştirilmiş · ürünleri sen seç", `${tl(D.minSepet + D.hizmet, 0)}'den`)}</div>
<button type="button" class="btn" data-go="ob1">Köpeğimi tanıtayım</button>
<p class="foot">Prototip v1.4 · veriler yalnızca bu cihazda saklanır</p>`, { nav: false });
  },

  ob1() {
    const d = S.dog, wBad = d.weight !== "" && !validWeight(d.weight);
    return shell("Köpeğini tanıyalım", `${DOG}
<label class="f" for="name">Adı</label><input id="name" value="${esc(d.name)}" placeholder="Örn. Zeytin" autocomplete="off" maxlength="30" enterkeyhint="next">
<label class="f" for="birth">Doğum tarihi <span class="mut nocap" id="age">${ageText(d.birth)}</span></label><input id="birth" type="date" value="${esc(d.birth)}" max="${iso(today())}" min="1995-01-01">
<p class="tiny mut" style="margin-top:4px">Tam bilmiyorsan yaklaşık bir tarih seç.</p>
<label class="f">Irk</label>${breedPicker()}
<label class="f" for="weight">Kilo (kg)</label><input id="weight" type="text" inputmode="decimal" value="${esc(d.weight)}" placeholder="Örn. 34" autocomplete="off">
<p class="tiny ${wBad ? "err" : "mut"}" id="size" style="margin-top:6px">${wBad ? "0,5 ile 100 kg arasında bir değer gir." : d.weight ? "Boyut sınıfı: " + sizeClass(d.weight) : ""}</p>
<label class="f" for="paw">Pati ölçüsü (mm) <span class="mut nocap">ayakkabı bedeni için</span></label><input id="paw" type="text" inputmode="decimal" value="${esc(d.paw || "")}" placeholder="Örn. 48" autocomplete="off">
<p class="tiny ${d.paw && !validPaw(d.paw) ? "err" : "mut"}" id="pawHint" style="margin-top:6px">${d.paw && !validPaw(d.paw) ? "15 ile 130 mm arasında bir değer gir." : d.paw ? pawText(d.paw) : PAW_HELP}</p>
<div class="chips" style="margin-top:6px">${chip("Şimdi ölçemiyorum, sonra eklerim", !!d.pawLater && !d.paw, 'id="pawLater"')}</div>
${d.pawLater && !d.paw ? `<p class="tiny mut" style="margin-top:4px">Sorun değil. İlk kutu hazırlanmadan önce Profil'den eklemeni hatırlatacağız; balon ayakkabının bedeni buna göre seçilir.</p>` : ""}
<label class="f">Cinsiyet</label><div class="seg" data-field="sex">${seg([["disi", "Dişi"], ["erkek", "Erkek"]], d.sex)}</div>
<button type="button" class="btn" id="next" ${ob1Ok() ? "" : "disabled"}>Devam</button>
<p class="tiny mut center" id="nextHint" style="margin-top:6px">${ob1Hint()}</p>`, { back: "welcome", step: `1/${obTotal()}`, nav: false });
  },

  ob2() {
    const d = S.dog;
    return shell("Beslenme ve davranış", `
<label class="f">Alerji / hassasiyet</label><div class="chips" data-multi="allergies">${ALLERGENS.map(([k, l]) => chip(l, d.allergies.includes(k), `data-v="${k}"`)).join("")}</div>
<p class="tiny mut" style="margin-top:6px">Seçilen içerikleri barındıran ürünler kutuna hiç girmez. Yoksa boş bırak.</p>
<label class="f" for="food">Yediği mama</label><input id="food" value="${esc(d.food)}" placeholder="Marka / ürün adı (isteğe bağlı)" maxlength="60">
<label class="f">Evden yemek yiyor mu?</label><div class="seg" data-field="homeFood">${seg([["hayir", "Hayır"], ["bazen", "Bazen"], ["duzenli", "Düzenli"]], d.homeFood)}</div>
<label class="f">Aktivite</label><div class="seg" data-field="activity">${seg([["sakin", "Sakin"], ["orta", "Orta"], ["cok", "Çok aktif"]], d.activity)}</div>
<label class="f">Çiğneme</label><div class="seg" data-field="chew">${seg([["hafif", "Hafif"], ["orta", "Orta"], ["guclu", "Güçlü"]], d.chew)}</div>
<button type="button" class="btn" data-go="ob3">Devam</button>`, { back: "ob1", step: `2/${obTotal()}`, nav: false });
  },

  ob3() {
    const has = sum(S.basket) > 0;
    const rec = basketTotals(has ? stripBlocked(S.basket)[0] : recommend());
    return shell("Paketini seç", `
<button type="button" class="card pick ${S.plan === "std" ? "sel" : ""}" data-plan="std" aria-pressed="${S.plan === "std"}"><h3>Standart <span class="price">${tl(D.pStd, 0)}<small>/ay</small></span></h3>
<p class="small mut">${D.cepStd} ürün. İçerik ${S.dog.name ? esc(gen(S.dog.name)) : "köpeğin"} boyuna göre seçilir (${dogSize()} boy), alerji uyarlaması yapılır; fiyat değişmez.</p>
<ul class="dots">${SELLABLE.filter((i) => qs(i)).map((i) => `<li>${qs(i)} × ${esc(nmB(i))}</li>`).join("")}<li><b>${HEDIYE} özel hediye</b></li></ul></button>
<button type="button" class="card pick ${S.plan === "kis" ? "sel" : ""}" data-plan="kis" aria-pressed="${S.plan === "kis"}"><h3>Kişiselleştirilmiş <span class="price"><small>${has ? "sepetin" : "önerilen"}</small> ${tl(rec.total, 0)}<small>/ay</small></span></h3>
<p class="small mut">Ürünleri ve adetlerini sen seçersin, fiyat anında hesaplanır. İstersen sadece bir kutuya tek seferlik ürün de eklersin.</p>
<ul class="dots"><li>Fiyat = seçtiğin ürünler + ${tl(D.hizmet, 0)} (kutu, kargo, ${HEDIYE} özel hediye)</li><li>En az ${tl(D.minSepet, 0)} değerinde, ${D.cepMin}-${D.cepMax} ürün</li></ul></button>
<button type="button" class="btn" id="planNext" ${S.plan ? "" : "disabled"}>${S.plan === "kis" ? "Kutunu oluştur" : S.plan === "std" ? "Devam" : "Bir paket seç"}</button>`, { back: "ob2", step: `3/${obTotal()}`, nav: false });
  },

  build() {
    const dr = S.draft;
    const onlyOnce = dr.onlyOnce;
    const mode = onlyOnce ? "tek" : S._mode || "duzenli";
    const b = dr.b, o = dr.o;
    const t = basketTotals(b), ot = oneTimeTotals(o);
    const cur = mode === "tek" ? o : b;
    const full = (onlyOnce ? D.cepStd : t.cep) + ot.cep >= D.cepMax;
    const cat = S._cat || "all";
    const list = SELLABLE.filter((i) => cat === "all" || (cat === "sec" ? (b[i.code] > 0 || o[i.code] > 0) : cat === "boy" ? i.size !== "hepsi" && fitsSize(i) : i.cat === cat))
      .sort((x, y) => (fitsSize(y) - fitsSize(x)));
    const rows = list.map((i) => {
      const q = cur[i.code] || 0, bl = blockedBy(i);
      const other = mode === "tek" ? (!onlyOnce && b[i.code] ? `Her ay ${b[i.code]} adet geliyor` : "") : (o[i.code] ? `+${o[i.code]} tek seferlik` : "");
      return `<div class="item ${bl.length ? "dis" : ""} ${mode === "tek" && q ? "ot" : ""}"><div class="nm">${esc(nm(i)).replace(/\//g, "/<wbr>")}${SZ_TAG[i.size] ? ` <span class="sz ${fitsSize(i) ? "fit" : ""}">${SZ_TAG[i.size]}</span>` : ""}${(() => { const bits = [bl.length ? "Alerji nedeniyle kilitli" : "", !bl.length && !fitsSize(i) ? esc(S.dog.name) + " için boyu uygun olmayabilir" : "", i.code === "W" ? (validPaw(S.dog.paw) ? `beden ${bootSize(S.dog.paw)}` : `<span class="err">beden için Profil'den pati ölçüsü gir</span>`) : "", other && !bl.length ? `<span class="tag">${other}</span>` : ""].filter(Boolean); return bits.length ? `<em>${bits.join(" · ")}</em>` : ""; })()}</div>
<div class="stp"><button type="button" data-dec="${i.code}" ${q <= 0 ? "disabled" : ""} aria-label="${esc(i.name)} azalt">−</button><b aria-live="polite">${q}</b><button type="button" data-inc="${i.code}" ${bl.length || full ? "disabled" : ""} aria-label="${esc(i.name)} artır">+</button></div>
</div>`; // ürün başı fiyat gösterilmez; yalnızca kutunun toplamı (alttaki çubuk)
    }).join("");
    const target = fmtDate(editableDelivery());
    let warn = "", ok = true;
    if (!onlyOnce) {
      if (!t.okMin) { ok = false; warn = `<div class="alert warn">Her ay gelen ürünler en az ${tl(D.minSepet, 0)} olmalı. ${tl(D.minSepet - t.urun)} daha ekle.</div>`; }
      else if (t.cep < D.cepMin) { ok = false; warn = `<div class="alert warn">En az ${D.cepMin} ürün gerekli (şu an ${t.cep}).</div>`; }
    }
    if (full) warn += `<div class="alert info">Kutu en fazla ${D.cepMax} ürün alır.</div>`;
    const dirty = JSON.stringify(dr.b) !== JSON.stringify(dr.b0) || JSON.stringify(dr.o) !== JSON.stringify(dr.o0);
    const sumbar = onlyOnce
      ? `${line(`Standart paket (her ay)`, tl(D.pStd))}${ot.cep ? line(`Tek seferlik ek (${ot.cep} ürün)`, "+" + tl(ot.urun), "ot") : ""}
<div class="t"><span>${target} kutusu</span><b>${tl(D.pStd + ot.urun)}</b></div>`
      : `<div class="t"><span>Aylık toplam<br><span class="tiny mut">${t.cep} ürün · kutu, kargo ve ${HEDIYE} hediye dahil</span></span><b id="total">${tl(t.total)}</b></div>
${ot.cep ? `${line(`Tek seferlik ek (${ot.cep} ürün)`, "+" + tl(ot.urun), "ot")}${line(`<b>${target} kutusu</b>`, tl(t.total + ot.urun), "keep")}` : ""}`;
    const leave = S._leaveAsk ? `<div class="alert warn">Kaydedilmemiş değişiklikler var.<div class="row" style="margin-top:8px"><button type="button" class="btn sm" id="buildOk" ${ok ? "" : "disabled"}>Kaydet</button><button type="button" class="btn sm ghost" id="discard">Kaydetmeden çık</button></div></div>` : "";
    return shell(onlyOnce ? "Tek seferlik ekle" : "Kutunu oluştur", `
${allergyNote()}
${onlyOnce ? "" : `<div class="seg mode" role="group" aria-label="Gönderim şekli"><button type="button" data-mode="duzenli" class="${mode === "duzenli" ? "on" : ""}" aria-pressed="${mode === "duzenli"}">Her ay düzenli gönder</button><button type="button" data-mode="tek" class="${mode === "tek" ? "on" : ""}" aria-pressed="${mode === "tek"}">Tek seferlik ekle${ot.cep ? ` (${ot.cep})` : ""}</button></div>`}
<p class="tiny mut" style="margin:6px 0 8px">${mode === "tek" ? `Tek seferlik ürünler yalnızca <b>${target}</b> tarihli kutuya eklenir, sonraki aylarda gelmez. Ek kargo yok; yalnızca ürün fiyatı ödenir.` : "Seçtiklerin her ay aynı adetle gelir. İstediğin zaman değiştirebilirsin."}</p>
${lockedDelivery() ? `<div class="alert info">${fmtDate(lockedDelivery())} kutusu hazırlanıyor ve kilitli. Değişiklikler ${target} kutusundan itibaren geçerli.</div>` : ""}
<div class="tabs">${CATS.slice(0, 2).map(([k, l]) => chip(l, cat === k, `data-cat="${k}"`)).join("")}${dogSize() !== "orta" ? chip(dogSize() === "mini" ? "Küçük ırka özel" : "Büyük ırka özel", cat === "boy", `data-cat="boy"`) : ""}${CATS.slice(2).map(([k, l]) => chip(l, cat === k, `data-cat="${k}"`)).join("")}</div>
${rows || `<p class="mut small" style="margin:10px 0">Bu kategoride seçili ürün yok.</p>`}
${giftRow()}
<div class="row" style="margin-top:8px;flex-wrap:wrap">${mode === "duzenli" ? `<button type="button" class="btn ghost sm" id="recBtn">Önerilen sepeti uygula</button>` : ""}${ot.cep ? `<button type="button" class="btn ghost sm" id="clearOT">Tek seferlikleri temizle</button>` : ""}</div>
<div class="sumbar">${leave || `${sumbar}${warn}
<button type="button" class="btn" id="buildOk" ${ok ? "" : "disabled"}>${dr.ctx === "app" ? (dirty ? "Değişiklikleri kaydet" : "Kapat") : "Kutuyu onayla"}</button>`}</div>`,
      { back: "__buildBack", step: dr.ctx === "app" ? "" : `4/${obTotal()}`, nav: false });
  },

  ob4() {
    const first = nextDelivery();
    return shell("Teslimat", `
<label class="f">Her ay teslimat günü</label><div class="days chips">${DAYS.map((d) => chip(String(d), S.deliveryDay === d, `data-day="${d}"`)).join("")}</div>
<p class="tiny mut" style="margin-top:6px">${earliestHint()}Ödeme teslimattan ${LOCK_DAYS} gün önce alınır; kutu o gün kilitlenir. Değişiklikler sonraki kutuya geçer.</p>
<label class="f" for="addr">Teslimat adresi</label><textarea id="addr" rows="2" placeholder="Mahalle, sokak, no, ilçe, il" maxlength="200">${esc(S.address)}</textarea>
<div class="card"><h3>Özet</h3>
${line("Paket", planName())}${line("Aylık tutar", tl(monthlyPrice()))}
${oneTimeTotals().cep ? line("İlk kutu (tek seferlikler dahil)", tl(nextBoxPrice())) : ""}
${line("İlk teslimat", fmtDate(first))}${line("İlk ödeme", chargeDateOf(first) <= today() ? "Bugün" : fmtDate(chargeDateOf(first)))}</div>
<div class="card renew"><h3>Otomatik yenileme</h3><p class="small">Abonelik her ay kendiliğinden yenilenir. Her teslimattan ${LOCK_DAYS} gün önce kayıtlı kartından o ayın kutu tutarı çekilir${S.plan === "std" ? ` (şu an ${tl(monthlyPrice(), 0)})` : ` (şu an ${tl(monthlyPrice())}; kutunu değiştirirsen yeni tutar)`}. İstediğin zaman Profil &gt; Abonelik'ten ay atlayabilir, ara verebilir ya da iptal edebilirsin; ödemesi alınmamış kutular gönderilmez ve ücretlendirilmez.</p></div>
<label class="ck"><input type="checkbox" id="ckRenew" ${S._ckRenew ? "checked" : ""}><span>Aboneliğin her ay otomatik yenileneceğini ve ödemenin her teslimattan ${LOCK_DAYS} gün önce alınacağını anladım; <button type="button" class="link" data-doc="sartlar">abonelik şartlarını</button> kabul ediyorum.</span></label>
<label class="ck"><input type="checkbox" id="ckKvkk" ${S._ckKvkk ? "checked" : ""}><span><button type="button" class="link" data-doc="aydinlatma">Kişisel verilerin işlenmesine ilişkin aydınlatma metnini</button> okudum.</span></label>
<label class="ck opt"><input type="checkbox" id="ckMkt" ${S._ckMkt ? "checked" : ""}><span>İsteğe bağlı: kampanya ve yeniliklerden e-posta ve SMS ile haberdar olmak istiyorum. İstediğin zaman Profil &gt; Ayarlar'dan çıkabilirsin.</span></label>
<div class="alert info">Ödeme adımı bu prototipte yoktur; kart bilgisi istenmez. Canlı sürümde ödeme kuruluşunun (iyzico/PayTR) güvenli sayfası kullanılacak.</div>
<button type="button" class="btn" id="finish" ${finishOk() ? "" : "disabled"}>Aboneliği başlat (demo)</button>
<p class="tiny mut center" id="addrHint" style="margin-top:6px">${finishHint()}</p>`, { back: S.plan === "kis" ? "__toBuild" : "ob3", step: `${obTotal()}/${obTotal()}`, nav: false });
  },

  /* ---------------- uygulama içi sekmeler */
  // Advent takvimi: yalnızca Advent Secret Box'ı kendi köpeği için alanlar. 1-24 Aralık her gün bir hediye.
  takvim() {
    const y = advCalYear(), name = esc(S.dog.name);
    if (!y) return shell("Advent takvimi", `<div class="card empty"><h3>Advent takvimi</h3><p class="small mut">Advent Secret Box aldığında 1-24 Aralık her gün bir hediye cebi burada açılır.</p>${advSaleOpen() ? `<button type="button" class="btn" data-advbuy="1" style="margin-top:10px">Advent Secret Box'a bak</button>` : `<p class="small mut" style="margin-top:6px">Satış dönemi: ${ADV_SALE_TEXT}.</p>`}</div>`, { back: "__toKutu" });
    const day = advDay(y), opened = (k) => !!(S.advOpened || {})[`${y}:${k}`];
    if (day < 1) {
      const left = Math.max(0, Math.round((new Date(y, 11, 1) - today()) / 864e5));
      return shell("Advent takvimi", `<div class="hello wait"><div><p class="tiny">Aralık ${y} · Advent Secret Box</p><h2>İlk cebe <span>${left}</span> gün</h2><p class="small">Kutun ${fmtDate(advSeason(y).ship)} kargoya verilir. 1 Aralık'tan itibaren her gün bir cebi açın.</p></div>${BOX_ART}</div>`, { back: "__toKutu" });
    }
    const last = Math.min(day, 24), sel = Math.min(S._aday || last, last);
    const openedN = Array.from({ length: 24 }, (_, i) => opened(i + 1)).filter(Boolean).length;
    const cells = Array.from({ length: 24 }, (_, i) => {
      const k = i + 1, o = opened(k), future = k > last, todayC = k === day;
      return `<button type="button" class="pocket ${future ? "lock" : o ? "open" : todayC ? "today" : "missed"} ${k === sel ? "sel" : ""}" data-aday="${k}" ${future ? "disabled" : ""}><span class="vh">${k}. gün${future ? ", henüz açılmadı" : o ? ", açıldı" : ", açılmayı bekliyor"}</span><span class="flap"></span><span class="num" aria-hidden="true">${k}</span>${todayC ? `<span class="tg" aria-hidden="true">bugün</span>` : ""}</button>`;
    }).join("");
    const missed = Array.from({ length: last }, (_, i) => i + 1).filter((k) => k < day && k !== sel && !opened(k)); // bugünün cebi ayrıca gösterilir
    const rk = `${y}:${sel}`, r = (S.advRatings || {})[rk];
    const main = !opened(sel)
      ? `<div class="card todaycard closed"><p class="tiny mut">${sel === day ? "Bugünün hediyesi" : `${sel}. gün · açmayı unutmuşsun`}</p><div class="bigpocket"><span class="flap"></span><b>${sel}</b></div>
<button type="button" class="btn" data-advopen="${sel}">${sel}. günün hediyesini aç</button><p class="tiny mut center" style="margin-top:6px">Kutudaki ${sel} numaralı cep. ${name} hazırsa birlikte açın.</p></div>`
      : `<div class="card todaycard reveal"><p class="tiny mut">${sel}. gün açıldı</p><h3>${name} için ${sel}. günün sürprizi</h3>
<p class="small" style="margin:8px 0 12px"><b>Biliyor muydun?</b> ${esc(FACTS[(sel - 1) % FACTS.length][1])}</p>
<p class="small"><b>${name} nasıl buldu?</b></p>
<div class="faces">${[["bayildi", "Bayıldı"], ["idare", "İdare"], ["sevmedi", "Sevmedi"]].map(([k, l]) => `<button type="button" class="face ${r === k ? "on " + k : ""}" data-advrate="${k}" data-n="${rk}" aria-pressed="${r === k}">${FACE[k]}<span>${l}</span></button>`).join("")}</div></div>`;
    return shell("Advent takvimi", `
<div class="hello"><div class="av">${DOG}</div><div style="flex:1"><p class="tiny">Aralık ${y} · Advent Secret Box</p><h2>${day > 24 ? "Takvim tamamlandı" : `${day}. gün`}</h2>
<div class="prog" role="progressbar" aria-label="Açılan cepler" aria-valuenow="${openedN}" aria-valuemin="0" aria-valuemax="24"><span style="width:${Math.round((openedN / 24) * 100)}%"></span></div>
<p class="tiny">${openedN}/24 hediye açıldı</p></div></div>
${main}
${missed.length ? `<div class="catch" role="status"><span><b>${missed.length}</b> hediye açılmayı bekliyor</span><button type="button" class="link sm" data-aday="${missed[0]}">${missed[0]}. güne git ›</button></div>` : ""}
<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><h3>24 gün</h3><span class="legend"><i class="lg open"></i>açıldı <i class="lg today"></i>bugün <i class="lg lock"></i>yakında</span></div>
<div class="pockets">${cells}</div></div>
${day < 24 ? `<div class="card tease"><span class="qm">?</span><div><b>Yarın ${day + 1}. gün</b><p class="small mut">Ne çıkacağı yarın belli olur.</p></div></div>` : ""}`, { back: "__toKutu" });
  },
  kutu() {
    if (S._adv) return advForm();
    const nd = nextDelivery(), pb = paidBox(), locked = !!lockedDelivery(), ed = editableDelivery();
    const days = Math.max(0, Math.round((nd - today()) / 864e5)), charge = chargeDateOf(nd);
    const otNow = nextOneTime(), base = pb ? pb.base : baseItems();
    const total = pb ? pb.total : round2(monthlyPrice() + oneTimeTotals(otNow).urun);
    const otLater = locked && iso(ed) !== iso(nd) && S.oneTimeFor === iso(ed) ? S.oneTime : {};
    const isStd = S.plan === "std", name = esc(S.dog.name);
    const needPaw = (isStd || S.basket.W > 0 || (S.oneTime || {}).W > 0) && !validPaw(S.dog.paw);
    const paused = S.status === "paused";
    const stage = locked ? (days === 0 ? 3 : 2) : 0;
    const steps = [["Düzenleme", kadar(addDays(charge, -1))], ["Ödeme", fmtShort(charge)], ["Hazırlık", `${LOCK_DAYS} gün`], ["Teslimat", fmtShort(nd)]];
    const stepper = `<ol class="stepper" aria-label="Kutunun durumu">${steps.map(([t, d], i) => `<li class="${i < stage ? "done" : i === stage ? "now" : ""}"${i === stage ? ' aria-current="step"' : ""}><i aria-hidden="true"></i><b>${t}</b><span>${d}</span></li>`).join("")}</ol>`;
    const adv = adventEntry(), advPrimary = adv.primary;
    const cta = S.status === "cancelled" ? ""
      : isStd ? `<button type="button" class="btn ${advPrimary ? "ghost" : ""}" id="addOnce">${locked ? `${fmtShort(ed)} kutusuna ürün ekle` : "Bu kutuya ürün ekle"}</button>`
      : `<button type="button" class="btn ${advPrimary ? "ghost" : ""}" id="editBox">${locked ? `${fmtShort(ed)} kutusunu düzenle` : "Kutunu düzenle"}</button><button type="button" class="link sm" id="addOnce" style="display:block;margin:10px auto 0">Yalnızca bir kez ürün ekle</button>`;
    const statusLine = S.status === "cancelled" ? "Abonelik iptal edildi; bu kutu son kutun."
      : paused ? `Ara verdin. Kutular ${fmtDate(nd)} kutusuyla yeniden başlar.`
      : S.skipDate && pd(S.skipDate) > today() && pd(S.skipDate) < nd ? `${fmtShort(pd(S.skipDate))} kutusunu atladın.`
      : locked ? `Ödemesi alındı, kutun hazırlanıyor. Değişiklikler ${fmtShort(ed)} kutusuna geçer.`
      : `${fmtShort(charge)} ödeme günü; o güne kadar istediğin gibi değiştirebilirsin.`;
    const items = SELLABLE.filter((i) => (base[i.code] || 0) > 0);
    const otItems = SELLABLE.filter((i) => (otNow[i.code] || 0) > 0);
    const nCount = items.reduce((a, i) => a + base[i.code], 0) + otItems.reduce((a, i) => a + otNow[i.code], 0);
    const laterItems = SELLABLE.filter((i) => (otLater[i.code] || 0) > 0);
    const contents = `<details class="card contents"${S._openContents ? " open" : ""}><summary><span><b>Kutunda neler var</b><span class="tiny mut">${nCount} ürün · ${HEDIYE} özel hediye</span></span><span class="chev" aria-hidden="true"></span></summary>
<ul class="dots">${items.map((i) => `<li>${base[i.code]} × ${esc(nmB(i))}</li>`).join("")}${otItems.map((i) => `<li>${otNow[i.code]} × ${esc(nmB(i))} <span class="tag">yalnızca bu ay</span></li>`).join("")}<li>${HEDIYE} × özel hediye (isme özel, ücretsiz)</li></ul>
${isStd ? `<p class="tiny mut" style="margin-top:8px">${name} için uyarlandı: ${stdAdjustments().map(esc).join(" ")}</p>` : ""}
</details>${laterItems.length ? `<div class="card ot"><p class="tiny mut">Sonraki kutu</p><h3 style="margin:2px 0">${fmtDate(ed)} kutusuna eklediklerin</h3><ul class="dots">${laterItems.map((i) => `<li>${otLater[i.code]} × ${esc(nmB(i))}</li>`).join("")}</ul></div>` : ""}`;
    return shell("Kutum", `${reminderBanner()}${adv.html}
${needPaw ? `<div class="alert warn">Ayakkabının bedeni için ${esc(gen(S.dog.name))} pati ölçüsü gerekli. <button type="button" class="link" data-tab="profil" data-focus="#pawP">Profil'de gir</button></div>` : ""}
${S.pendingBasket ? `<div class="alert info">Profil değişikliğine göre yeni bir öneri var: ${tl(basketTotals(S.pendingBasket).total)}/ay. <button type="button" class="link" id="reviewRec">İncele</button></div>` : ""}
<div class="card nb"><div class="nbtop"><div><p class="tiny mut">Sıradaki kutun</p><h2>${fmtDate(nd)}</h2><p class="small mut">${planName()} · <b class="num">${tl(total)}</b></p></div><div class="count"><b>${days}</b><span>gün</span></div></div>
${paused || S.status === "cancelled" ? "" : stepper}
<p class="small nbline">${statusLine}</p>
${cta}</div>
${contents}
${advCard()}${factCard()}
<p class="center" style="margin-top:14px"><button type="button" class="link sm" data-tab="abone">Paketi değiştir, ay atla ya da ara ver</button></p>
${advDemoLink()}`);
  },

  asi() {
    const list = S.vaccines.map((v, idx) => ({ ...v, idx })).sort((a, b) => (a.next || "9999") < (b.next || "9999") ? -1 : 1);
    const dash = '<span class="mut">—</span>';
    const rows = list.map((v) => {
      const nx = v.next ? pd(v.next) : null;
      const diff = nx ? Math.round((nx - today()) / 864e5) : null;
      const cls = diff === null ? "" : diff < 0 ? "late" : diff <= 30 ? "due" : "";
      const badge = diff === null ? "" : diff < 0 ? `<span class="badge bad">${-diff} gün geçti</span>` : diff <= 30 ? `<span class="badge">${diff === 0 ? "bugün" : diff === 1 ? "yarın" : diff + " gün"}</span>` : `<span class="badge ok">planlı</span>`;
      const on = v.remind !== false, canRemind = nx && diff >= 0;
      return `<div class="card vac ${cls}"><div class="vhead"><span class="vic" aria-hidden="true">${IC.asi}</span><div class="vt"><b>${esc(v.name)}</b><span>${esc(vacGroupOf(v.name))}</span></div>${badge}</div>
<div class="vdates"><div><span>Yapıldı</span><b>${v.done ? fmtDate(v.done) : dash}</b></div><div><span>Sonraki</span><b>${nx ? fmtDate(nx) : dash}</b></div></div>
${vacMarkable(v) ? `<button type="button" class="btn sm vdone" data-vacdone="${v.idx}">Yapıldı olarak işaretle <span>+${Math.abs(diff) <= 7 ? 50 : 25} puan</span></button>` : ""}
${S._vNextFor === v.idx ? `<div class="vnext"><label class="f" for="vNextIn">Sonraki tarih <span class="mut nocap">(karnede yazar)</span></label><div class="row"><input id="vNextIn" type="date" min="${iso(addDays(today(), 1))}"><button type="button" class="btn sm" data-vnextsave="${v.idx}">Kaydet</button></div><p class="tiny err" id="vNextErr"></p></div>` : ""}
<div class="vfoot">${canRemind ? `<button type="button" class="tog ${on ? "on" : ""}" data-remind="${v.idx}" role="switch" aria-checked="${on}"><span></span>Hatırlat</button><button type="button" class="link sm" data-ics="${v.idx}">Takvime ekle</button>` : (nx ? `<span class="tiny mut">Tarihi geçti</span>` : S._vNextFor === v.idx ? "" : `<button type="button" class="link sm" data-vnextedit="${v.idx}">Sonraki tarihi ekle</button>`)}<button type="button" class="link sm vdel" data-delvac="${v.idx}" aria-label="${esc(v.name)} kaydını sil">Sil</button></div>
${canRemind && on ? `<p class="tiny mut vwhen">${fmtShort(addDays(nx, -1))} ve ${fmtShort(nx)}, saat ${REMIND_HOUR}:00</p>` : ""}</div>`;
    }).join("");
    const perm = notifState();
    const permTxt = { granted: "Bildirimler açık", default: "Bildirim izni yok", denied: "Bildirimler tarayıcı ayarlarında kapalı", unsupported: "Bu açılışta bildirim yok; takvime ekleyebilirsin" }[perm];
    const up = list.find((v) => v.next && pd(v.next) >= today());
    const upDays = up ? Math.round((pd(up.next) - today()) / 864e5) : 0;
    const anyCal = S.vaccines.some((v) => v.next && v.remind !== false && pd(v.next) >= today());
    const sel = S._vtype || "";
    const q = norm(S._vq || "");
    const opts = VACCINE_GROUPS.map(([g, l]) => {
      const items = l.filter(([n, d]) => !q || norm(n + " " + d).includes(q));
      return items.length ? `<div class="vgrp"><p>${g}</p>${items.map(([n, d]) => `<button type="button" class="vopt ${sel === n ? "on" : ""}" data-vtype="${esc(n)}" aria-pressed="${sel === n}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join("")}</div>` : "";
    }).join("");
    const form = S._vform ? `<div class="card vform" id="vacForm"><div class="vfh"><h3>Yeni kayıt</h3><button type="button" class="link sm" id="vacClose">Kapat</button></div>
<label class="f" id="vPickL">Aşı türü</label>
<button type="button" class="picker ${S._vpick ? "open" : ""}" id="vPick" aria-expanded="${!!S._vpick}" aria-labelledby="vPickL vPick">${sel ? `<b>${esc(sel === "__other" ? "Kendin ekle" : sel)}</b>` : `<span class="mut">Listeden seç ya da kendin ekle</span>`}<i aria-hidden="true"></i></button>
${S._vpick ? `<div class="vlist" role="group" aria-label="Aşı türleri"><input id="vq" type="search" aria-label="Aşı ara" placeholder="Ara: kuduz, parazit, karma..." value="${esc(S._vq || "")}" autocomplete="off">
${opts || `<p class="tiny mut" style="padding:8px 4px">Listede bulunamadı. Aşağıdan kendin ekleyebilirsin.</p>`}
<button type="button" class="vopt add ${sel === "__other" ? "on" : ""}" data-vtype="__other"><b>+ Kendin ekle</b><span>Karnedeki adı listede yoksa yaz</span></button>
<p class="tiny mut" style="padding:6px 4px 2px">Türkiye'de köpeklere yaygın yapılan aşı ve uygulamalar. Liste yalnızca yazmayı kolaylaştırır; aşı önermez.</p></div>` : ""}
${sel === "__other" ? `<label class="f" for="vname">Aşının ya da uygulamanın adı</label><input id="vname" placeholder="Karnede yazdığı gibi" maxlength="60" value="${esc(S._vname || "")}">` : ""}
<div class="grid2"><div><label class="f" for="vdone">Yapıldığı tarih</label><input id="vdone" type="date" max="${iso(today())}" min="${S.dog.birth || "1990-01-01"}" value="${esc(S._vdone || "")}"></div>
<div><label class="f" for="vnext">Sonraki tarih</label><input id="vnext" type="date" min="${iso(today())}" value="${esc(S._vnext || "")}"></div></div>
<p class="tiny mut" style="margin-top:6px">Sonraki tarihi veteriner hekimin belirler; karnede yazar.</p>
<p class="tiny err" id="vErr"></p>
<button type="button" class="btn" id="addVac">Kaydet</button></div>` : "";
    return shell("Aşılar", `
<p class="vdisc"><b>Tıbbi tavsiye değildir.</b> Aşı türünü ve tarihini veteriner hekimin belirler; uygulama yalnızca kayıt tutar ve hatırlatır.</p>
${reminderBanner()}
<div class="card vsum"><div class="vsum-top"><div><p class="tiny mut">Sıradaki</p><h3>${up ? esc(up.name) : S.vaccines.length ? "Planlı aşı yok" : "Henüz kayıt yok"}</h3><p class="small mut">${up ? fmtDate(up.next) : "Karnedeki aşıları ekleyerek başla."}</p></div>
${up ? `<div class="count"><b>${upDays}</b><span>gün</span></div>` : ""}</div>
<div class="grid2" style="margin-top:12px"><button type="button" class="btn sm" id="vacAdd"><span aria-hidden="true">+</span> Aşı ekle</button><button type="button" class="btn sm ghost" id="icsAll" ${anyCal ? "" : "disabled"}>Takvime ekle</button></div>
<p class="tiny mut vperm">${permTxt}${perm === "default" ? ` · <button type="button" class="link sm" id="notifAsk">İzin ver</button>` : ""} · Aşıdan 1 gün önce ve aşı günü ${REMIND_HOUR}:00, uygulamayı açtığında. Uygulama kapalıyken de hatırlatma için Takvime ekle; alarm telefonunun takviminde kurulur.</p></div>
${form}
${rows ? `<h2 class="sec">Kayıtlar <span class="mut">${S.vaccines.length}</span></h2>${rows}` : ""}`);
  },

  profil() {
    const d = S.dog;
    const w = S.weights.slice(-8);
    let spark = "";
    if (w.length > 1) {
      const ys = w.map((x) => +x.kg), mn = Math.min(...ys), mx = Math.max(...ys), sp = mx - mn || 1;
      const X = (i) => (i / (w.length - 1)) * 262 + 19, Y = (k) => 56 - ((k - mn) / sp) * 34;
      const kgT = (k) => String(Math.round(k * 10) / 10).replace(".", ","), dt = (x) => pd(x.d).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
      const a = w[0], b = w[w.length - 1], diff = Math.round((b.kg - a.kg) * 10) / 10;
      spark = `<svg class="spark" viewBox="0 0 300 86" role="img" aria-label="Kilo geçmişi: ${esc(w.map((x) => `${dt(x)} ${kgT(x.kg)} kg`).join(", "))}"><polyline points="${w.map((x, i) => `${X(i)},${Y(x.kg)}`).join(" ")}" fill="none" stroke="#2E5E4E" stroke-width="2.5" stroke-linejoin="round"/>${w.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.kg)}" r="${i === w.length - 1 ? 5 : 3.5}" fill="#2E5E4E" stroke="#fff" stroke-width="2"/>`).join("")}<text x="${X(0)}" y="${Y(a.kg) - 10}" text-anchor="start" class="sk">${kgT(a.kg)}</text><text x="${X(w.length - 1)}" y="${Y(b.kg) - 10}" text-anchor="end" class="sk b">${kgT(b.kg)} kg</text><text x="${X(0)}" y="82" text-anchor="start" class="sk d">${esc(dt(a))}</text><text x="${X(w.length - 1)}" y="82" text-anchor="end" class="sk d">${esc(dt(b))}</text></svg><p class="tiny mut">${w.length} ölçüm · ${diff === 0 ? "kilo değişmedi" : `toplam ${diff > 0 ? "+" : "−"}${kgT(Math.abs(diff))} kg`}</p>`;
    }
    return shell("Profil", `${subnav()}
<div class="card center">${DOG}<h3 style="justify-content:center">${esc(d.name)}</h3><p class="small mut">${esc(d.breed || "Irk girilmedi")} · ${ageText(d.birth) || "yaş girilmedi"} · ${esc(String(d.weight).replace(".", ","))} kg (${sizeClass(d.weight)})${validPaw(d.paw) ? ` · pati ${esc(String(d.paw).replace(".", ","))} mm (${bootSize(d.paw)})` : ""}</p>${toyPrefText() ? `<p class="tiny mut" style="margin-top:4px">Sevdiği oyuncaklar: ${esc(toyPrefText())}</p>` : ""}${S._editDog ? `<div class="pedit"><label class="f" for="pName">Adı</label><input id="pName" value="${esc(S._pName || "")}" maxlength="30" autocomplete="off">
<label class="f" for="pBirth">Doğum tarihi</label><input id="pBirth" type="date" value="${esc(S._pBirth || "")}" max="${iso(today())}" min="1995-01-01">
<label class="f">Cinsiyet</label><div class="seg" data-field="sex" data-live="quiet">${seg([["disi", "Dişi"], ["erkek", "Erkek"]], d.sex)}</div>
${S._pErr ? `<p class="tiny err" style="margin-top:6px">${esc(S._pErr)}</p>` : ""}
<div class="row" style="margin-top:10px"><button type="button" class="btn sm" id="saveDog">Kaydet</button><button type="button" class="btn sm ghost" id="cancelDog">Vazgeç</button></div></div>` : `<button type="button" class="link sm" id="editDog" style="margin-top:8px">Adı, doğum tarihi, cinsiyet: düzenle</button>`}</div>
<h2 class="sec">Sağlık</h2>
<div class="card"><h3>Kilo</h3>${spark}<div class="row" style="margin-top:8px"><input id="newW" type="text" inputmode="decimal" placeholder="Yeni kilo (kg)" aria-label="Yeni kilo" autocomplete="off"><button type="button" class="btn sm" id="saveW">Kaydet</button></div></div>
${S._wNote ? `<div class="alert warn">${S._wNote}</div>` : ""}
<div class="card"><h3>Pati ölçüsü</h3><p class="tiny mut">${PAW_HELP} Her kutudaki balon ayakkabının bedeni buna göre seçilir.</p><div class="row" style="margin-top:8px"><input id="pawP" type="text" inputmode="decimal" value="${esc(d.paw || "")}" placeholder="mm" aria-label="Pati ölçüsü (mm)" autocomplete="off"><button type="button" class="btn sm" id="savePaw">Kaydet</button></div>
<p class="tiny ${d.paw && !validPaw(d.paw) ? "err" : "mut"}" id="pawPHint" style="margin-top:6px">${validPaw(d.paw) ? pawText(d.paw) : d.paw ? "15 ile 130 mm arasında bir değer gir." : "Henüz girilmedi."}</p></div>
<label class="f">Alerjiler</label><div class="chips" data-multi="allergies" data-live="1">${ALLERGENS.map(([k, l]) => chip(l, d.allergies.includes(k), `data-v="${k}"`)).join("")}</div>
<p class="tiny mut" style="margin-top:6px">Seçilen içerikleri barındıran ürünler kutuna hiç girmez.</p>
${S.pendingBasket ? `<div class="alert info">Profil değişikliğine göre yeni bir sepet önerisi hazır: ${tl(basketTotals(S.pendingBasket).total)}/ay (şu an ${tl(monthlyPrice())}). <button type="button" class="btn sm" id="reviewRec" style="margin-top:8px">İncele ve onayla</button></div>` : ""}
<h2 class="sec">Karakter ve tercihler</h2>
<label class="f">Irk</label>${breedPicker()}
<label class="f">Çiğneme alışkanlığı</label><div class="seg" data-field="chew" data-live="1">${seg([["hafif", "Hafif"], ["orta", "Orta"], ["guclu", "Güçlü"]], d.chew)}</div>
<label class="f">Evden yemek</label><div class="seg" data-field="homeFood" data-live="1">${seg([["hayir", "Hayır"], ["bazen", "Bazen"], ["duzenli", "Düzenli"]], d.homeFood)}</div>
<label class="f">Aktivite</label><div class="seg" data-field="activity" data-live="1">${seg([["sakin", "Sakin"], ["orta", "Orta"], ["cok", "Çok aktif"]], d.activity)}</div>
<div class="card toys"><h3>Oyuncak tercihleri</h3>
<label class="f">Sevdiği oyuncak türleri <span class="mut nocap">(birden fazla seçebilirsin)</span></label><div class="chips" data-multi="toys" data-live="quiet">${TOYS.map(([k, l]) => chip(l, (d.toys || []).includes(k), `data-v="${k}"`)).join("")}</div>
<label class="f">Oyuncak boyu</label><div class="seg" data-field="toySize" data-live="quiet">${seg(TOY_SIZES, d.toySize)}</div>
<p class="tiny mut" style="margin-top:4px">Boyutu kendi ağzına göre seç; yutulabilecek kadar küçük oyuncak gönderilmez.</p>
<label class="f" for="toyNote">Açıklama <span class="mut nocap">(isteğe bağlı)</span></label>
<textarea id="toyNote" rows="3" maxlength="${NOTE_MAX}" placeholder="Örn. Gıcırtılı toplara bayılır, peluşları 5 dakikada parçalar. Halat oyuncakla çekişmeyi sever.">${esc(d.toyNote || "")}</textarea>
<p class="tiny mut" style="display:flex;justify-content:space-between;margin-top:4px"><span id="noteSaved">${d.toyNote ? "Kaydedildi" : "Yazdıkların otomatik kaydedilir."}</span><span id="noteCount">${(d.toyNote || "").length}/${NOTE_MAX}</span></p></div>
<p class="tiny mut" style="margin-top:10px">${S.plan === "std" ? "Standart pakette içerik otomatik uyarlanır, fiyat değişmez." : "Kişiselleştirilmiş pakette öneri gelir; fiyat yalnızca sen onaylarsan değişir. Alerjiyle çakışan ürünler hemen çıkarılır."}</p>
<button type="button" class="link sm" id="tourAgain" style="display:block;margin:14px auto 0">Uygulama tanıtımını tekrar izle</button>
${S._confirmReset ? `<div class="alert bad">Tüm veriler bu cihazdan silinecek. Emin misin?<div class="row" style="margin-top:8px"><button type="button" class="btn sm danger" id="doReset">Evet, sil</button><button type="button" class="btn sm ghost" id="noReset">Vazgeç</button></div></div>` : `<button type="button" class="btn warn" id="reset">Tüm verileri sil ve baştan başla</button>`}`);
  },

  ayarlar() {
    const c = S.consent || {}, ct = S.contact || {};
    const row = (k, v) => `<div class="kv"><span>${k}</span><b>${v ? esc(v) : '<span class="mut">[eklenecek]</span>'}</b></div>`;
    return shell("Profil", `${subnav()}
${supportCard()}
<h2 class="sec">İletişim bilgilerim</h2><div class="card">
<label class="f" for="cEmail" style="margin-top:0">E-posta</label><input id="cEmail" type="email" inputmode="email" autocomplete="email" maxlength="120" value="${esc(ct.email || "")}" placeholder="ornek@eposta.com">
<label class="f" for="cPhone">Cep telefonu</label><input id="cPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(ct.phone || "")}" placeholder="05xx xxx xx xx">
<p class="tiny mut" id="cHint" style="margin-top:6px">${contactHint()}</p></div>
<h2 class="sec">Pazarlama iletileri</h2><div class="card">
<label class="ck sw"><input type="checkbox" id="mMail" ${c.mail ? "checked" : ""}><span>Kampanya e-postaları</span></label>
<label class="ck sw"><input type="checkbox" id="mSms" ${c.sms ? "checked" : ""}><span>Kampanya SMS'leri</span></label>
${c.mail || c.sms ? `<button type="button" class="btn sm ghost" id="mktOff" style="margin-top:8px">Tüm pazarlama iletilerinden çık</button>` : `<p class="tiny mut" style="margin-top:6px">Pazarlama iletisi almıyorsun.${c.mktAt ? ` Son değişiklik: ${fmtDate(pd(c.mktAt))}.` : ""}</p>`}
<p class="tiny mut" style="margin-top:8px">Sipariş, ödeme, teslimat ve aşı hatırlatmaları pazarlama iletisi değildir; bu ayardan etkilenmez. Canlı sürümde iznin İleti Yönetim Sistemi'ne (İYS) iletilir; her kampanya e-postasının altında da "abonelikten çık" bağlantısı bulunur.</p></div>
<h2 class="sec">Abonelik</h2><div class="card">
${row("Otomatik yenileme", S.status === "cancelled" ? "Kapalı (iptal edildi)" : `Açık · her ay, teslimattan ${LOCK_DAYS} gün önce`)}
${c.renew ? row("Şartlar kabul tarihi", fmtDate(pd(c.renew))) : ""}
${S.status !== "cancelled" ? `<button type="button" class="link sm" id="toCancel" style="margin-top:8px;color:var(--bad)">Aboneliği iptal et</button>` : ""}</div>
<h2 class="sec">Yasal</h2><div class="card legal">
<button type="button" class="lrow" data-doc="aydinlatma"><span>Aydınlatma metni (KVKK)</span><span aria-hidden="true">›</span></button>
<button type="button" class="lrow" data-doc="sartlar"><span>Abonelik ve otomatik yenileme şartları</span><span aria-hidden="true">›</span></button>
<button type="button" class="lrow" data-doc="sirket"><span>Şirket bilgileri</span><span aria-hidden="true">›</span></button></div>
<h2 class="sec">Satıcı</h2><div class="card">${row("Unvan", COMPANY.unvan)}${row("Adres", COMPANY.adres)}${row("E-posta", COMPANY.eposta)}${row("Telefon", COMPANY.tel)}</div>
<p class="tiny mut center" style="margin-top:14px">havcep prototip v1.5</p>`);
  },

  puan() {
    const SEASON = seasonAt(), total = totalPts(), start = pd(SEASON.start), end = pd(SEASON.end);
    const pct = Math.max(0, Math.min(100, ((today() - start) / (end - start)) * 100));
    const left = Math.max(0, Math.round((end - today()) / 864e5));
    const ym = iso(today()).slice(0, 7);
    const month = seasonPts().filter((x) => x.d.slice(0, 7) === ym).reduce((a, x) => a + x.p, 0);
    const fmtR = (d) => pd(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
    const before = iso(today()) < SEASON.start, after = SEASON.no > 1 && iso(today()) < iso(addDays(start, 31)); // yeni sezonun ilk ayında geçen sezonun duyurusu
    const ch = pointChances();
    const log = [...seasonPts()].reverse().slice(0, 15);
    return shell("Profil", `${subnav()}
<div class="hero ptshero"><p class="tiny">${SEASON.no}. sezon · ${fmtR(SEASON.start)} – ${fmtR(SEASON.end)}</p>
<div class="ptsbig"><b>${total.toLocaleString("tr-TR")}</b><span>puan</span></div>
<div class="sbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Sezonun geçen kısmı"><i style="width:${pct}%"></i></div>
<p class="tiny">${before ? "Sezon henüz başlamadı" : `Sezonun bitmesine ${left} gün · bu ay +${month}`}${after ? `<br>${SEASON.no - 1}. sezon bitti; kazanan açıklanacak. Yeni sezonda puanlar sıfırdan başladı.` : ""}</p></div>
<div class="card prize"><span class="pic" aria-hidden="true">${picon("J", 40)}</span><div><h3>Sezon ödülü: sürpriz hediye</h3><p class="small">12 ayın sonunda en çok puanı toplayan abone sürpriz bir hediye kazanır. Sıralama canlı sürümde burada görünecek.</p></div></div>
${ch.length && inSeason() ? `<h2 class="sec">Şimdi kazanabileceklerin</h2><div class="chances">${ch.join("")}</div>` : ""}
<h2 class="sec">Nasıl puan kazanılır</h2>
<p class="tiny mut" style="margin:-4px 0 8px">Ayrıntı için göreve dokun.</p>
<div class="card rules">${RULES.map(([k, t, p, d, go, gl]) => { const on = S._rule === k; return `<div class="rule${on ? " on" : ""}"><button type="button" class="rhead" data-rule="${k}" aria-expanded="${on}" aria-controls="rd-${k}"><b>${t}</b><em>+${p}</em><i aria-hidden="true"></i></button>${on ? `<div class="rdet" id="rd-${k}"><p>${d}</p><button type="button" class="link sm" data-tab="${go}">${gl} ›</button></div>` : ""}</div>`; }).join("")}</div>
<h2 class="sec">Son kazandıkların</h2>
<div class="card plog">${log.length ? log.map((x) => `<div class="pl"><div><b>${esc(x.w)}</b><span>${fmtShort(x.d)}</span></div><em>+${x.p}</em></div>`).join("") : `<p class="small mut">Henüz puan yok. Kutun gelince, cepleri açtıkça ve aşılarını işledikçe burada birikir.</p>`}</div>
<p class="tiny mut" style="margin-top:12px">Bu prototipte puanlar telefonda tutulur. Canlı sürümde sunucuda doğrulanır (örneğin aşı için karne fotoğrafı). Yarışmanın katılım koşulları ve gerekli izinler yayından önce bir hukukçuyla netleştirilmelidir.</p>`);
  },

  abone() {
    if (S._cancel) return cancelScreen();
    const paused = S.status === "paused";
    const st = paused ? `Duraklatıldı (${fmtDate(S.pausedUntil)} tarihine kadar)` : S.skipDate ? `${fmtDate(S.skipDate)} kutusu atlanacak` : "Aktif";
    const nd = nextDelivery();
    return shell("Profil", `${subnav()}
<div class="hero"><h3>${planName()} · aylık</h3><p>Durum: ${st}<br>Sıradaki teslimat ${fmtDate(nd)} · ödeme ${fmtDate(chargeDateOf(nd))}<br>Tutar ${tl(nextBoxPrice())}${oneTimeTotals(nextOneTime()).cep ? " (tek seferlikler dahil)" : ""}</p></div>
<label class="f">Teslimat günü (her ay)</label>${S.paidFor ? `<p class="tiny mut">${fmtDate(S.paidFor)} kutusunun ödemesi alındı; o kutu bu tarihte gelir. Yeni gün sonraki kutudan itibaren geçerli olur.</p>` : ""}<div class="days chips">${DAYS.map((d) => chip(String(d), S.deliveryDay === d, `data-day="${d}"`)).join("")}</div>
<div class="list" style="margin-top:10px">
<div class="li"><span>Paket</span><span>${planName()} · ${tl(monthlyPrice(), S.plan === "std" ? 0 : 2)}/ay</span></div>${S.status !== "cancelled" ? `<button type="button" class="li" ${S.plan === "kis" ? 'id="toStd"' : 'id="toKis"'}><span>${S.plan === "kis" ? `Standart pakete geç (${tl(D.pStd, 0)}/ay)` : "Kişiselleştirilmiş pakete geç"}</span><span aria-hidden="true">›</span></button>` : ""}<button type="button" class="li" data-tab="kutu"><span>Kutunun içeriği</span><span aria-hidden="true">›</span></button>
${S._editAddr ? `<div class="li col"><label class="f" for="addrIn" style="margin-top:0">Adres</label><textarea id="addrIn" rows="2" maxlength="200">${esc(S.address)}</textarea><div class="row" style="margin-top:8px"><button type="button" class="btn sm" id="addrSave">Kaydet</button><button type="button" class="btn sm ghost" id="addrCancel">Vazgeç</button></div></div>`
      : `<button type="button" class="li" id="addrEdit"><span>Adres</span><span class="ell">${esc(S.address)} ›</span></button>`}
<div class="li static"><span>Ödeme yöntemi</span><span>Canlı sürümde</span></div></div>
<div class="row" style="margin-top:14px"><button type="button" class="btn ghost" style="margin:0" id="skip" ${paused ? "disabled" : ""}>${S.skipDate ? "Atlamayı geri al" : "1 ay atla"}</button>
<button type="button" class="btn ghost" style="margin:0" id="pause">${paused ? "Devam ettir" : "2 ay duraklat"}</button></div>
<button type="button" class="btn warn" id="cancel">Aboneliği iptal et</button>`);
  },
};

function cancelScreen() {
  const nd = nextDelivery();
  return shell("İptal", `
<p><b>Gitmene üzüldük.</b> ${lockedDelivery() ? `${fmtDate(nd)} kutusunun ödemesi alındı ve kutu gönderilecek. İptal, sonraki aydan itibaren geçerli olur.` : `${fmtDate(chargeDateOf(nd))} tarihli ödeme alınmadan iptal edersen yeni kutu gönderilmez.`}</p>
<label class="f">Neden? (isteğe bağlı)</label><div class="chips">${["Pahalı geldi", "Çok ürün birikti", "Köpeğim sevmedi", "Diğer"].map((r) => chip(r, S._reason === r, `data-r="${r}"`)).join("")}</div>
${S._reason === "Pahalı geldi" ? `<div class="alert warn">${S.plan === "kis" ? (D.pStd < monthlyPrice() ? `Sepetini küçültebilir ya da Standart pakete (${tl(D.pStd, 0)}/ay) geçebilirsin.` : "Sepetini küçültebilir ya da 2 ay ara verebilirsin; ara süresince ödeme alınmaz.") : `Kişiselleştirilmiş pakette yalnızca istediğin ürünleri seçersin; kutu ${tl(D.minSepet + D.hizmet, 0)}'den başlar. Ya da 2 ay ara verebilirsin; bu sürede ödeme alınmaz.<button type="button" class="btn sm ghost" id="toKis" style="margin-top:8px">Kutumu kendim seçeyim</button>`}</div>` : ""}
${S._reason === "Çok ürün birikti" ? `<div class="alert warn">2 ay ara verebilirsin; ödeme alınmaz.</div>` : ""}
${S._reason === "Köpeğim sevmedi" ? `<div class="alert warn">Profilden çiğneme ve alerji bilgisini güncellersen sonraki kutu ona göre hazırlanır.</div>` : ""}
<button type="button" class="btn" id="pause2" ${S.status === "paused" ? "disabled" : ""}>2 ay ara ver</button>
<button type="button" class="btn ghost" id="doCancel">Yine de iptal et</button>
<button type="button" class="btn warn" id="noCancel" style="color:var(--ink2)">Vazgeç</button>`, { back: "__closeCancel" });
}

/* ------------------------------------------------------------ onboarding doğrulama */
const pawOk = () => validPaw(S.dog.paw) || (S.dog.pawLater && !S.dog.paw);
const ob1Ok = () => S.dog.name.trim().length > 0 && validWeight(S.dog.weight) && pawOk() && !!S.dog.breed;
function ob1Hint() {
  const m = [];
  if (!S.dog.name.trim()) m.push("adını");
  if (!S.dog.breed) m.push("ırkını");
  if (!validWeight(S.dog.weight)) m.push("kilosunu");
  if (!pawOk()) m.push("pati ölçüsünü");
  return m.length ? `Devam etmek için ${m.join(", ")} gir.` : "";
}
// aşı formundaki yazılanlar yeniden çizimde kaybolmasın
function keepVacForm() {
  const n = $("#vname"), d = $("#vdone"), x = $("#vnext"), q = $("#vq");
  if (n) S._vname = n.value; if (d) S._vdone = d.value; if (x) S._vnext = x.value; if (q) S._vq = q.value;
}
function readOb1() {
  const n = $("#name"), b = $("#birth"), w = $("#weight"), pw = $("#paw");
  if (n) S.dog.name = n.value; if (b) S.dog.birth = b.value; if (w) S.dog.weight = w.value.replace(",", ".").trim();
  if (pw) S.dog.paw = pw.value.replace(",", ".").trim();
  save();
}

/* ------------------------------------------------------------ kutu düzenleme */
function openBuild(ctx, { mode = "duzenli", onlyOnce = false, seed } = {}) {
  const [b] = stripBlocked(seed || (sum(S.basket) ? S.basket : recommend()));
  const [o] = stripBlocked(S.oneTime || {});
  S.draft = { ctx, onlyOnce, b, o, b0: { ...b }, o0: { ...o } };
  set({ step: "build", _cat: "all", _mode: mode, _leaveAsk: false });
}
function commitBuild() {
  const dr = S.draft;
  if (!dr.onlyOnce) { S.basket = dr.b; S.plan = "kis"; S.pendingBasket = null; }
  const hasOT = sum(dr.o) > 0;
  S.oneTime = hasOT ? dr.o : {};
  S.oneTimeFor = hasOT ? iso(editableDelivery()) : null;
  const ctx = dr.ctx; S.draft = null;
  return ctx;
}
function buildBack() {
  const dr = S.draft;
  if (!dr) return set({ step: "app" });
  if (dr.ctx === "onboard") { S.basket = dr.b; S.oneTime = dr.o; S.draft = null; return set({ step: "ob3" }); }
  const dirty = JSON.stringify(dr.b) !== JSON.stringify(dr.b0) || JSON.stringify(dr.o) !== JSON.stringify(dr.o0);
  if (dirty && !S._leaveAsk) return set({ _leaveAsk: true });
  S.draft = null; set({ step: "app", tab: "kutu", _leaveAsk: false });
}
function profileChanged(quiet = false) {
  if (S.step !== "app") return;
  if (S.plan === "kis") {
    const [b, removed] = stripBlocked(S.basket);
    const [o, removedO] = stripBlocked(S.oneTime);
    S.basket = b; S.oneTime = o;
    const rec = recommend();
    S.pendingBasket = JSON.stringify(rec) !== JSON.stringify(b) ? rec : null;
    if (removed || removedO) {
      const below = !basketTotals(b).okMin;
      toast(below ? "Alerjiyle çakışan ürünler çıkarıldı; sepet minimumun altına düştü. Öneriyi inceleyip onayla." : "Alerjiyle çakışan ürünler kutundan çıkarıldı.");
    }
  } else {
    const [o, removedO] = stripBlocked(S.oneTime); S.oneTime = o;
    if (removedO || !quiet) toast(removedO ? "Standart kutun uyarlandı; çakışan tek seferlik ürünler çıkarıldı." : "Standart kutun profile göre uyarlandı; fiyat aynı.");
  }
}

/* ------------------------------------------------------------ çizim */
let lastView = "";
function render() {
  syncBilling(); autoResume(); syncBilling(); cleanOneTime(); // ara bitmeden önce aradaki aylar işlenir
  const app = $("#app");
  const main0 = app.querySelector("main");
  const tabsX = (app.querySelector("main .tabs") || {}).scrollLeft || 0; // kategori şeridi yeniden çizimde başa dönmesin
  const view = S.step + "/" + S.tab + "/" + (S._cancel ? 1 : 0);
  const keepScroll = view === lastView && main0 ? main0.scrollTop : 0;
  const active = document.activeElement && document.activeElement.id;
  let html;
  if (S.step === "app") {
    if (S.status === "cancelled" && ((S.tab === "kutu" && !S._adv) || S.tab === "abone")) {
      html = shell(S.tab === "abone" ? "Profil" : "Abonelik iptal edildi", `${S.tab === "abone" ? subnav() : `${reminderBanner()}${adventEntry().html}`}<p style="margin-top:20px">Aboneliğin iptal edildi; yeni ödeme alınmayacak.${S.paidFor ? ` Ödemesi alınmış ${fmtDate(S.paidFor)} kutun yine gelecek.` : ""} Aşılar, Profil ve varsa Advent takvimin kullanılmaya devam eder; aşı hatırlatmaları sürer.</p>${S.tab === "kutu" && !S.paidFor ? `<p class="small" style="margin:10px 0">Yeniden başlatırsan ilk kutu <b>${fmtDate(scheduleFrom(addDays(today(), LOCK_DAYS - 1)))}</b> gelir.</p>` : ""}<button type="button" class="btn" id="reactivate">Aboneliği yeniden başlat</button>${S.tab === "kutu" ? advCard() : ""}
${S._confirmReset ? `<div class="alert bad">Tüm veriler silinecek. Emin misin?<div class="row" style="margin-top:8px"><button type="button" class="btn sm danger" id="doReset">Evet, sil</button><button type="button" class="btn sm ghost" id="noReset">Vazgeç</button></div></div>` : `<button type="button" class="btn warn" id="reset">Tüm verileri sil</button>`}`);
    } else html = screens[S.tab]();
  } else if (S.step === "build") {
    if (!S.draft) { S.step = S.plan ? "app" : "ob3"; return render(); }
    html = screens.build();
  } else html = (screens[S.step] || screens.welcome)();
  if (S._doc && DOCS[S._doc]) html = docScreen();
  const touring = S.step === "app" && S.tour > 0;
  if (touring) html += tourSheet();
  else if (S.step === "app" && S._promo && advSaleOpen()) html += promoSheet();
  if (S.step === "app" && profileComplete() && !(S.points || []).some((x) => x.k === profilKey())) setTimeout(() => { if (award(profilKey(), 30, "Profil tamamlandı")) render(); }, 0);
  app.innerHTML = html;
  { const tb = app.querySelector("main .tabs"), on = tb && tb.querySelector(".chip.on");
    if (tb) { tb.scrollLeft = tabsX; if (on && (on.offsetLeft < tb.scrollLeft || on.offsetLeft + on.offsetWidth > tb.scrollLeft + tb.clientWidth)) tb.scrollLeft = on.offsetLeft - 12; } }
  // Ekran okuyucu için başlık sırası: h1'den sonra doğrudan h3 gelirse (bölüm başlığı yoksa) seviye 2 okunur; görünüm değişmez
  { let last = app.querySelector("header h1") ? 1 : 0; app.querySelectorAll("main h1, main h2, main h3").forEach((h) => { let lv = +h.tagName[1]; if (lv > last + 1) { lv = last + 1; h.setAttribute("aria-level", lv); } last = lv; }); }
  if (touring) { const tt = TOUR[Math.min(TOUR.length, S.tour) - 1]; for (const k of [tt.tab, tt.tab2]) { const tb = k && app.querySelector(`nav.tabbar [data-tab="${k}"]`); if (tb) tb.classList.add("tourhi"); } const nx = $("#tourNext"); if (nx && document.activeElement === document.body) nx.focus({ preventScroll: true }); }
  app.classList.toggle("no-nav", !app.querySelector("nav.tabbar"));
  const main = app.querySelector("main");
  if (main) main.scrollTop = keepScroll;
  if (active && view === lastView) { const el = document.getElementById(active); if (el && el.tagName !== "BUTTON") el.focus(); }
  lastView = view;
  notifyDue();
  renderedDay = iso(today());
  armBack();
}
// Ana ekrandaki uygulama arka plandan yeniden yüklenmeden dönebilir (özellikle iPhone). Gün değiştiyse ekran, kutu ve ödeme
// hesapları yenilenir; aynı gün içindeyse yalnızca aşı bildirimi (saat 09:00 geçtiyse) kontrol edilir.
let renderedDay = null;

/* ---------------------------------------------- yakınlaştırma kapalı
   iOS Safari, user-scalable=no ayarını yok sayar; iki parmakla yakınlaştırma ve çift dokunma burada engellenir. */
["gesturestart", "gesturechange", "gestureend"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener("touchend", (e) => { const n = Date.now(); if (n - lastTouchEnd < 300 && !e.target.closest("input,textarea,select,button,a,label")) e.preventDefault(); lastTouchEnd = n; }, { passive: false });

/* ---------------------------------------------- telefonun geri tuşu / geri kaydırma hareketi
   Uygulama içinde gidilecek bir "geri" varsa önce o yapılır; yoksa tarayıcının kendi geri davranışı (uygulamadan çıkış).
   Yalnızca uygulama kendi penceresindeyken (ana ekran, tarayıcı sekmesi); başka bir sayfaya gömülüyken o sayfanın geçmişine dokunmaz. */
const HIST = (() => { try { return window.top === window && !!history.pushState; } catch (e) { return false; } })();
function backAction() {
  if (S.step === "app" && S.tour > 0) return () => set({ tour: 0, tourDone: true });
  if (S._promo) return () => set({ _promo: false });
  const b = document.querySelector("header.top .back"); if (b) return () => b.click();
  if (S.step !== "app") return null;
  if (S._vform) return () => set({ _vform: false, _vpick: false });
  if (S._rule) return () => set({ _rule: null });
  if (S.tab === "abone" || S.tab === "puan" || S.tab === "ayarlar") return () => set({ tab: "profil" });
  if (S.tab !== "kutu") return () => set({ tab: "kutu", _day: null });
  return null;
}
function armBack() {
  if (!HIST || !backAction()) return;
  try { if (!(history.state && history.state.hv)) history.pushState({ hv: 1 }, ""); } catch (e) { /* geçmiş kullanılamıyor */ }
}
if (HIST) window.addEventListener("popstate", () => {
  const act = backAction();
  if (act) { act(); window.scrollTo(0, 0); }
  else history.back(); // gidilecek iç ekran yok: gerçekten geri (uygulamadan çık)
});

/* ---------------------------------------------- aynı anda iki pencere (ör. tarayıcı sekmesi ve ana ekran uygulaması)
   Öbür pencerede kaydedilen veri buraya da alınır; böylece bu pencere eski haliyle kaydedip onu silmez. */
window.addEventListener("storage", (e) => {
  if (e.key !== KEY || !e.newValue) return;
  let data; try { data = JSON.parse(e.newValue); } catch (er) { return; }
  const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value;
  const tab = S.tab, keep = {}; for (const k of Object.keys(S)) if (k.startsWith("_")) keep[k] = S[k];
  S = load(data);
  if (S.step === "app" && tab) S.tab = tab;
  if (typing) Object.assign(S, keep); // yazılan metin kaybolmasın; form açık kalır, veri yine de güncellendi
  else { render(); toast("Başka bir pencerede yapılan değişiklikler yüklendi."); }
});
function refreshIfStale() {
  if (document.visibilityState === "hidden") return;
  if (renderedDay && iso(today()) !== renderedDay) { const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.value) return; render(); }
  else notifyDue();
}
document.addEventListener("visibilitychange", refreshIfStale);
window.addEventListener("focus", refreshIfStale);
setInterval(refreshIfStale, 60000);

/* ------------------------------------------------------------ olaylar */
document.addEventListener("click", (e) => {
  const el = e.target.closest("button,[data-plan]");
  if (!el || el.disabled) return;
  const ds = el.dataset;
  if (ds.go) {
    if (ds.go === "__buildBack") return buildBack();
    if (ds.go === "__toBuild") return openBuild("onboard");
    if (ds.go === "__closeCancel") return set({ _cancel: false, _reason: null });
    if (ds.go === "__advBack") return set({ _adv: false, _advErr: "" });
    if (ds.go === "__toKutu") return set({ tab: "kutu", _day: null });
    if (ds.go === "__docBack") { set({ _doc: null }); window.scrollTo(0, 0); return; }
    if (S.step === "ob1") readOb1();
    return set({ step: ds.go });
  }
  if (S._adv) keepAdvForm();
  if (S._editDog) { const a = $("#pName"), b = $("#pBirth"); if (a) S._pName = a.value; if (b) S._pBirth = b.value; }
  if (ds.advfor) return set({ _advFor: ds.advfor, _advErr: "" });
  if (ds.advsize) return set({ _advSize: ds.advsize });
  if (ds.advq) return set({ _advQty: Math.min(ADV_MAX, Math.max(1, (S._advQty || 1) + +ds.advq)) });
  if (ds.advcancel) {
    const prev = S.advOrders, o = prev.find((x) => String(x.id) === ds.advcancel);
    set({ advOrders: prev.filter((x) => x !== o) });
    toast(`Advent Secret Box siparişi iptal edildi (${o.qty} adet).`, { label: "Geri al", run: () => set({ advOrders: prev }) });
    return;
  }
  if (S.tour > 0 && S.step === "app" && !["tourNext", "tourBack", "tourSkip", "tourBg"].includes(el.id)) return; // tanıtım açıkken arkadaki ekran tıklanmaz
  if (ds.tab) { S._adv = false; S._cancel = false; S._editAddr = false; S._confirmReset = false; if (ds.tab !== "profil") S._wNote = ""; set({ tab: ds.tab, step: "app", _day: null });
    const f = ds.focus && $(ds.focus);
    if (f) { f.scrollIntoView({ block: "center" }); (f.matches("input") ? f : f.querySelector("button") || f).focus({ preventScroll: true }); }
    return; }
  if (ds.plan) return set({ plan: ds.plan });
  if ("breed" in ds) {
    if (S.step === "ob1") readOb1();
    S.dog.breed = ds.breed; save(); render();
    if (!ds.breed) { const q = $("#breedQ"); if (q) q.focus(); }
    else if (S.step === "app") toast("Irk güncellendi: " + ds.breed);
    return;
  }
  if (ds.mode) return set({ _mode: ds.mode });
  if (ds.inc || ds.dec) {
    const dr = S.draft; if (!dr) return;
    const key = (dr.onlyOnce || S._mode === "tek") ? "o" : "b";
    const c = ds.inc || ds.dec;
    dr[key] = { ...dr[key], [c]: Math.max(0, (dr[key][c] || 0) + (ds.inc ? 1 : -1)) };
    if (!dr[key][c]) delete dr[key][c];
    return set({ _leaveAsk: false });
  }
  if (ds.cat) return set({ _cat: ds.cat });
  if (ds.day) {
    const d = +ds.day; set({ deliveryDay: d, dayChangedAt: S.step === "app" ? iso(today()) : S.dayChangedAt });
    if (S.step === "app") toast(`Teslimat günü her ayın ${d}. günü oldu. Sıradaki teslimat: ${fmtDate(nextDelivery())}.`);
    return;
  }
  if (ds.cep) return set({ _day: +ds.cep });
  if (ds.favadd) {
    const c = ds.favadd, prev = { ...S.oneTime };
    S.oneTime = { ...S.oneTime, [c]: (S.oneTime[c] || 0) + 1 }; S.oneTimeFor = iso(editableDelivery());
    set({}); toast(`${ITEM[c].name.split("(")[0].trim()} ${fmtShort(editableDelivery())} kutusuna eklendi (+${tl(ITEM[c].price)}).`, { label: "Geri al", run: () => set({ oneTime: prev }) });
    return;
  }
  if (ds.rate) {
    const same = S.ratings[ds.n] === ds.rate;
    const r = { ...S.ratings }; if (same) delete r[ds.n]; else r[ds.n] = ds.rate;
    set({ ratings: r, rcode: { ...(S.rcode || {}), [ds.n]: ds.code || "" } });
    if (!same) award(`puanla:${ds.n}`, 3, "Cep puanlandı");
    return;
  }
  if (ds.sup && !SUPPORT.wa) { toast("Destek hattı numarası henüz eklenmedi (prototip). Canlı sürümde WhatsApp açılır."); return; }
  if (ds.doc) { set({ _doc: ds.doc }); window.scrollTo(0, 0); return; }
  if (ds.aday) return set({ _aday: +ds.aday });
  if (ds.advopen) {
    const y = advCalYear(), k = +ds.advopen; if (!y) return;
    S.advOpened = { ...(S.advOpened || {}), [`${y}:${k}`]: 1 }; set({ _aday: k });
    if (!S._advCal) award(`adv-cep:${y}:${k}`, k === advDay(y) ? 5 : 2, k === advDay(y) ? "Advent cebi gününde açıldı" : "Advent cebi açıldı");
    return;
  }
  if (ds.advrate) {
    const y = advCalYear(); if (!y) return;
    S.advRatings = { ...(S.advRatings || {}), [ds.n]: ds.advrate }; set({});
    if (!S._advCal) award(`adv-puan:${ds.n}`, 3, "Advent hediyesi puanlandı");
    return;
  }
  if (ds.advbuy) { set({ tab: "kutu", _adv: true, _advErr: "" }); window.scrollTo(0, 0); return; }
  if (ds.rule) { return set({ _rule: S._rule === ds.rule ? null : ds.rule }); }
  if (ds.vacdone) {
    const i = +ds.vacdone, v = S.vaccines[i]; if (!v || !vacMarkable(v)) return;
    const due = v.next, diff = Math.round((today() - pd(due)) / 864e5);
    const list = [...S.vaccines]; list[i] = { ...v, done: iso(today()), next: null };
    set({ vaccines: list, tab: "asi", _vNextFor: i });
    const recent = (S.points || []).some((x) => x.k.startsWith(`asiyap:${norm(v.name)}:`) && (today() - pd(x.d)) / 864e5 < 30);
    if (!recent) award(`asiyap:${norm(v.name)}:${due}`, Math.abs(diff) <= 7 ? 50 : 25, `${v.name} yapıldı`);
    const n = $("#vNextIn"); if (n) { n.scrollIntoView({ block: "center" }); n.focus({ preventScroll: true }); }
    return;
  }
  if (ds.vnextedit) { set({ _vNextFor: +ds.vnextedit }); const n = $("#vNextIn"); if (n) n.focus(); return; }
  if (ds.vnextsave) {
    const i = +ds.vnextsave, v = S.vaccines[i], val = ($("#vNextIn") || {}).value || "", er = $("#vNextErr");
    if (!val || val <= iso(today())) { if (er) er.textContent = "Bugünden sonraki bir tarih seç."; return; }
    if (val > iso(addDays(today(), 366 * 3))) { if (er) er.textContent = "Tarih 3 yıldan ileride görünüyor; yılı kontrol et."; return; }
    const list = [...S.vaccines]; list[i] = { ...v, next: val, remind: true };
    set({ vaccines: list, _vNextFor: null }); toast(`Sonraki ${v.name}: ${fmtDate(val)}. 1 gün önce ve aşı günü hatırlatılır.`); return;
  }
  if (ds.delvac) {
    const prev = [...S.vaccines]; const v = [...S.vaccines]; const [rm] = v.splice(+ds.delvac, 1);
    set({ vaccines: v, _vNextFor: null }); toast(`"${rm.name}" silindi.`, { label: "Geri al", run: () => set({ vaccines: prev }) });
    return;
  }
  if (ds.r) return set({ _reason: S._reason === ds.r ? null : ds.r });
  if (ds.vtype) { keepVacForm(); S._vtype = ds.vtype; S._vpick = false; if (ds.vtype !== "__other") S._vname = ""; render(); if (ds.vtype === "__other") { const n = $("#vname"); if (n) n.focus(); } else { const d = $("#vdone"); if (d) d.focus({ preventScroll: true }); } return; }
  if (ds.remind) { const v = [...S.vaccines]; v[+ds.remind] = { ...v[+ds.remind], remind: v[+ds.remind].remind === false }; set({ vaccines: v }); toast(v[+ds.remind].remind ? "Hatırlatma açıldı." : "Hatırlatma kapatıldı."); return; }
  if (ds.ics) { const v = S.vaccines[+ds.ics]; downloadIcs([v], `asi-${norm(v.name).replace(/ /g, "-")}.ics`).then((ok) => ok && toast("Takvim dosyası indirildi. Açınca 1 gün önce ve aşı günü alarmı kurulur.")); return; }
  const multi = el.closest("[data-multi]");
  if (multi && ds.v) {
    const f = multi.dataset.multi, v = ds.v, cur = S.dog[f];
    S.dog[f] = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (multi.dataset.live) profileChanged(multi.dataset.live === "quiet");
    save(); return render();
  }
  const sg = el.closest(".seg");
  if (sg && ds.v && sg.dataset.field) {
    if (S.step === "ob1") readOb1();
    const f = sg.dataset.field;
    S.dog[f] = f === "toySize" && S.dog[f] === ds.v ? "" : ds.v; // boyu tekrar dokununca seçimi kaldır
    if (sg.dataset.live) profileChanged(sg.dataset.live === "quiet"); save(); return render();
  }

  switch (el.id) {
    case "tourNext": set(S.tour >= TOUR.length ? { tour: 0, tourDone: true } : { tour: S.tour + 1 }); if (!S.tour) toast("Hazırsın. Tanıtımı Profil'den tekrar izleyebilirsin."); break;
    case "tourBack": set({ tour: Math.max(1, S.tour - 1) }); break;
    case "tourSkip": case "tourBg": set({ tour: 0, tourDone: true }); toast("Tanıtımı Profil'den tekrar izleyebilirsin."); break;
    case "tourAgain": set({ tour: 1 }); break;
    case "vacAdd": {
      if (S._vform) { keepVacForm(); set({ _vpick: true }); } else set({ _vform: true, _vpick: true, _vtype: "", _vq: "", _vErr: "" });
      const f = $("#vacForm"); if (f) { const rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; f.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "start" }); const q = $("#vq"); if (q) setTimeout(() => q.focus({ preventScroll: true }), rm ? 0 : 350); }
      break;
    }
    case "vacClose": set({ _vform: false, _vpick: false }); break;
    case "vPick": keepVacForm(); set({ _vpick: !S._vpick }); if (S._vpick) { const q = $("#vq"); if (q) q.focus({ preventScroll: true }); } break;
    case "pawLater": { const pw = $("#paw"); if (pw) S.dog.paw = pw.value.replace(",", ".").trim(); set({ dog: { ...S.dog, pawLater: !(S.dog.pawLater && !S.dog.paw), paw: "" } }); break; }
    case "editDog": set({ _editDog: true, _pName: S.dog.name, _pBirth: S.dog.birth, _pErr: "" }); break;
    case "cancelDog": set({ _editDog: false, _pErr: "" }); break;
    case "saveDog": {
      const nm2 = (S._pName || "").trim(), b = S._pBirth || "";
      if (!nm2) { set({ _pErr: "Adını boş bırakma." }); break; }
      if (b && (b > iso(today()) || b < "1995-01-01")) { set({ _pErr: "Doğum tarihi bugünden sonra olamaz." }); break; }
      set({ dog: { ...S.dog, name: nm2.slice(0, 30), birth: b }, _editDog: false, _pErr: "" }); toast("Bilgiler güncellendi."); break;
    }
    case "nextFact": S._fact = (S._fact || 0) + 1; render(); break;
    case "savePaw": {
      const v = ($("#pawP").value || "").replace(",", ".").trim();
      if (!validPaw(v)) { const h = $("#pawPHint"); h.textContent = "15 ile 130 mm arasında bir değer gir."; h.className = "tiny err"; break; }
      set({ dog: { ...S.dog, paw: v } }); toast(`Pati ölçüsü kaydedildi: ayakkabı bedeni ${bootSize(v)}.`);
      break;
    }
    case "advOpen": set({ _adv: true, _advFor: "ben", _advQty: 1, _advErr: "", _advName: "", _advAddr: "", _advNote: "", _advSize: "orta" }); $("main").scrollTop = 0; break;
    case "advOrder": {
      const se = advSeason(), gift = (S._advFor || "ben") === "hediye", qty = S._advQty || 1;
      const name = gift ? (S._advName || "").trim() : S.dog.name, addr = gift ? (S._advAddr || "").trim() : S.address;
      if (gift && !name) { set({ _advErr: "Hediye edilecek köpeğin adını yaz." }); $("#advName").focus(); break; }
      if (gift && addr.length < 10) { set({ _advErr: "Teslimat adresini eksiksiz yaz." }); $("#advAddr").focus(); break; }
      const o = { id: Date.now(), year: se.year, forWhom: gift ? "hediye" : "ben", name, address: addr, size: gift ? (S._advSize || "orta") : dogSize(), qty, total: D.pAdv * qty, note: gift ? (S._advNote || "").trim() : "", at: iso(today()) };
      set({ advOrders: [...(S.advOrders || []), o], _adv: false, _advErr: "" });
      award("adv:" + o.id, 50, "Advent Secret Box siparişi");
      toast(`Advent Secret Box siparişin alındı: ${qty} adet, ${tl(o.total)}. ${fmtShort(se.ship)} kargoya verilir.`);
      break;
    }
    case "next": readOb1(); if (ob1Ok()) { const d = S.dog; set({ step: "ob2", dog: { ...d, name: d.name.trim(), weight: String(strictNum(d.weight)), paw: validPaw(d.paw) ? String(strictNum(d.paw)) : d.paw } }); } else render(); break;
    case "planNext": if (S.plan === "kis") openBuild("onboard"); else if (S.plan) set({ step: "ob4" }); break;
    case "recBtn": {
      const prev = { ...S.draft.b }; S.draft.b = recommend(); render();
      toast("Profile göre önerilen sepet uygulandı.", { label: "Geri al", run: () => { if (S.draft) { S.draft.b = prev; render(); } } });
      break;
    }
    case "clearOT": { const prev = { ...S.draft.o }; S.draft.o = {}; render(); toast("Tek seferlik ürünler kaldırıldı.", { label: "Geri al", run: () => { if (S.draft) { S.draft.o = prev; render(); } } }); break; }
    case "buildOk": {
      const dirty = JSON.stringify(S.draft.b) !== JSON.stringify(S.draft.b0) || JSON.stringify(S.draft.o) !== JSON.stringify(S.draft.o0);
      const ctx = commitBuild();
      if (ctx === "onboard") set({ step: "ob4", _leaveAsk: false });
      else { set({ step: "app", tab: "kutu", _leaveAsk: false }); if (dirty) toast(`Kaydedildi. ${fmtDate(editableDelivery())} kutusundan itibaren geçerli.`); }
      break;
    }
    case "discard": S.draft = null; set({ step: "app", tab: "kutu", _leaveAsk: false }); break;
    case "finish": {
      if (!finishOk()) break;
      S.consent = { ...S.consent, kvkk: iso(today()), renew: iso(today()), mail: !!S._ckMkt, sms: !!S._ckMkt, mktAt: S._ckMkt ? iso(today()) : null };
      if (!S.weights.length) S.weights = [{ d: iso(today()), kg: parseFloat(S.dog.weight) }];
      set({ step: "app", tab: "kutu", startedAt: iso(today()), status: "active", tour: 1 });
      toast("Aboneliğin başladı (demo).");
      break;
    }
    case "openCep": {
      const bk = iso(currentBoxDate()); S.opened = { ...S.opened, [`${bk}:${ds.n}`]: 1 }; set({ _day: +ds.n, _justOpened: true });
      const onDay = iso(addDays(pd(bk), +ds.n - 1)) === iso(today());
      award(`cep:${bk}:${ds.n}`, onDay ? 5 : 2, onDay ? `${ds.n}. cep gününde açıldı` : `${ds.n}. cep açıldı`); break;
    }
    case "promoBuy": set({ _promo: false, tab: "kutu", _adv: true, _advErr: "" }); window.scrollTo(0, 0); break;
    case "promoNo": case "promoX": case "promoLater": set({ _promo: false }); break;
    case "advCalDemo": set(S._advCal ? { _advCal: null, _aday: null } : { _advCal: { y: advSeason().year, day: 5 }, _aday: null }); break;
    case "advDemo": set(S._advDemo ? { _advDemo: false, _promo: false } : { _advDemo: true, _promo: !advMine().length }); break;
    case "mktOff": S.consent = { ...S.consent, mail: false, sms: false, mktAt: iso(today()) }; save(); render(); toast("Tüm pazarlama iletilerinden çıktın. Sipariş ve aşı bildirimleri gelmeye devam eder."); break;
    case "toCancel": set({ tab: "abone", _cancel: true, _reason: null }); window.scrollTo(0, 0); break;
    case "demoStart": set({ demoDelivered: S.demoDelivered ? null : iso(addDays(today(), -3)), _day: null }); break;
    case "editBox": openBuild("app", { mode: "duzenli" }); break;
    case "addOnce": openBuild("app", { mode: "tek", onlyOnce: S.plan === "std" }); break;
    case "reviewRec": openBuild("app", { mode: "duzenli", seed: S.pendingBasket }); break;
    case "toKis": openBuild("app", { mode: "duzenli" }); break;
    case "toStd": {
      const prev = { plan: S.plan };
      set({ plan: "std", pendingBasket: null });
      toast(`Standart pakete geçildi: ${tl(D.pStd, 0)}/ay. Sepetin saklandı.`, { label: "Geri al", run: () => set(prev) });
      break;
    }
    case "notifAsk": {
      if (notifState() === "unsupported") { toast("Bu tarayıcıda bildirim kullanılamıyor; takvime ekle seçeneğini kullan."); break; }
      Notification.requestPermission().then(() => { render(); if (Notification.permission === "granted") toast("Bildirimler açıldı."); });
      break;
    }
    case "icsAll": {
      const list = S.vaccines.filter((v) => v.next && v.remind !== false && pd(v.next) >= today());
      downloadIcs(list, "asi-hatirlatmalari.ics").then((ok) => ok && toast(`${list.length} aşı takvim dosyasına eklendi.`)); break;
    }
    case "addVac": {
      const name = S._vtype === "__other" ? ($("#vname") ? $("#vname").value.trim() : "") : (S._vtype || ""), done = $("#vdone").value, next = $("#vnext").value, err = $("#vErr");
      if (!S._vtype) { err.textContent = "Aşı türünü seç."; set({ _vpick: true }); break; }
      if (!name) { err.textContent = "Aşının adını yaz."; $("#vname").focus(); break; }
      if (done && done > iso(today())) { err.textContent = "Yapıldığı tarih ileride olamaz; yapılacak aşı için Sonraki tarih alanını kullan."; $("#vdone").focus(); break; }
      if (done && next && next <= done) { err.textContent = "Sonraki tarih, yapıldığı tarihten sonra olmalı."; break; }
      if (next && next < iso(today())) { err.textContent = "Sonraki tarih geçmişte olamaz."; break; }
      if (done && S.dog.birth && done < S.dog.birth) { err.textContent = `Yapıldığı tarih ${S.dog.name ? gen(S.dog.name) : "köpeğin"} doğum tarihinden (${fmtDate(pd(S.dog.birth))}) önce olamaz.`; $("#vdone").focus(); break; }
      if (done && done < "1990-01-01") { err.textContent = "Yapıldığı tarihi kontrol et."; $("#vdone").focus(); break; }
      if (next && next > iso(addDays(today(), 366 * 3))) { err.textContent = "Sonraki tarih 3 yıldan ileride görünüyor; yılı kontrol et."; $("#vnext").focus(); break; }
      if (S.vaccines.some((v) => norm(v.name) === norm(name) && (v.done || null) === (done || null) && (v.next || null) === (next || null))) { err.textContent = "Bu kayıt zaten listede var."; break; }
      S._vtype = ""; S._vname = ""; S._vdone = ""; S._vnext = ""; S._vq = ""; S._vpick = false; S._vform = false;
      set({ vaccines: [...S.vaccines, { name, done: done || null, next: next || null, remind: true }] });
      if (done) award(`vac:${norm(name)}:${done}`, 20, `${name} kaydı`);
      toast(next ? `Kayıt eklendi. ${fmtShort(addDays(pd(next), -1))} ve ${fmtShort(next)} günü hatırlatılacak.` : "Kayıt eklendi.");
      break;
    }
    case "saveW": {
      const kg = strictNum($("#newW").value);
      if (!validWeight(kg)) { toast("0,5 ile 100 kg arasında bir kilo gir."); break; }
      const old = parseFloat(S.dog.weight) || kg;
      S.weights = [...S.weights.filter((w) => w.d !== iso(today())), { d: iso(today()), kg }]; S.dog.weight = String(kg); // aynı gün ikinci giriş öncekini düzeltir
      const ch = (kg - old) / old;
      if (Math.abs(ch) >= 0.05 || sizeClass(old) !== sizeClass(kg)) profileChanged();
      S._wNote = Math.abs(ch) >= 0.05 ? `Kilo ${ch > 0 ? "artışı" : "düşüşü"} algılandı (${String(old).replace(".", ",")} → ${String(kg).replace(".", ",")} kg). ${S.plan === "std" ? "Standart pakette ödül miktarı otomatik ayarlanır." : S.pendingBasket ? "Kişiselleştirilmiş kutun için yeni öneri hazırlandı." : "Mevcut sepetin yeni kiloya da uygun."} Kilo değişimi sürüyorsa veterinerine danış.` : "";
      save(); render(); if (!S._wNote) toast("Kilo kaydedildi.");
      award("kilo:" + iso(today()).slice(0, 7), 10, "Aylık kilo kaydı");
      break;
    }
    case "skip": {
      if (S.skipDate) { set({ skipDate: null }); toast(`Atlama geri alındı. Sıradaki teslimat: ${fmtDate(nextDelivery())}.`); break; }
      const sk = editableDelivery();
      set({ skipDate: iso(sk) });
      toast(`${fmtDate(sk)} kutusu atlandı.${S.paidFor ? ` Ödemesi alınan ${fmtShort(S.paidFor)} kutusu yine gelir.` : ""} Sıradaki teslimat: ${fmtDate(nextDelivery())}.`);
      break;
    }
    case "pause": case "pause2": {
      if (S.status === "paused") { set({ status: "active", pausedUntil: null, resumedAt: iso(today()) }); toast(`Abonelik devam ediyor. Sıradaki teslimat: ${fmtDate(nextDelivery())}.`); break; }
      const n = today();
      set({ status: "paused", pausedUntil: iso(monthDay(n.getFullYear(), n.getMonth() + 2, n.getDate())), skipDate: null, _cancel: false, _reason: null, tab: "abone" });
      toast(`2 ay ara verildi.${S.paidFor ? ` Ödemesi alınan ${fmtShort(S.paidFor)} kutusu yine gelir.` : ""} Sıradaki teslimat: ${fmtDate(nextDelivery())}.`);
      break;
    }
    case "cancel": set({ _cancel: true, _reason: null }); break;
    case "noCancel": set({ _cancel: false, _reason: null }); break;
    case "doCancel": {
      const keepOT = S.paidFor && S.oneTimeFor === S.paidFor; // ödemesi alınmış kutunun tek seferlikleri gönderilir
      set({ status: "cancelled", cancelledAt: iso(today()), skipDate: null, _cancel: false, _reason: null, oneTime: keepOT ? S.oneTime : {}, oneTimeFor: keepOT ? S.oneTimeFor : null });
      break;
    }
    case "reactivate": set({ status: "active", pausedUntil: null, skipDate: null, cancelledAt: null, resumedAt: iso(today()), tab: "abone" }); toast(`Aboneliğin yeniden başladı. Sıradaki teslimat: ${fmtDate(nextDelivery())}.`); break;
    case "addrEdit": set({ _editAddr: true }); setTimeout(() => { const a = $("#addrIn"); if (a) a.focus(); }, 0); break;
    case "addrCancel": set({ _editAddr: false }); break;
    case "addrSave": {
      const a = $("#addrIn").value.trim();
      if (a.length < 10) { toast("Adres çok kısa görünüyor."); break; }
      set({ address: a, _editAddr: false }); toast("Adres güncellendi.");
      break;
    }
    case "reset": set({ _confirmReset: true }); break;
    case "noReset": set({ _confirmReset: false }); break;
    case "doReset": try { localStorage.removeItem(KEY); } catch (e2) { /* yok */ } S = blank(); lastView = ""; save(); render(); break;
  }
});

document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "breedQ") { $("#breedRes").innerHTML = breedResults(e.target.value); return; }
  if (S.step === "ob1" && ["name", "birth", "weight", "paw"].includes(id)) {
    readOb1();
    const pBad = S.dog.paw !== "" && !validPaw(S.dog.paw), ph = $("#pawHint");
    ph.textContent = pBad ? "15 ile 130 mm arasında bir değer gir." : S.dog.paw ? pawText(S.dog.paw) : PAW_HELP;
    ph.className = "tiny " + (pBad ? "err" : "mut");
    const wBad = S.dog.weight !== "" && !validWeight(S.dog.weight);
    $("#age").textContent = ageText(S.dog.birth);
    const sz = $("#size");
    sz.textContent = wBad ? "0,5 ile 100 kg arasında bir değer gir." : S.dog.weight ? "Boyut sınıfı: " + sizeClass(S.dog.weight) : "";
    sz.className = "tiny " + (wBad ? "err" : "mut");
    $("#next").disabled = !ob1Ok();
    $("#nextHint").textContent = ob1Hint();
  }
  if (id === "food") { S.dog.food = e.target.value; save(); }
  if (id === "toyNote") {
    S.dog.toyNote = e.target.value.slice(0, NOTE_MAX); save();
    $("#noteCount").textContent = `${S.dog.toyNote.length}/${NOTE_MAX}`;
    $("#noteSaved").textContent = "Kaydedildi";
  }
  if (id === "addr") {
    S.address = e.target.value; save();
    $("#finish").disabled = !finishOk(); $("#addrHint").textContent = finishHint();
  }
  if (onCheck(e)) return;
  if (id === "cEmail" || id === "cPhone") { S.contact = { ...S.contact, [id === "cEmail" ? "email" : "phone"]: e.target.value.trim() }; save(); const h = $("#cHint"); if (h) h.textContent = contactHint(); }
  if (id === "vname" || id === "vdone" || id === "vnext") { const er = $("#vErr"); if (er) er.textContent = ""; keepVacForm(); }
  if (id === "vq") {
    const qq = norm(e.target.value); S._vq = e.target.value;
    document.querySelectorAll(".vlist .vgrp").forEach((g) => { let any = false; g.querySelectorAll(".vopt").forEach((o) => { const hit = !qq || norm(o.textContent).includes(qq); o.hidden = !hit; any = any || hit; }); g.hidden = !any; });
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.tour > 0 && S.step === "app") { set({ tour: 0, tourDone: true }); return; }
  if (e.key === "Escape" && S._promo) { set({ _promo: false }); return; }
  if (e.key !== "Enter") return;
  if (e.target.id === "newW") { e.preventDefault(); $("#saveW").click(); }
  if (e.target.id === "pawP") { e.preventDefault(); $("#savePaw").click(); }
  if (["pName", "pBirth"].includes(e.target.id)) { e.preventDefault(); $("#saveDog").click(); }
  if (["vname", "vdone", "vnext"].includes(e.target.id)) { e.preventDefault(); const b = $("#addVac"); if (b) b.click(); }
  if (e.target.id === "vq") { e.preventDefault(); const vis = [...document.querySelectorAll(".vlist .vopt")].filter((x) => !x.hidden && !x.closest("[hidden]")); const o = vis.find((x) => !x.classList.contains("add")) || vis[0]; if (o) o.click(); }
  if (e.target.id === "vNextIn") { e.preventDefault(); const b = document.querySelector("[data-vnextsave]"); if (b) b.click(); }
  if (e.target.id === "breedQ") { e.preventDefault(); const f = document.querySelector("#breedRes .bopt"); if (f) f.click(); }
  if (S.step === "ob1" && ["name", "weight", "paw"].includes(e.target.id)) { e.preventDefault(); const n = $("#next"); if (!n.disabled) n.click(); }
});

// Ana ekran simgesine uzun basınca çıkan kısayollar (manifest shortcuts): ?ac=asi gibi doğrudan o sekmeyi açar
try {
  const ac = new URLSearchParams(location.search).get("ac");
  if (ac) { if (S.step === "app" && ["takvim", "kutu", "asi", "profil"].includes(ac)) S.tab = ac; history.replaceState(null, "", location.pathname); }
} catch (e) { /* adres okunamadı */ }
try { if (S.step === "app" && !(S.tour > 0) && advSaleOpen() && !advMine().length && !sessionStorage.getItem("havcep.promo")) { sessionStorage.setItem("havcep.promo", "1"); S._promo = true; } } catch (e) { /* gizli mod */ }
render();

// Giriş ekranı: uygulama her açıldığında (oturum başına bir kez) logo ve isim. Dokununca ya da 1,6 sn sonra kapanır.
(function splash() {
  try { if (sessionStorage.getItem("havcep.splash")) return; sessionStorage.setItem("havcep.splash", "1"); } catch (e) { /* gizli mod */ }
  const sp = document.createElement("div");
  sp.className = "splash"; sp.setAttribute("role", "presentation");
  const name = S.step === "app" && S.dog.name ? `<p class="sp-hi">Hoş geldin, ${esc(S.dog.name)}</p>` : "";
  sp.innerHTML = `<div class="sp-in">${LOGO(112)}<h1>${WORD}</h1><p>${TAGLINE}</p>${name}</div>`;
  document.body.appendChild(sp);
  const close = () => { sp.classList.add("out"); setTimeout(() => sp.remove(), 380); };
  sp.addEventListener("click", close); setTimeout(close, 1600);
})();

cloudInit();

// Bağımsız web sürümünde (GitHub Pages) çevrimdışı açılış için. Claude sayfasında çalışmaz, orada atlanır.
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.claude) navigator.serviceWorker.register("sw.js").catch(() => {});

