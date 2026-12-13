// 「ゲージが違うときの目数の換算方法」ページ（/gauge-adjust/）のデータ生成の単体テスト。
// 期待値は実装（lib/grading.ts の分数演算）とコードを共有しない BigInt の別実装で求め、全探索で突き合わせる。
// 例の入力値を書き写さず、生成物のフィールドから計算し直して照合する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { findAdjustEquationErrors, findEquationErrors, findLengthEquationErrors } from "../lib/calc-text.ts";
import { adjustIsExactWithin, exactAdjustInteger, matchAdjustDisplay, roundDecimalToInteger } from "../lib/exact-check.ts";
import {
  ADJUST_CAVEAT_TEXT,
  ADJUST_CHART_COUNTS,
  ADJUST_CHART_INTRO_TEXT,
  ADJUST_CHART_OFFSETS,
  ADJUST_CHART_PATTERNS,
  ADJUST_GUIDE_PATH,
  ADJUST_IDEA_TEXT,
  ADJUST_REASON_TEXT,
  adjustChartMine,
  adjustCheckText,
  adjustParts,
  adjustSentence,
  adjustStep,
  ADJUST_MAX_COUNT,
  splitEquations,
  buildAdjustChart,
  buildAdjustExample,
  buildAdjustFaqs,
} from "../lib/adjust-guide.ts";
import { lengthSentence, lengthStep } from "../lib/length-guide.ts";
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd, serializeJsonLd } from "../lib/json-ld.ts";
import { CORE_WORDS } from "../lib/core-words.ts";

/** 10 進文字列（整数・小数）を [整数, 10 の冪の分母] にする。 */
function dec(text) {
  const [i, f = ""] = String(text).split(".");
  return [BigInt(i + f), 10n ** BigInt(f.length)];
}

/**
 * 別実装: count × mine ÷ pattern を四捨五入（.5 は切り上げ）した整数と、割り切れるか。
 * 値 = (count × mine.int × pattern.den) ÷ (mine.den × pattern.int)
 */
function expectedAdjust(patternText, mineText, count) {
  const [pn, pd] = dec(patternText);
  const [mn, md] = dec(mineText);
  const num = BigInt(count) * mn * pd;
  const den = md * pn;
  return { integer: String((2n * num + den) / (2n * den)), integral: num % den === 0n };
}

test("adjustStep: 指定10〜40・自分10〜40（0.5刻み）× 目数0〜250 の全探索で、換算値・割り切れ判定・途中値の表示が別実装と一致", () => {
  let checked = 0;
  for (let p2 = 20; p2 <= 80; p2 += 1) {
    const pattern = p2 / 2;
    for (let m2 = 20; m2 <= 80; m2 += 3) {
      const mine = m2 / 2;
      for (let count = 0; count <= 250; count += 1) {
        const step = adjustStep(pattern, mine, count);
        const want = expectedAdjust(String(pattern), String(mine), count);
        const label = `${count}×${mine}÷${pattern}`;
        assert.equal(String(step.adjusted), want.integer, label);
        assert.equal(step.integral, want.integral, label);
        // 途中値の表示: 割り切れれば整数。割り切れなければ小数で、表示を四捨五入しても換算値になる
        if (step.integral) {
          assert.equal(step.rawText, want.integer, label);
          assert.equal(step.relation, "＝", label);
        } else {
          assert.ok(step.rawText.includes("."), label);
          assert.equal(roundDecimalToInteger(step.rawText), want.integer, label);
          // 小数第4位までで言い切れる値は「＝」でそのまま、そうでなければ丸めた表示（言い切るのは表示が値そのものの場合だけ）
          const within4 = adjustIsExactWithin(String(count), String(mine), String(pattern), 4);
          if (within4) assert.equal(step.relation, "＝", label);
        }
        const match = matchAdjustDisplay(String(count), String(mine), String(pattern), step.rawText);
        assert.equal(step.relation, match === "exact" ? "＝" : "≈", label);
        assert.notEqual(match, "wrong", label);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 100000);
});

test("adjustStep: 指定と自分が同じゲージなら換算しても同じ目数、目数が増えれば換算値は減らない", () => {
  for (const g of [14, 20, 21.5, 22, 28.25, 30]) {
    let prev = 0;
    for (let count = 0; count <= 300; count += 1) {
      assert.equal(adjustStep(g, g, count).adjusted, count);
      const other = adjustStep(g, g + 3, count).adjusted;
      assert.ok(other >= prev, `${g}/${count}`);
      prev = other;
    }
  }
});

test("adjustStep: 割り切れるとき、換算前後の目数を各ゲージで編んだ幅（lengthStep）は同じ", () => {
  let same = 0;
  for (let pattern = 14; pattern <= 32; pattern += 1) {
    for (let mine = 14; mine <= 32; mine += 1) {
      for (let count = 1; count <= 200; count += 1) {
        const step = adjustStep(pattern, mine, count);
        if (!step.integral) continue;
        const before = lengthStep(pattern, count);
        const after = lengthStep(mine, step.adjusted);
        assert.equal(before.tenthsText, after.tenthsText, `${count}×${mine}÷${pattern}`);
        assert.equal(before.approx, after.approx);
        same += 1;
      }
    }
  }
  assert.ok(same > 1000);
});

test("adjustStep: 範囲外のゲージ・不正な目数は例外（NaN や偽の値を出さない）", () => {
  for (const g of [0, -1, 0.5, 1001, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => adjustStep(g, 22, 88), RangeError, `pattern ${g}`);
    assert.throws(() => adjustStep(22, g, 88), RangeError, `mine ${g}`);
  }
  for (const count of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 60]) {
    assert.throws(() => adjustStep(22, 24, count), RangeError, `count ${count}`);
  }
  assert.equal(adjustStep(22, 24, 0).adjusted, 0);
  // 目数の上限: 上限ちょうどは換算でき、上限を超える値は例外（Number への変換で黙って不正確にならない）
  assert.equal(adjustStep(22, 24, ADJUST_MAX_COUNT).adjusted, Number(expectedAdjust("22", "24", ADJUST_MAX_COUNT).integer));
  assert.throws(() => adjustStep(22, 24, ADJUST_MAX_COUNT + 1), RangeError);
  assert.equal(adjustStep(1, 1000, ADJUST_MAX_COUNT).adjusted, Number(expectedAdjust("1", "1000", ADJUST_MAX_COUNT).integer));
});

test("adjustSentence: 空白なしで、割り切れれば四捨五入なし、割り切れなければ四捨五入を書き、別実装の検査を通る。他の式の検査には拾われない", () => {
  assert.equal(adjustSentence(adjustStep(22, 24, 88), "目"), "88×24÷22＝96目");
  assert.equal(adjustSentence(adjustStep(24, 25, 90), "目"), "90×25÷24＝93.75を四捨五入して94目");
  assert.equal(adjustSentence(adjustStep(22, 21.5, 80), "目"), "80×21.5÷22≈78.2を四捨五入して78目");
  assert.equal(adjustParts(adjustStep(22, 24, 88)).expression, "88 × 24 ÷ 22");
  for (let pattern = 10; pattern <= 40; pattern += 1) {
    for (const mine of [10, 12, 21.5, 24, 25.25, 33]) {
      for (let count = 1; count <= 150; count += 1) {
        const sentence = adjustSentence(adjustStep(pattern, mine, count), "目");
        assert.deepEqual(findAdjustEquationErrors(sentence), { found: 1, errors: [] }, sentence);
        // 目数の式・寸法の式の検査とは別の書式（誤検出しない）
        assert.equal(findEquationErrors(sentence).found, 0, sentence);
        assert.equal(findLengthEquationErrors(sentence).found, 0, sentence);
      }
    }
  }
});

test("findAdjustEquationErrors: 値・記号・四捨五入の誤りを検出し、数の途中からは一致させない", () => {
  assert.deepEqual(findAdjustEquationErrors("88×24÷22＝96目 と 80×21.5÷22≈78.2を四捨五入して78目"), { found: 2, errors: [] });
  assert.deepEqual(findAdjustEquationErrors("88 × 24 ÷ 22 ＝ 96目"), { found: 1, errors: [] });
  assert.deepEqual(findAdjustEquationErrors("90×25÷24＝93.75→四捨五入して94目"), { found: 1, errors: [] });
  // 値の誤り（「＝」が途中値そのものでなく、値も違う）
  assert.ok(findAdjustEquationErrors("88×24÷22＝97目").errors.length >= 1);
  // 記号の誤り（割り切れるのに≈、割り切れないのに＝）
  assert.equal(findAdjustEquationErrors("88×24÷22≈96目").errors.length, 1);
  assert.equal(findAdjustEquationErrors("80×21.5÷22＝78.2を四捨五入して78目").errors.length, 1);
  // 丸めの誤り（表示の丸めが違う・四捨五入した値が違う・四捨五入を書かない・割り切れるのに書く）
  assert.equal(findAdjustEquationErrors("80×21.5÷22≈78.1を四捨五入して78目").errors.length, 1);
  assert.equal(findAdjustEquationErrors("90×25÷24＝93.75を四捨五入して93目").errors.length, 1);
  assert.equal(findAdjustEquationErrors("90×25÷24＝93.75").errors.length >= 1, true);
  assert.equal(findAdjustEquationErrors("88×24÷22＝96を四捨五入して96目").errors.length, 1);
  // 途中値を丸めた表示が、四捨五入すると換算値にならない（78.49… を 78.5 と書いて 78 とするなど）
  assert.ok(findAdjustEquationErrors("80×21.5÷22≈78.2を四捨五入して79目").errors.length >= 1);
  // 数の途中から一致させない
  assert.equal(findAdjustEquationErrors("1.88×24÷22＝96目").errors.length, 1);
  assert.equal(findAdjustEquationErrors(".88×24÷22＝96目").errors.length, 1);
  // 続く2本の式も、どちらも拾う（2本目の誤りを見落とさない）
  const pair = findAdjustEquationErrors("88×24÷22＝96目150×28÷30＝139段");
  assert.equal(pair.found, 2);
  assert.ok(pair.errors.length >= 1);
  for (const e of pair.errors) assert.match(e, /150×28÷30＝139/);
  // 0 で割る式は照合できない誤りとして落とす
  assert.equal(findAdjustEquationErrors("88×24÷0＝96目").errors.length, 1);
});

test("実例: 幅・丈とも別実装の厳密値と一致し、例として意味を持つ（割り切れる）。検算は同じ幅", () => {
  const ex = buildAdjustExample();
  for (const [step, pattern, mine] of [
    [ex.width, ex.pattern.stitches, ex.mine.stitches],
    [ex.length, ex.pattern.rows, ex.mine.rows],
  ]) {
    assert.equal(step.patternPer10cm, pattern);
    assert.equal(step.myPer10cm, mine);
    const want = expectedAdjust(String(pattern), String(mine), step.count);
    assert.equal(String(step.adjusted), want.integer);
    assert.ok(want.integral, "実例は割り切れる");
    assert.equal(step.relation, "＝");
  }
  // 指定と自分のゲージが違い、目数・段数が実際に変わる
  assert.notEqual(ex.pattern.stitches, ex.mine.stitches);
  assert.notEqual(ex.width.adjusted, ex.width.count);
  assert.notEqual(ex.length.adjusted, ex.length.count);
  // 検算: 換算前（指定ゲージ）と換算後（自分のゲージ）の幅が一致する
  assert.equal(ex.check.before.count, ex.width.count);
  assert.equal(ex.check.after.count, ex.width.adjusted);
  assert.equal(ex.check.before.per10cm, ex.pattern.stitches);
  assert.equal(ex.check.after.per10cm, ex.mine.stitches);
  assert.equal(ex.check.same, true);
  const text = adjustCheckText(ex);
  assert.ok(text.includes(lengthSentence(ex.check.before)));
  assert.ok(text.includes(lengthSentence(ex.check.after)));
  assert.ok(text.includes("どちらも同じ幅"));
  assert.deepEqual(findLengthEquationErrors(text), { found: 2, errors: [] });
});

test("早見表: 全セルが別実装の厳密値と一致し、行・列が定義どおりの並び（指定と同じゲージの列は無い）", () => {
  assert.ok(ADJUST_CHART_PATTERNS.length >= 2);
  assert.ok(!ADJUST_CHART_OFFSETS.includes(0));
  let rounded = 0;
  let integral = 0;
  for (const pattern of ADJUST_CHART_PATTERNS) {
    const chart = buildAdjustChart(pattern);
    assert.equal(chart.patternPer10cm, pattern);
    assert.deepEqual(chart.mineList, adjustChartMine(pattern));
    assert.deepEqual(chart.mineList, ADJUST_CHART_OFFSETS.map((d) => pattern + d));
    assert.ok(!chart.mineList.includes(pattern));
    assert.deepEqual(chart.rows.map((r) => r.count), [...ADJUST_CHART_COUNTS]);
    for (const row of chart.rows) {
      assert.deepEqual(row.cells.map((c) => c.myPer10cm), [...chart.mineList]);
      for (const cell of row.cells) {
        assert.equal(cell.count, row.count);
        assert.equal(cell.patternPer10cm, pattern);
        const want = expectedAdjust(String(pattern), String(cell.myPer10cm), row.count);
        assert.equal(String(cell.adjusted), want.integer, `${pattern}/${cell.myPer10cm}/${row.count}`);
        if (want.integral) integral += 1;
        else rounded += 1;
      }
    }
  }
  // 割り切れるセルと四捨五入が入るセルの両方が表に現れる（本文の「割り切れないときは四捨五入」が空文にならない）
  assert.ok(rounded > 0 && integral > 0);
});

test("FAQ: 5件・質問と回答は空でなく、本文の換算の式と寸法の式はすべて別実装の厳密値", () => {
  const faqs = buildAdjustFaqs();
  assert.equal(faqs.length, 5);
  for (const f of faqs) {
    assert.ok(f.q.length > 0 && f.a.length > 0);
    assert.ok(!f.a.includes("<"));
  }
  const ex = buildAdjustExample();
  const joined = faqs.map((f) => f.a).join("\n");
  assert.ok(joined.includes(adjustSentence(ex.width, "目")));
  assert.ok(joined.includes(adjustSentence(ex.length, "段")));
  // 回答中の換算の式はすべて別実装で検算する（四捨五入が入る式が「＝」と「≈」の両方で含まれる）
  const eq = findAdjustEquationErrors(joined);
  assert.deepEqual(eq.errors, []);
  assert.equal(eq.found, 4);
  assert.ok(/＝\d+\.\d+を四捨五入して/.test(joined) && /≈\d+\.\d+を四捨五入して/.test(joined));
  // 寸法の式（検算）も別実装で検算する
  const len = findLengthEquationErrors(joined);
  assert.deepEqual(len.errors, []);
  assert.equal(len.found, 2);
  // 回答の例の数字は、同じ入力から作った式に出てくる（手書きの数字が混ざっていない）
  for (const m of joined.matchAll(/(\d+)×([\d.]+)÷([\d.]+)(＝|≈)/g)) {
    const step = adjustStep(Number(m[3]), Number(m[2]), Number(m[1]));
    assert.ok(joined.includes(adjustSentence(step, "目")) || joined.includes(adjustSentence(step, "段")), m[0]);
  }
  // 目数が増える向きの言い切りは、ゲージの大小から決める
  assert.equal(ex.mine.stitches > ex.pattern.stitches, faqs[0].a.includes("目数は増えます"));
});

test("FAQPage / BreadcrumbList JSON-LD: Q/A が本文と同一の文字列・順序、< はエスケープ", () => {
  const faqs = buildAdjustFaqs();
  const ld = JSON.parse(serializeJsonLd(buildFaqPageJsonLd(faqs)));
  assert.equal(ld.mainEntity.length, faqs.length);
  ld.mainEntity.forEach((e, i) => {
    assert.equal(e.name, faqs[i].q);
    assert.equal(e.acceptedAnswer.text, faqs[i].a);
  });
  const crumbs = buildBreadcrumbJsonLd([
    { name: "A", url: "https://example.test/" },
    { name: "B", url: `https://example.test${ADJUST_GUIDE_PATH}` },
  ]);
  assert.deepEqual(crumbs.itemListElement.map((e) => e.position), [1, 2]);
});

test("固定文: 式の主張が意味として正しい（掛ける・割る）／核語を含む／パスは末尾スラッシュ", () => {
  assert.match(ADJUST_IDEA_TEXT, /掛け/);
  assert.match(ADJUST_IDEA_TEXT, /割って/);
  assert.match(ADJUST_REASON_TEXT, /割ると/);
  assert.match(ADJUST_REASON_TEXT, /掛ければ/);
  assert.match(ADJUST_CHART_INTRO_TEXT, /四捨五入/);
  assert.ok(ADJUST_CAVEAT_TEXT.includes("目安"));
  assert.ok(CORE_WORDS.includes("四捨五入"));
  assert.equal(ADJUST_GUIDE_PATH, "/gauge-adjust/");
  // 本文に式を書くときは、固定文には数字の例を置かない（例は lib から導出した文で示す）
  for (const t of [ADJUST_IDEA_TEXT, ADJUST_REASON_TEXT, ADJUST_CAVEAT_TEXT, ADJUST_CHART_INTRO_TEXT]) {
    assert.equal(findAdjustEquationErrors(t).found, 0);
    assert.ok(!/\d+×\d/.test(t));
  }
});

test("splitEquations: 式だけを切り出し、連結すると元の文に戻る。検査が読む式（換算・寸法）と過不足なく一致する", () => {
  const ex = buildAdjustExample();
  const texts = [adjustCheckText(ex), ...buildAdjustFaqs().map((f) => f.a)];
  let total = 0;
  for (const text of texts) {
    const parts = splitEquations(text);
    assert.equal(parts.map((p) => p.text).join(""), text);
    const equations = parts.filter((p) => p.equation);
    // 検査側が拾う式の数と、塊にする式の数が一致する（検査が読む式を取りこぼさず、式でないものを塊にしない）
    assert.equal(equations.length, findAdjustEquationErrors(text).found + findLengthEquationErrors(text).found, text);
    // 切り出した式はそれ自体が検査を通る
    for (const e of equations) {
      const a = findAdjustEquationErrors(e.text);
      const l = findLengthEquationErrors(e.text);
      assert.equal(a.found + l.found, 1, e.text);
      assert.deepEqual([...a.errors, ...l.errors], [], e.text);
    }
    total += equations.length;
  }
  assert.ok(total >= 6);
  assert.deepEqual(splitEquations("式は無い。"), [{ text: "式は無い。", equation: false }]);
});

test("FAQ: 4問目は端数が出たときの幅のずれ。検算の段落とは別の内容（同じ文を二度出さない）", () => {
  const faqs = buildAdjustFaqs();
  assert.match(faqs[3].q, /四捨五入/);
  assert.ok(!faqs[3].a.includes(adjustCheckText(buildAdjustExample())));
  assert.equal(new Set(faqs.map((f) => f.q)).size, faqs.length);
});
