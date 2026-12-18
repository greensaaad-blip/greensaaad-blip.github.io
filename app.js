{
// ---------- منطق بدون واجهة (عليه اختبارات في test.js) ----------

// يقرأ نص CSV ويرجع صفوف، ويفهم الخانات اللي بين علامات تنصيص
function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ""));
}

// أسماء الأعمدة المقبولة في الجدول
const COLS = {
  cat: ["القسم", "قسم", "category"],
  name: ["الاسم", "اسم المنتج", "المنتج", "name"],
  price: ["السعر", "سعر", "price"],
  unit: ["الوحدة", "وحدة", "unit"],
  desc: ["الوصف", "وصف", "description"],
  img: ["الصورة", "صورة", "رابط الصورة", "image"],
  ok: ["متوفر", "متاح", "available"]
};

// يحوّل الأرقام العربية (٠١٢) لأرقام عادية
function digits(s) {
  return String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, ".");
}

function rowsToProducts(rows) {
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  const idx = {};
  for (const k in COLS) idx[k] = head.findIndex(h => COLS[k].includes(h));
  if (idx.name < 0) throw new Error("الجدول مافيهوش عمود اسمه «الاسم»");
  const get = (r, k) => (idx[k] < 0 ? "" : (r[idx[k]] || "").trim());
  return rows.slice(1).map(r => {
    const okRaw = get(r, "ok");
    const price = parseFloat(digits(get(r, "price")));
    return {
      cat: get(r, "cat") || "متنوع",
      name: get(r, "name"),
      price: isNaN(price) ? null : price,
      unit: get(r, "unit"),
      desc: get(r, "desc"),
      img: get(r, "img"),
      ok: !/^(لا|لأ|خلصان|غير متوفر|no|false|0)$/i.test(okRaw)
    };
  }).filter(p => p.name);
}

// توحيد الحروف عشان البحث يلاقي «ملوخيه» و«ملوخية» و«أدوات» و«ادوات»
function norm(s) {
  return String(s).toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/\s+/g, " ").trim();
}

function matches(p, cat, query) {
  if (cat && p.cat !== cat) return false;
  const q = norm(query || "");
  if (!q) return true;
  const hay = norm([p.name, p.cat, p.desc].join(" "));
  return q.split(" ").every(w => hay.includes(w));
}

function money(n) {
  return n == null ? "" : n.toLocaleString("ar-EG") + " جنيه";
}

function waLink(number, p) {
  const price = p.price == null ? "" : " - " + money(p.price) + (p.unit ? " / " + p.unit : "");
  const msg = "السلام عليكم، عايز أطلب:\n" + p.name + price + "\nالكمية: ";
  return "https://wa.me/" + String(number).replace(/\D/g, "") + "?text=" + encodeURIComponent(msg);
}

if (typeof module !== "undefined") {
  module.exports = { parseCSV, rowsToProducts, norm, matches, money, waLink, digits };
}

// ---------- الواجهة ----------
if (typeof document !== "undefined") {
  const S = window.SHOP || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = n => n.toLocaleString("ar-EG");

  // لون ورسمة لكل قسم
  const LOOK = [
    { k: ["بذور", "تقاوي"], c: "#c98a00", i: "seed" },
    { k: ["شتل", "نبات"], c: "#2f7a35", i: "pot" },
    { k: ["سماد", "اسمده"], c: "#1d3f99", i: "sack" },
    { k: ["مبيد", "مكافح"], c: "#0f7480", i: "spray" },
    { k: ["ري", "خرطوم"], c: "#2b6fc2", i: "drop" },
    { k: ["ادوات", "عده"], c: "#d2232a", i: "tool" }
  ];
  const look = cat => LOOK.find(l => l.k.some(k => norm(cat).includes(k))) || { c: "#4d5b3a", i: "leaf" };

  let all = [], cat = "", query = "";

  // بيانات المحل
  if (S.name) document.title = S.name + " | تقاوي وأسمدة وعدة زراعة";
  $("shop-name").textContent = S.name || "";
  $("foot-name").textContent = S.name || "";
  $("tagline").textContent = S.tagline || "";
  for (const id of ["phone", "phone-top"]) { $(id).textContent = S.phone || ""; $(id).href = "tel:" + (S.phone || ""); }
  const wa = "https://wa.me/" + String(S.whatsapp || "").replace(/\D/g, "");
  for (const a of document.querySelectorAll(".wa-main")) a.href = wa;
  // الخانات الفاضية في الفوتر ما تظهرش
  $("address").textContent = S.address || "";
  $("hours").textContent = S.hours || "";
  if (!S.address && !S.mapUrl) $("address").parentElement.hidden = true;
  if (!S.hours) $("hours").parentElement.hidden = true;
  if (S.mapUrl) $("map").href = S.mapUrl; else $("map").hidden = true;
  $("sample-note").hidden = !S.sample;
  $("year").textContent = new Date().getFullYear().toLocaleString("ar-EG", { useGrouping: false });

  function row(p) {
    const l = look(p.cat);
    const pic = p.img
      ? `<img src="${esc(p.img)}" alt="" loading="lazy">`
      : $("i-" + l.i).innerHTML;
    const price = p.price == null ? "" :
      `<div class="price"><b>${esc(num(p.price))}</b><span>جنيه${p.unit ? " / " + esc(p.unit) : ""}</span></div>`;
    const act = p.ok
      ? `<a class="order" href="${esc(waLink(S.whatsapp, p))}" target="_blank" rel="noopener">اطلب</a>`
      : `<span class="order off">خلصان</span>`;
    return `<li class="item${p.ok ? "" : " out"}" style="--c:${l.c}">
      <div class="ic">${pic}</div>
      <div class="txt"><h3>${esc(p.name)}</h3>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</div>
      ${price}${act}
    </li>`;
  }

  function group(name, items) {
    return `<section class="group" style="--c:${look(name).c}">
      <h2>${esc(name)}<small>${esc(num(items.length))} ${items.length > 10 || items.length < 3 ? "صنف" : "أصناف"}</small></h2>
      <ul class="rows">${items.map(row).join("")}</ul>
    </section>`;
  }

  function render() {
    const list = all.filter(p => matches(p, cat, query));
    const cats = [...new Set(list.map(p => p.cat))];
    $("list").innerHTML = cats.map(c => group(c, list.filter(p => p.cat === c))).join("");
    $("empty").hidden = list.length > 0;
    $("count").textContent = num(list.length) + (list.length > 10 || list.length < 3 ? " صنف" : " أصناف");
  }

  function renderCats() {
    const cats = [...new Set(all.map(p => p.cat))];
    $("cats").innerHTML = ['<button type="button" data-c="" aria-pressed="true">الكل</button>']
      .concat(cats.map(c => `<button type="button" data-c="${esc(c)}" aria-pressed="false" style="--c:${look(c).c}">${esc(c)}</button>`))
      .join("");
  }

  function pick(c) {
    cat = c;
    for (const x of $("cats").children) x.setAttribute("aria-pressed", x.dataset.c === c);
    render();
  }

  $("cats").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(b.dataset.c); });
  $("q").addEventListener("input", e => { query = e.target.value; render(); });
  $("clear").addEventListener("click", () => { query = ""; $("q").value = ""; pick(""); });

  function start(list) { all = list; renderCats(); render(); }

  if (S.sheetCsvUrl) {
    $("count").textContent = "بيحمّل الأصناف…";
    fetch(S.sheetCsvUrl, { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(t => start(rowsToProducts(parseCSV(t))))
      .catch(() => start(window.PRODUCTS || []));
  } else {
    start(window.PRODUCTS || []);
  }
}
}
