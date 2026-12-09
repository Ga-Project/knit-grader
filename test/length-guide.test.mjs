// 「目数・段数から仕上がり寸法を出す方法」ページ（/length/）のデータ生成の単体テスト。
// 期待値は実装（lib/grading.ts の分数演算）とコードを共有しない BigInt の別実装で求め、全探索で突き合わせる。
// 例の入力値を書き写さず、生成物のフィールドから計算し直して照合する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { countForLength } from "../lib/grading.ts";
import { formatCm, findEquationErrors, findLengthEquationErrors } from "../lib/calc-text.ts";
import { exactLengthForCount } from "../lib/exact-check.ts";
import {
  LENGTH_CAVEAT_TEXT,
  LENGTH_CHART_COUNTS,
  LENGTH_CHART_INTRO_TEXT,
  LENGTH_CHART_PER10CM,
  LENGTH_GUIDE_PATH,
  LENGTH_IDEA_TEXT,
  buildLengthChart,
  buildLengthExample,
  buildLengthFaqs,
  lengthCellText,
  lengthParts,
  lengthSentence,
  lengthStep,
} from "../lib/length-guide.ts";
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd, serializeJsonLd } from "../lib/json-ld.ts";
import { CORE_WORDS } from "../lib/core-words.ts";

/** 10 進文字列（整数・小数）を [整数, 10 の冪の分母] にする。 */
function dec(text) {
  const [i, f = ""] = String(text).split(".");
  return [BigInt(i + f), 10n ** BigInt(f.length)];
}

/**
 * 別実装: count ÷ per × 10 を、小数第1位へ四捨五入（.5 は切り上げ）した値の文字列と、
 * 割り切れるか（小数第1位までで厳密に言い切れるか）を返す。
 */
function expectedCm(perText, count) {
  const [pn, pd] = dec(perText);
  // 寸法 = count × 10 × pd / pn。10 倍して整数にしてから丸める
  const num = BigInt(count) * 100n * pd;
  const den = pn;
  const exact = num % den === 0n;
  const tenths = (2n * num + den) / (2n * den);
  const whole = tenths / 10n;
  const frac = tenths % 10n;
  const text = frac === 0n ? `${whole}` : `${whole}.${frac}`;
  return { text, exact };
}

function expectedDisplay(perText, count) {
  const e = expectedCm(perText, count);
  return { cm: `${e.exact ? "" : "約"}${e.text}cm`, relation: e.exact ? "＝" : "≈", value: `${e.text}cm` };
}

test("lengthStep / formatCm: ゲージ10〜40（0.25刻み）× 目数1〜300 の全探索で、表示が別実装の厳密値と一致", () => {
  let checked = 0;
  for (let p4 = 40; p4 <= 160; p4 += 1) {
    const perText = String(p4 / 4);
    for (let count = 1; count <= 300; count += 1) {
      const step = lengthStep(p4 / 4, count);
      const want = expectedDisplay(perText, count);
      assert.equal(lengthCellText(step), want.cm, `${perText}/${count}`);
      const parts = lengthParts(step);
      assert.equal(parts.relation, want.relation, `${perText}/${count}`);
      assert.equal(parts.valueText, want.value, `${perText}/${count}`);
      assert.equal(parts.expression, `${count} ÷ ${perText} × 10`);
      checked += 1;
    }
  }
  assert.ok(checked > 30000);
});

test("lengthSentence: 空白なしで、割り切れれば＝、丸めれば≈。既存の計算式検査（÷10×）には誤検出されない", () => {
  assert.equal(lengthSentence(lengthStep(22, 88)), "88÷22×10＝40cm");
  assert.equal(lengthSentence(lengthStep(21.5, 80)), "80÷21.5×10≈37.2cm");
  assert.equal(lengthSentence(lengthStep(30, 100)), "100÷30×10≈33.3cm");
  for (let per = 1; per <= 40; per += 1) {
    for (let count = 1; count <= 200; count += 1) {
      const sentence = lengthSentence(lengthStep(per, count));
      assert.equal(findEquationErrors(sentence).found, 0, sentence);
      // 寸法の式の検査（別実装）では1本として拾われ、誤りは無い
      assert.deepEqual(findLengthEquationErrors(sentence), { found: 1, errors: [] }, sentence);
    }
  }
  // ゲージ10は「100÷10×10＝100cm」で、目数の式の書式にも当てはまる形。目数の式としては読まない
  assert.equal(findEquationErrors("100÷10×10＝100cm").found, 0);
});

test("findLengthEquationErrors: 値・記号の誤りを検出し、目数の式は拾わない", () => {
  assert.deepEqual(findLengthEquationErrors("88÷22×10＝40cm と 80÷21.5×10≈37.2cm"), { found: 2, errors: [] });
  assert.equal(findLengthEquationErrors("88÷22×10＝41cm").errors.length, 1);
  assert.equal(findLengthEquationErrors("80÷21.5×10＝37.2cm").errors.length, 1);
  assert.equal(findLengthEquationErrors("88÷22×10≈40cm").errors.length, 1);
  assert.equal(findLengthEquationErrors("80÷21.5×10≈37.3cm").errors.length, 1);
  assert.equal(findLengthEquationErrors("48÷10×22＝105.6").found, 0);
  // 数字の途中から一致させない（「1.88」の「88」だけを読んで正しい式として通さない）
  assert.equal(findLengthEquationErrors("1.88÷22×10＝40cm").errors.length, 1);
  assert.equal(findLengthEquationErrors(".88÷22×10＝40cm").errors.length, 1);
  // 間に文字を挟まず続く2本の式も、どちらも拾う（2本目の誤りを見落とさない）
  const pair = findLengthEquationErrors("88÷22×10＝40cm150÷30×10＝99cm");
  assert.equal(pair.found, 2);
  assert.equal(pair.errors.length, 1);
  assert.match(pair.errors[0], /150÷30×10＝99cm/);
  // 続く2本の寸法の式は、目数の式の検査の前にどちらも取り除かれる
  assert.equal(findEquationErrors("88÷22×10＝40cm100÷10×10＝100cm").found, 0);
  assert.equal(findLengthEquationErrors("目数は188÷22×10≈85.5cm").errors.length, 0);
  // 目数の式の検査から外した形でも、寸法の式としては誤りを検出する（他ページに書かれた場合）
  assert.equal(findEquationErrors("40÷10×10＝4cm").found, 0);
  assert.equal(findLengthEquationErrors("40÷10×10＝4cm").errors.length, 1);
});

test("exactLengthForCount: 全探索で表示（lengthStep）と一致する", () => {
  for (let p4 = 4; p4 <= 160; p4 += 1) {
    const perText = String(p4 / 4);
    for (let count = 0; count <= 300; count += 7) {
      const step = lengthStep(p4 / 4, count);
      const want = exactLengthForCount(perText, String(count));
      assert.equal(step.tenthsText, want.tenths, `${perText}/${count}`);
      assert.equal(step.approx, !want.isTenth, `${perText}/${count}`);
    }
  }
});

test("寸法→目数の計算（countForLength）で寸法を戻すと、元の目数・段数に戻る", () => {
  for (const per of [14, 20, 21.5, 22, 24, 28, 30, 32]) {
    for (let count = 1; count <= 300; count += 1) {
      const step = lengthStep(per, count);
      assert.ok(step.cm > 0);
      assert.equal(countForLength(per, step.cm), count, `${per}/${count}`);
    }
  }
});

test("実例: 幅・丈とも別実装の厳密値と一致し、例として意味を持つ（割り切れる）", () => {
  const ex = buildLengthExample();
  for (const [step, per] of [[ex.width, ex.gauge.stitches], [ex.length, ex.gauge.rows]]) {
    assert.equal(step.per10cm, per);
    const want = expectedDisplay(String(per), step.count);
    assert.equal(lengthCellText(step), want.cm);
    assert.equal(want.relation, "＝");
    assert.equal(lengthParts(step).relation, "＝");
  }
});

test("lengthStep: ゲージが0・負・非有限、目数が負・小数なら例外（NaNcm を出さない）", () => {
  for (const per of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => lengthStep(per, 88), RangeError);
  }
  for (const count of [-1, 1.5, Number.NaN]) {
    assert.throws(() => lengthStep(22, count), RangeError);
  }
});

test("早見表: 全セルが別実装の厳密値と一致し、行・列が定義どおりの並び", () => {
  const rows = buildLengthChart();
  assert.deepEqual(rows.map((r) => r.count), [...LENGTH_CHART_COUNTS]);
  let approx = 0;
  let exact = 0;
  for (const row of rows) {
    assert.deepEqual(row.cells.map((c) => c.per10cm), [...LENGTH_CHART_PER10CM]);
    for (const cell of row.cells) {
      assert.equal(cell.count, row.count);
      const want = expectedDisplay(String(cell.per10cm), row.count);
      assert.equal(lengthCellText(cell), want.cm, `${cell.per10cm}/${row.count}`);
      if (want.relation === "≈") approx += 1;
      else exact += 1;
    }
  }
  assert.equal(rows.length * LENGTH_CHART_PER10CM.length, approx + exact);
  // 「約」付きと言い切りの両方が表に現れる（本文の「割り切れないときは約」が空文にならない）
  assert.ok(approx > 0 && exact > 0);
});

test("FAQ: 4件・質問と回答は空でなく、本文の寸法はすべて別実装の厳密値", () => {
  const faqs = buildLengthFaqs();
  assert.equal(faqs.length, 4);
  for (const f of faqs) {
    assert.ok(f.q.length > 0 && f.a.length > 0);
    assert.ok(!f.a.includes("<"));
  }
  const ex = buildLengthExample();
  const joined = faqs.map((f) => f.a).join("\n");
  assert.ok(joined.includes(lengthSentence(ex.width)));
  assert.ok(joined.includes(lengthSentence(ex.length)));
  // 回答中の「N÷P×10＝／≈ V cm」はすべて別実装で検算する
  const found = [...joined.matchAll(/(\d+)÷(\d+(?:\.\d+)?)×10(＝|≈)(\d+(?:\.\d+)?cm)/g)];
  assert.ok(found.length >= 3);
  for (const m of found) {
    const want = expectedDisplay(m[2], Number(m[1]));
    assert.equal(m[3], want.relation, m[0]);
    assert.equal(m[4], want.value, m[0]);
  }
  // 「約」付きの読み方の例は、実際に丸めた例の表示と一致
  assert.ok(joined.includes("約37.2cm"));
});

test("FAQPage / BreadcrumbList JSON-LD: Q/A が本文と同一の文字列・順序、< はエスケープ", () => {
  const faqs = buildLengthFaqs();
  const ld = JSON.parse(serializeJsonLd(buildFaqPageJsonLd(faqs)));
  assert.equal(ld.mainEntity.length, faqs.length);
  ld.mainEntity.forEach((e, i) => {
    assert.equal(e.name, faqs[i].q);
    assert.equal(e.acceptedAnswer.text, faqs[i].a);
  });
  const crumbs = buildBreadcrumbJsonLd([
    { name: "A", url: "https://example.test/" },
    { name: "B", url: `https://example.test${LENGTH_GUIDE_PATH}` },
  ]);
  assert.deepEqual(crumbs.itemListElement.map((e) => e.position), [1, 2]);
});

test("固定文: 式の主張が意味として正しい（10を掛ける・割る）／核語を含む", () => {
  assert.match(LENGTH_IDEA_TEXT, /割る/);
  assert.match(LENGTH_IDEA_TEXT, /10を掛け/);
  assert.match(LENGTH_CHART_INTRO_TEXT, /四捨五入/);
  assert.match(LENGTH_CHART_INTRO_TEXT, /約/);
  assert.ok(LENGTH_CAVEAT_TEXT.includes("目安"));
  assert.ok(CORE_WORDS.includes("四捨五入"));
  assert.equal(LENGTH_GUIDE_PATH, "/length/");
});
