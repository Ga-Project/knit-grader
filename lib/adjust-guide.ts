// 「ゲージが違うときの目数の換算方法」ページ（/gauge-adjust/）に載せる数字と文言を作る純関数群。
//
// 編み図の目数 N を、編み図の指定ゲージ P（10cmあたり）から自分のゲージ M へ換算する式は
//   自分の目数 ＝ N × M ÷ P
// 本文の実例・早見表・FAQ の数字はすべてここの adjustStep（grading.ts の分数演算）から導出し、丸めは分数のまま整数演算で行う。
// 本文に手書きの数値を置かない。「＝」「≈」の言い切りも入力値からではなく計算結果から決める。
// FAQ は本文表示と構造化データ（FAQPage）の両方をこの1つの配列から作る。

import type { Frac, Gauge } from "./grading.ts";
import {
  fracDiv,
  fracFromDecimalString,
  fracFromNumber,
  fracIsInteger,
  fracMul,
  fracRoundDigits,
  fracRoundHalfUp,
  formatScaled,
  isMeasure,
} from "./grading.ts";
import type { LengthStep } from "./length-guide.ts";
import { lengthSentence, lengthStep } from "./length-guide.ts";
import type { FaqItem } from "./json-ld.ts";

/** サイト内でのガイドページのパス（trailingSlash:true に合わせ末尾スラッシュ）。 */
export const ADJUST_GUIDE_PATH = "/gauge-adjust/";

// ---------------------------------------------------------------------------
// 1ステップ（編み図の目数（段数）→ 自分のゲージの目数（段数））
// ---------------------------------------------------------------------------

export interface AdjustStep {
  /** 編み図が指定する10cmあたりの目数（または段数） */
  patternPer10cm: number;
  /** 自分の10cmあたりの目数（または段数） */
  myPer10cm: number;
  /** 編み図の目数（または段数） */
  count: number;
  /** 自分のゲージに換算して四捨五入した目数（または段数） */
  adjusted: number;
  /** 割り切れて整数になるか（false なら四捨五入が入る） */
  integral: boolean;
  /** 四捨五入する前の値の表示（「96」「93.75」「78.2」）。整数でなければ、表示を四捨五入しても adjusted になる桁数で出す */
  rawText: string;
  /** rawText が途中値そのものなら「＝」、丸めた表示なら「≈」 */
  relation: "＝" | "≈";
}

/** 換算前の厳密な値 count × my ÷ pattern（分数）。pattern は正、my は正、count は 0 以上の整数であること。 */
export function adjustFrac(patternPer10cm: number, myPer10cm: number, count: number): Frac {
  return fracDiv(fracMul(fracFromNumber(count), fracFromNumber(myPer10cm)), fracFromNumber(patternPer10cm));
}

/** 「＝」で言い切る途中値の小数桁数の上限。これを超えて続く値は丸めた表示（≈）にする。 */
const MAX_EXACT_DIGITS = 4;
/** 丸めた表示で試す最大の小数桁数。 */
const MAX_DIGITS = 12;

/**
 * 途中値の表示。割り切れるなら整数。小数第 MAX_EXACT_DIGITS 位までで言い切れるなら、その値そのもの（「93.75」）。
 * それ以外は、表示した値を四捨五入すると adjusted に一致する最小の小数桁数で出す（「78.2」。
 * 例えば 78.49… を「78.5」と出すと四捨五入で 79 になり、結果と食い違うので、その桁数は採らない）。
 * 丸め・照合はすべて整数演算（分数）で行い、.5 の境界を浮動小数で外さない。
 */
function rawDisplay(f: Frac, adjusted: bigint): { text: string; relation: "＝" | "≈" } {
  if (fracIsInteger(f)) return { text: adjusted.toString(), relation: "＝" };
  for (let digits = 1; digits <= MAX_EXACT_DIGITS; digits += 1) {
    if ((f.n * 10n ** BigInt(digits)) % f.d === 0n) {
      return { text: formatScaled(fracRoundDigits(f, digits), digits), relation: "＝" };
    }
  }
  for (let digits = 1; digits <= MAX_DIGITS; digits += 1) {
    const text = formatScaled(fracRoundDigits(f, digits), digits);
    const shown = fracFromDecimalString(text);
    if (text.includes(".") && shown !== null && fracRoundHalfUp(shown) === adjusted) {
      return { text, relation: shown.n * f.d === f.n * shown.d ? "＝" : "≈" };
    }
  }
  // 表示と結果を矛盾なく示せる桁が見つからない（想定外の入力）。黙って近似の表示を返さず、ビルドを止める
  throw new RangeError(`途中値を表示できない: ${f.n}/${f.d}`);
}

/** 換算できる目数・段数の上限。これを超える値は RangeError（BigInt から Number への変換で黙って不正確にならないように）。 */
export const ADJUST_MAX_COUNT = 1000000;

export function adjustStep(patternPer10cm: number, myPer10cm: number, count: number): AdjustStep {
  if (!isMeasure(patternPer10cm)) throw new RangeError(`編み図の10cmあたりの値が範囲外: ${patternPer10cm}`);
  if (!isMeasure(myPer10cm)) throw new RangeError(`自分の10cmあたりの値が範囲外: ${myPer10cm}`);
  if (!Number.isInteger(count) || count < 0 || count > ADJUST_MAX_COUNT) {
    throw new RangeError(`目数・段数は0以上${ADJUST_MAX_COUNT}以下の整数: ${count}`);
  }
  const f = adjustFrac(patternPer10cm, myPer10cm, count);
  const adjusted = fracRoundHalfUp(f);
  const raw = rawDisplay(f, adjusted);
  return {
    patternPer10cm,
    myPer10cm,
    count,
    adjusted: Number(adjusted),
    integral: fracIsInteger(f),
    rawText: raw.text,
    relation: raw.relation,
  };
}

export interface AdjustParts {
  /** 「88 × 24 ÷ 22」（入力値は丸めずそのまま表示する） */
  expression: string;
  relation: "＝" | "≈";
  rawText: string;
  /** 四捨五入が入る（割り切れない）とき true */
  rounded: boolean;
  adjusted: number;
}

export function adjustParts(step: AdjustStep): AdjustParts {
  return {
    expression: `${String(step.count)} × ${String(step.myPer10cm)} ÷ ${String(step.patternPer10cm)}`,
    relation: step.relation,
    rawText: step.rawText,
    rounded: !step.integral,
    adjusted: step.adjusted,
  };
}

/**
 * 和文に埋め込む計算式。空白は入れない。
 * 割り切れる: 「88×24÷22＝96目」／割り切れない: 「90×25÷24＝93.75を四捨五入して94目」「80×21.5÷22≈78.2を四捨五入して78目」
 */
export function adjustSentence(step: AdjustStep, unit: string): string {
  const p = adjustParts(step);
  const expr = p.expression.replace(/ /g, "");
  return p.rounded
    ? `${expr}${p.relation}${p.rawText}を四捨五入して${p.adjusted}${unit}`
    : `${expr}${p.relation}${p.adjusted}${unit}`;
}

// ---------------------------------------------------------------------------
// 実例
// ---------------------------------------------------------------------------

/** 実例に使う入力（計算結果はここに書かず、adjustStep で導出する）。 */
const EXAMPLE_INPUT = {
  pattern: { stitches: 22, rows: 30 },
  mine: { stitches: 24, rows: 28 },
  castOn: 88,
  rows: 150,
} as const;

export interface AdjustExample {
  pattern: Gauge;
  mine: Gauge;
  /** 作り目の目数の換算 */
  width: AdjustStep;
  /** 段数の換算 */
  length: AdjustStep;
  /** 検算: 編み図どおりの目数を指定ゲージで編んだ幅と、換算後の目数を自分のゲージで編んだ幅 */
  check: { before: LengthStep; after: LengthStep; same: boolean };
}

export function buildAdjustExample(): AdjustExample {
  const { pattern, mine, castOn, rows } = EXAMPLE_INPUT;
  const width = adjustStep(pattern.stitches, mine.stitches, castOn);
  const before = lengthStep(pattern.stitches, castOn);
  const after = lengthStep(mine.stitches, width.adjusted);
  return {
    pattern: { stitches: pattern.stitches, rows: pattern.rows },
    mine: { stitches: mine.stitches, rows: mine.rows },
    width,
    length: adjustStep(pattern.rows, mine.rows, rows),
    check: { before, after, same: before.tenthsText === after.tenthsText },
  };
}

// ---------------------------------------------------------------------------
// 早見表（編み図の目数 × 自分の10cmあたり → 自分の目数。指定ゲージごとに1枚）
// ---------------------------------------------------------------------------

/** 早見表にする編み図の指定ゲージ（10cmあたり）。 */
export const ADJUST_CHART_PATTERNS: readonly number[] = [20, 24];

/** 早見表の行: 編み図の目数（段数）。作り目や丈の段数としてよく使う範囲。 */
export const ADJUST_CHART_COUNTS: readonly number[] = [20, 40, 60, 80, 100, 120, 150, 200];

/** 早見表の列: 指定ゲージとの差（自分の10cmあたり ＝ 指定 ＋ 差）。差0は換算しても同じなので載せない。 */
export const ADJUST_CHART_OFFSETS: readonly number[] = [-3, -2, -1, 1, 2, 3];

/** 指定ゲージ pattern の早見表の列（自分の10cmあたり）。 */
export function adjustChartMine(pattern: number): number[] {
  return ADJUST_CHART_OFFSETS.map((d) => pattern + d);
}

export interface AdjustChartRow {
  count: number;
  /** mineList と同じ並びの換算結果 */
  cells: readonly AdjustStep[];
}

export interface AdjustChart {
  patternPer10cm: number;
  mineList: readonly number[];
  rows: readonly AdjustChartRow[];
}

export function buildAdjustChart(
  pattern: number,
  counts: readonly number[] = ADJUST_CHART_COUNTS,
  mineList: readonly number[] = adjustChartMine(pattern),
): AdjustChart {
  return {
    patternPer10cm: pattern,
    mineList,
    rows: counts.map((count) => ({
      count,
      cells: mineList.map((mine) => adjustStep(pattern, mine, count)),
    })),
  };
}

// ---------------------------------------------------------------------------
// 本文の固定文（書き出し検査が表示と照合する。ここを正とする）
// ---------------------------------------------------------------------------

export const ADJUST_IDEA_TEXT =
  "編み図の目数・段数は、その編み図が指定するゲージで編んだときの数です。自分のゲージが指定と違うと、同じ目数で編んでも仕上がりの寸法が変わります。そこで、編み図の目数に自分の10cmあたりの目数を掛け、指定の10cmあたりの目数で割って、自分のゲージで編む目数にします。";
export const ADJUST_REASON_TEXT =
  "編み図の目数を指定の10cmあたりの目数で割ると、その幅が10cmの何回ぶんかが分かります。同じ回数ぶんを自分のゲージで編むには、それに自分の10cmあたりの目数を掛ければよい、というのが式の理由です。目数には目数のゲージ、段数には段数のゲージを使い、別々に換算します。";
export const ADJUST_CAVEAT_TEXT =
  "換算した目数は目安です。模様のくり返しや端の目の数があるときは、換算した目数にいちばん近い、模様に合う目数へ調整してください。";
export const ADJUST_CHART_INTRO_TEXT =
  "左の列が編み図の目数、上の行が自分の10cmあたりの目数です。交わるところが自分のゲージで編む目数で、割り切れないときは四捨五入しています。10cmあたりの段数が同じ組み合わせなら、「目」を「段」と読み替えて段数にも使えます。指定のゲージが表と違うときは、上の式で計算してください。";

/** 検算の段落（編み図どおりの幅と、換算後の幅）。「同じ」と言い切るのは計算結果が一致したときだけ。 */
export function adjustCheckText(ex: AdjustExample): string {
  const head =
    `換算した目数を自分のゲージで編んだときの幅を確かめます。編み図どおり${ex.width.count}目を指定のゲージで編むと${lengthSentence(ex.check.before)}、` +
    `換算した${ex.width.adjusted}目を自分のゲージで編むと${lengthSentence(ex.check.after)}です。`;
  return head + (ex.check.same ? "どちらも同じ幅になります。" : "四捨五入のぶんだけ幅がずれます。");
}

// ---------------------------------------------------------------------------
// 本文中の式を、折り返さない塊として描くための分割
// ---------------------------------------------------------------------------

/** 本文に埋め込む式の書式: 寸法の式（lengthSentence）と換算の式（adjustSentence）。検査（calc-text.ts）が読む書式と同じ。 */
const EQUATION_TEXT = /(\d+÷[\d.]+×10[＝≈][\d.]+cm|\d+×[\d.]+÷[\d.]+[＝≈][\d.]+(?:を四捨五入して\d+)?[目段])/;

export interface TextPart {
  text: string;
  /** 式なら true（描画側は途中で折り返さない塊にする） */
  equation: boolean;
}

/** 文を、式とそれ以外の片に分ける（連結すると元の文に戻る）。 */
export function splitEquations(text: string): TextPart[] {
  return text
    .split(EQUATION_TEXT)
    .map((t, i) => ({ text: t, equation: i % 2 === 1 }))
    .filter((p) => p.text !== "");
}

// ---------------------------------------------------------------------------
// FAQ（本文と FAQPage 構造化データの共通の源）
// ---------------------------------------------------------------------------

export function buildAdjustFaqs(): FaqItem[] {
  const ex = buildAdjustExample();
  // 割り切れず四捨五入が入る例（途中値が小数で言い切れる／言い切れない）
  const finite = adjustStep(24, 25, 90);
  const decimal = adjustStep(22, 21.5, 80);
  const roundedBefore = lengthStep(finite.patternPer10cm, finite.count);
  const roundedAfter = lengthStep(finite.myPer10cm, finite.adjusted);
  const denser = ex.mine.stitches > ex.pattern.stitches;
  return [
    {
      q: "編み図のゲージと自分のゲージが違うとき、目数はどう換算しますか？",
      a:
        "編み図の目数に自分の10cmあたりの目数を掛け、指定の10cmあたりの目数で割ります。" +
        `たとえば指定が10cmあたり${ex.pattern.stitches}目で自分が${ex.mine.stitches}目のとき、作り目${ex.width.count}目は${adjustSentence(ex.width, "目")}です。` +
        (denser
          ? "自分のほうが10cmに入る目数が多い（目が細かい）ので、目数は増えます。"
          : "自分のほうが10cmに入る目数が少ない（目が粗い）ので、目数は減ります。"),
    },
    {
      q: "段数も同じ式で換算できますか？",
      a:
        "できます。段数には10cmあたりの段数を使い、目数とは別々に換算します。" +
        `指定が10cmあたり${ex.pattern.rows}段で自分が${ex.mine.rows}段のとき、${ex.length.count}段は${adjustSentence(ex.length, "段")}です。`,
    },
    {
      q: "割り切れないときや、ゲージが小数のときはどうしますか？",
      a:
        "小数のまま計算し、最後に四捨五入して整数にします。" +
        `たとえば指定が10cmあたり${finite.patternPer10cm}目で自分が${finite.myPer10cm}目なら、${finite.count}目は${adjustSentence(finite, "目")}です。` +
        `ゲージが小数でも同じで、指定が${decimal.patternPer10cm}目、自分が${decimal.myPer10cm}目なら、${decimal.count}目は${adjustSentence(decimal, "目")}です。`,
    },
    {
      q: "四捨五入で端数が出ると、幅はどのくらいずれますか？",
      a:
        "四捨五入で変わるのは、多くても半目ぶんです。" +
        `たとえば指定が10cmあたり${finite.patternPer10cm}目で自分が${finite.myPer10cm}目のとき、${finite.count}目を編み図どおりに編むと${lengthSentence(roundedBefore)}、` +
        `換算した${finite.adjusted}目を自分のゲージで編むと${lengthSentence(roundedAfter)}です。` +
        (roundedBefore.tenthsText === roundedAfter.tenthsText ? "幅は同じです。" : "幅はわずかにずれます。"),
    },
    {
      q: "減らし目や模様のくり返しの指示は、どうすればよいですか？",
      a:
        "全体の目数と段数を換算したあとで、減らし目・増し目の回数と間隔を出し直します。「◯段ごとに◯目」のような間隔は、換算前の数をそのまま使えません。" +
        "模様のくり返しがあるときは、換算した目数にいちばん近い、模様に合う目数へ調整してください。",
    },
  ];
}
