// اختبارات المنطق: node --test test.js
const test = require("node:test");
const assert = require("node:assert");
const { parseCSV, rowsToProducts, norm, matches, money, waLink } = require("./app.js");

test("CSV بخانات فيها فاصلة وتنصيص وسطر جديد", () => {
  const rows = parseCSV('\uFEFFالاسم,الوصف\r\n"بذور, طماطم","قال ""ممتاز""\nسطر تاني"\r\n\r\n');
  assert.deepStrictEqual(rows, [["الاسم", "الوصف"], ["بذور, طماطم", 'قال "ممتاز"\nسطر تاني']]);
});

test("تحويل صفوف الجدول لمنتجات بأرقام عربية وأعمدة بأي ترتيب", () => {
  const p = rowsToProducts([
    ["السعر", "الاسم", "القسم", "متوفر", "الوحدة"],
    ["٨٥", "بذور طماطم", "بذور", "نعم", "الظرف"],
    ["12.5", "خرطوم", "", "لا", ""],
    ["", "", "بذور", "", ""]
  ]);
  assert.strictEqual(p.length, 2);
  assert.deepStrictEqual(p[0], { cat: "بذور", name: "بذور طماطم", price: 85, unit: "الظرف", desc: "", img: "", ok: true });
  assert.strictEqual(p[1].price, 12.5);
  assert.strictEqual(p[1].cat, "متنوع");
  assert.strictEqual(p[1].ok, false);
});

test("خانة متوفر الفاضية معناها متوفر، والسعر الفاضي يفضل فاضي", () => {
  const p = rowsToProducts([["الاسم", "السعر"], ["مقص", ""]]);
  assert.strictEqual(p[0].ok, true);
  assert.strictEqual(p[0].price, null);
});

test("جدول من غير عمود الاسم يدي رسالة واضحة", () => {
  assert.throws(() => rowsToProducts([["السعر"], ["5"]]), /الاسم/);
});

test("البحث يتجاهل الهمزات والتاء المربوطة والتشكيل", () => {
  assert.strictEqual(norm("أَدوات  ملوخية"), "ادوات ملوخيه");
  const p = { cat: "بذور", name: "بذور ملوخية", desc: "إنبات سريع" };
  assert.ok(matches(p, "", "ملوخيه"));
  assert.ok(matches(p, "", "انبات ملوخية"));
  assert.ok(matches(p, "بذور", ""));
  assert.ok(!matches(p, "أدوات", ""));
  assert.ok(!matches(p, "", "طماطم"));
});

test("رابط واتساب فيه اسم المنتج وسعره", () => {
  const url = waLink("+20 100 000 0000", { name: "بذور خيار", price: 60, unit: "الظرف" });
  assert.ok(url.startsWith("https://wa.me/201000000000?text="));
  const text = decodeURIComponent(url.split("text=")[1]);
  assert.ok(text.includes("بذور خيار - " + money(60) + " / الظرف"));
  assert.ok(text.includes("الكمية"));
});
