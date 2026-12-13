/* Plastix ⇄ FAM Tech
   - Products come from FAM Tech: items the owner marks «يظهر في متجر Plastix» are published to fam/v2/catalog.
     Only public fields are there: name, photo, sell price, availability. Never buy price or exact quantity.
   - Every order, quote request, 3D-printer build request and factory supply list is sent to fam/v2/weborders,
     where it shows in FAM Tech (المزيد ← طلبات المتجر) and reaches the owner on Telegram.
   - If the catalog is empty or cannot be reached, the store keeps working with what it had. */
(function () {
  const PX = window.PX; if (!PX) return;
  const { S, PIC, byId, save, route, chrome } = PX;
  const FBC = { apiKey: "AIzaSyDHumvD3dT4y280ZNxX75AuiwfIx1ihJA8", authDomain: "fam-tech-70589.firebaseapp.com", projectId: "fam-tech-70589", storageBucket: "fam-tech-70589.firebasestorage.app", messagingSenderId: "387549877706", appId: "1:387549877706:web:30772e5f7c5fa0070fab33" };
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const QKEY = "pp_webq";

  const CATMAP = [
    [/سخان|شمع|ثرمو|هيتر/, "heat"], [/تفلون|تيفلون|عازل|ptfe/i, "ptfe"], [/حساس|سويتش|فوتوسل|ليمت|زرار|بروكسيم/, "sens"],
    [/انفرتر|كهرب|قاطع|كونتاكتور|كابل|ريلاي|كاميرا|مراقبة/, "elec"], [/هيدرو|نيوما|بلف|سيل|خرطوم|سلندر/, "hyd"],
    [/رولمان|سير|مسمار|مسامير|صامول|جوايط/, "mech"], [/غرا|لزق|قطن|تنر|شحم|فوط/, "cons"], [/كيما|مذيب|منظف|ماستر/, "chem"],
    [/عدد|شنيور|مفك|قياس|دسك|صاروخ|منشار/, "tools"], [/جوانتي|سلامة|نظار|حذاء|كمام/, "safe"], [/تغليف|استرتش|تربيط/, "pack"],
    [/حبر|باد|كليشيه|طباعة/, "print"], [/3d|فيلامنت|طابع/i, "p3d"], [/نوزل|بريمة|اسطمب|إسطمب|تشك|حقن|بثق|نفخ/, "plast"]];
  const CATPIC = { heat: "heat", ptfe: "tsheet", sens: "photo", elec: "inv", hyd: "hose", mech: "bear", cons: "cotton", chem: "can", tools: "calip", safe: "glove", pack: "film", print: "tube", p3d: "spool", plast: "nozzle" };
  const catOf = d => { const s = [d.name, d.cat, d.desc].join(" "); for (const [r, k] of CATMAP) if (r.test(s)) return k; return "cons"; };

  // catalog values end up in HTML: ids and images must have a safe shape, everything else is escaped by the store
  const SAFE_ID = /^[A-Za-z0-9_-]{1,40}$/;
  const SAFE_IMG = /^(data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+|https:\/\/[^"'<>\s]+)$/;
  function toProd(d) {
    if (!SAFE_ID.test(d.id || "")) return null;
    if (d.img && !SAFE_IMG.test(d.img)) d.img = "";
    d.name = String(d.name || "").slice(0, 200); d.desc = String(d.desc || "").slice(0, 600);
    const cat = catOf(d);
    let pic = CATPIC[cat] && PIC[CATPIC[cat]] ? CATPIC[cat] : "svc";
    if (d.img) { pic = "img_" + d.id; PIC[pic] = '<img src="' + d.img + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain">'; }
    const out = d.stock === "order";
    return { id: d.id, live: 1, name: d.name, pn: d.code || "", cat, pic, price: d.price || 0, unit: d.unit && d.unit !== "قطعة" ? d.unit : "",
      stock: d.stock === "in" ? 20 : d.stock === "low" ? 3 : 0, quote: !(d.price > 0) || out, fit: "", specs: d.desc || "" };
  }

  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let DB = null;
  async function db() {
    if (DB) return DB;
    if (!window.firebase) { await load(SDK + "firebase-app-compat.js"); await load(SDK + "firebase-firestore-compat.js"); }
    const app = firebase.apps.find(a => a.name === "plastix") || firebase.initializeApp(FBC, "plastix");
    DB = app.firestore();
    return DB;
  }
  const ref = c => DB.collection("fam").doc("v2").collection(c);

  let syncCatalog = async function () {
    try {
      await db();
      const snap = await ref("catalog").get();
      const store = snap.docs.find(x => x.id === "_store");
      if (store) { const s = store.data(); if (s.wa) S.set.wa = String(s.wa).replace(/\D/g, "").replace(/^20/, "").replace(/^(?!0)/, "0"); if (s.name) S.set.name = s.name; }
      const items = snap.docs.filter(x => x.id !== "_store").map(x => toProd(x.data())).filter(Boolean);
      if (items.length) {
        S.prods.splice(0, S.prods.length, ...items);
      } else if (S.prods.some(p => p.live)) {
        // nothing is published any more: drop the old live list, go back to the sample catalog
        S.prods.splice(0, S.prods.length, ...JSON.parse(JSON.stringify(SEED)));
      } else return;
      S.cart = S.cart.filter(c => byId(c.id));
      save(); try { chrome(); route(); } catch (e) {}
    } catch (e) { /* offline or rules not published yet: keep what we have */ }
  };

  const clean = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
  const METHOD = { cod: "cod", wallet: "online", card: "online", wa: "whatsapp" };
  function toWeb(o) {
    const id = "W" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const base = { id, t: Date.now(), name: clean(o.name || o.co || "عميل", 80), phone: clean(String(o.phone || "").replace(/[^\d+]/g, ""), 20), status: "new", src: "plastix" };
    let items, method, area = clean([o.gov, o.addr].filter(Boolean).join(" - "), 150), notes = [];
    if (o.type === "order") {
      items = (o.lines || []).map(l => ({ id: l.id || "", name: clean(l.name, 150), qty: +l.qty || 1, price: +l.price || 0 }));
      method = METHOD[o.pay] || "cod";
      if (o.ship) notes.push("الشحن: " + o.ship + " ج.م");
      if (o.ref) notes.push("رقم التحويل: " + o.ref);
      base.total = +o.total || 0;
    } else if (o.type === "quote") {
      items = [{ id: "", name: clean(o.item + (o.mac ? " — للماكينة: " + o.mac : ""), 150), qty: +o.qty || 1 }];
      method = "quote"; if (o.note) notes.push(o.note);
    } else if (o.type === "build") {
      items = [{ id: "", name: clean("طابعة 3D حسب الطلب " + [o.size, o.frame].filter(Boolean).join(" "), 150), qty: +o.qty || 1 }];
      method = "custom";
      notes = [o.noz && "النوزلات: " + o.noz, o.temp && "الحرارة: " + o.temp, o.enc && "الكابينة: " + o.enc, o.use && "الاستخدام: " + o.use, o.budget && "الميزانية: " + o.budget + " ج.م", o.note].filter(Boolean);
    } else {
      items = String(o.items || "").split(/\n|،|,/).map(s => s.trim()).filter(Boolean).slice(0, 60).map(s => ({ id: "", name: clean(s, 150), qty: 1 }));
      if (!items.length) items = [{ id: "", name: "قايمة احتياجات مصنع", qty: 1 }];
      method = "quote";
      notes = [o.co && "المصنع: " + o.co, o.due && "مطلوب قبل: " + o.due, o.pref && "يفضّل: " + o.pref, o.inv ? "محتاج فاتورة ضريبية" : ""].filter(Boolean);
    }
    return Object.assign(base, { area, method, items, notes: clean(notes.join(" · "), 1000) });
  }

  const queue = () => { try { return JSON.parse(localStorage.getItem(QKEY) || "[]"); } catch (e) { return []; } };
  const setQueue = q => { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-50))); } catch (e) {} };
  // a write either succeeds, or fails because of the network (kept for later), or is refused (dropped, so it cannot loop forever)
  // the order goes in one batch with two stamps the server checks: a day counter (spacing between orders and a daily cap)
  // and a per-phone stamp. If the server says "too soon" the order stays queued and is tried again a little later.
  const dayId = () => { const d = new Date(); return "d" + d.getUTCFullYear() + "_" + (d.getUTCMonth() + 1) + "_" + d.getUTCDate(); };
  async function send(w) {
    try {
      await db();
      const dref = ref("webrate").doc(dayId());
      const cur = await dref.get({ source: "server" });
      const n = cur.exists ? (+cur.data().n || 0) + 1 : 1;
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const b = DB.batch();
      b.set(dref, { n, t: ts, last: w.id });
      b.set(ref("webrate").doc("p" + w.phone), { t: ts });
      const doc = Object.assign({}, w); delete doc.tries;
      b.set(ref("weborders").doc(w.id), doc);
      await b.commit();
      return "ok";
    } catch (e) { return e && e.code === "permission-denied" ? "refused" : "later"; }
  }
  let busy = false;
  async function flush() {
    if (busy || !navigator.onLine) return; busy = true;
    try {
      for (const w of queue()) {
        const r = await send(w);
        if (r === "later") break;
        if (r === "refused" && (w.tries = (w.tries || 0) + 1) < 15) { setQueue(queue().map(x => x.id === w.id ? w : x)); continue; }
        setQueue(queue().filter(x => x.id !== w.id));
      }
    } finally { busy = false; }
    if (queue().length && navigator.onLine) setTimeout(flush, 20000);
  }
  function hook() {
    if (S.orders.__fam) return;
    const orig = S.orders.unshift.bind(S.orders);
    S.orders.unshift = function (...os) {
      os.forEach(o => { try { const w = toWeb(o); if (w.phone.length >= 8) { setQueue([...queue(), w]); flush(); } } catch (e) {} });
      return orig(...os);
    };
    Object.defineProperty(S.orders, "__fam", { value: 1 });
  }

  // while no real product is published, tell visitors the catalog is a preview, so nobody orders a sample item thinking it is stock
  function notice() {
    const live = S.prods.some(p => p.live);
    let n = document.getElementById("pxPreview");
    // the in-browser admin panel only edits this browser's copy; once real products come from FAM Tech, hide it unless the URL has #admin or ?admin
    const adm = document.querySelector('[data-go="admin"]');
    if (adm) adm.hidden = live && !/admin/.test(location.search + location.hash);
    if (live) { if (n) n.remove(); return; }
    if (n) return;
    n = document.createElement("div"); n.id = "pxPreview"; n.setAttribute("role", "status");
    n.style.cssText = "background:#f2b705;color:#141414;text-align:center;padding:8px 12px;font-size:14px;font-weight:500";
    n.textContent = "المتجر بيتجهّز: المنتجات والأسعار اللي ظاهرة للعرض بس. ابعتلنا طلبك أو قايمة احتياجاتك وهنرد عليك بعرض سعر.";
    document.body.prepend(n);
  }
  const _sync = syncCatalog; syncCatalog = async function () { await _sync(); notice(); };

  hook(); setInterval(hook, 1000);
  addEventListener("online", flush); setTimeout(flush, 3000);
  syncCatalog(); setInterval(syncCatalog, 5 * 60 * 1000);
})();
