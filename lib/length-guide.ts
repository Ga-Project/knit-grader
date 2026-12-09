// 「目数・段数から仕上がり寸法（cm）を出す方法」ページ（/length/）に載せる数字と文言を作る純関数群。
//
// 本文の実例・早見表・FAQ の数字は、すべて grading.ts の lengthFrac（lengthForCount と同じ分数の計算）から導出し、丸めは分数のまま行う。
// 本文に手書きの数値を置かない。「＝」「≈」「約」の言い切りも入力値からではなく計算結果から決める。
// FAQ は本文表示と構造化データ（FAQPage）の両方をこの1つの配列から作る。

import { formatScaled, fracIsInteger, fracRoundTenths, fracToNumber, lengthFrac } from "./grading.ts";
import type { FaqItem } from "./json-ld.ts";

/** サイト内でのガイドページのパス（trailingSlash:true に合わせ末尾スラッシュ）。 */
export const LENGTH_GUIDE_PATH = "/length/";

// ---------------------------------------------------------------------------
// 1ステップ（目数または段数 → 寸法）
// ---------------------------------------------------------------------------

export interface LengthStep {
  /** 10cmあたりの目数（または段数） */
  per10cm: number;
  /** 編む目数（または段数） */
  count: number;
  /** 仕上がり寸法(cm)の近似値（並べ替え・比較用。表示や「＝」「約」の判定には使わない） */
  cm: number;
  /** 小数第1位へ四捨五入した寸法の表示（「40」「37.2」）。分数のまま整数演算で丸める */
  tenthsText: string;
  /** 小数第1位で言い切れず、丸めた表示か */
  approx: boolean;
}

export function lengthStep(per10cm: number, count: number): LengthStep {
  if (!Number.isFinite(per10cm) || per10cm <= 0) throw new RangeError(`10cmあたりの値は正の有限値: ${per10cm}`);
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`目数・段数は0以上の整数: ${count}`);
  const f = lengthFrac(per10cm, count);
  return {
    per10cm,
    count,
    cm: fracToNumber(f),
    tenthsText: formatScaled(fracRoundTenths(f), 1),
    approx: !fracIsInteger({ n: f.n * 10n, d: f.d }),
  };
}

export interface LengthParts {
  /** 「88 ÷ 22 × 10」（入力値は丸めずそのまま表示する） */
  expression: string;
  /** 寸法が小数第1位までで言い切れるとき「＝」、丸めた表示なら「≈」 */
  relation: "＝" | "≈";
  /** 寸法の表示（「40cm」「37.2cm」。「約」は付けず、≈ の側で近似を示す） */
  valueText: string;
}

export function lengthParts(step: LengthStep): LengthParts {
  return {
    expression: `${String(step.count)} ÷ ${String(step.per10cm)} × 10`,
    relation: step.approx ? "≈" : "＝",
    valueText: `${step.tenthsText}cm`,
  };
}

/** 和文に埋め込む計算式。「88÷22×10＝40cm」「80÷21.5×10≈37.2cm」。空白は入れない。 */
export function lengthSentence(step: LengthStep): string {
  const p = lengthParts(step);
  return `${p.expression.replace(/ /g, "")}${p.relation}${p.valueText}`;
}

// ---------------------------------------------------------------------------
// 実例
// ---------------------------------------------------------------------------

const EXAMPLE_INPUT = {
  gauge: { stitches: 22, rows: 30 },
  castOn: 88,
  rows: 150,
} as const;

export interface LengthExample {
  gauge: { stitches: number; rows: number };
  width: LengthStep;
  length: LengthStep;
}

export function buildLengthExample(): LengthExample {
  const { gauge, castOn, rows } = EXAMPLE_INPUT;
  return {
    gauge: { stitches: gauge.stitches, rows: gauge.rows },
    width: lengthStep(gauge.stitches, castOn),
    length: lengthStep(gauge.rows, rows),
  };
}

// ---------------------------------------------------------------------------
// 早見表（数えた目数・段数 × 10cmあたり → 寸法）
// ---------------------------------------------------------------------------

/** 早見表の行: 目数（段数）。作り目や丈の段数としてよく使う範囲。 */
export const LENGTH_CHART_COUNTS: readonly number[] = [20, 40, 60, 80, 100, 120, 150, 200];

/** 早見表の列: 10cmあたりの目数（段数）。段数のゲージにも目数のゲージにも使える範囲。 */
export const LENGTH_CHART_PER10CM: readonly number[] = [20, 22, 24, 26, 28, 30];

export interface LengthChartRow {
  count: number;
  /** per10cmList と同じ並びの仕上がり */
  cells: readonly LengthStep[];
}

export function buildLengthChart(
  counts: readonly number[] = LENGTH_CHART_COUNTS,
  per10cmList: readonly number[] = LENGTH_CHART_PER10CM,
): LengthChartRow[] {
  return counts.map((count) => ({
    count,
    cells: per10cmList.map((per) => lengthStep(per, count)),
  }));
}

/** 早見表のセルの表示（丸めたときは「約」）。 */
export function lengthCellText(step: LengthStep): string {
  return `${step.approx ? "約" : ""}${step.tenthsText}cm`;
}

// ---------------------------------------------------------------------------
// 本文の固定文（書き出し検査が表示と照合する。ここを正とする）
// ---------------------------------------------------------------------------

export const LENGTH_IDEA_TEXT =
  "編み図の目数・段数から、ゲージでどのくらいの長さになるかも逆算できます。10cmあたりの目数で編んだ目数を割ると、何回ぶんの10cmかが分かります。それに10を掛ければcmです。段数も同じで、10cmあたりの段数で割って10を掛けます。";
export const LENGTH_CAVEAT_TEXT =
  "ここで出す寸法は、ゲージが編み地全体で同じと考えた目安です。伸び縮みや模様の違いで、実際の寸法は多少変わります。";
export const LENGTH_CHART_INTRO_TEXT =
  "左の列が編む目数（段数）、上の行が10cmあたりの目数（段数）です。交わるところが仕上がりの寸法で、割り切れないときは小数第1位に四捨五入して「約」を付けています。";

// ---------------------------------------------------------------------------
// FAQ（本文と FAQPage 構造化データの共通の源）
// ---------------------------------------------------------------------------

export function buildLengthFaqs(): FaqItem[] {
  const ex = buildLengthExample();
  // 小数のゲージでは寸法が割り切れず、「約」付きで表す例
  const decimal = lengthStep(21.5, 80);
  return [
    {
      q: "作り目の目数から、幅は何cmになりますか？",
      a:
        "作り目の目数を10cmあたりの目数で割り、10を掛けます。" +
        `10cmあたり${ex.width.per10cm}目のゲージで${ex.width.count}目を作るなら、${lengthSentence(ex.width)}です。` +
        "端の目の扱いは編み図によって違うので、目安として使ってください。",
    },
    {
      q: "段数から丈を知るにはどうしますか？",
      a:
        "10cmあたりの段数で段数を割り、10を掛けます。" +
        `10cmあたり${ex.length.per10cm}段のゲージで${ex.length.count}段編むなら、${lengthSentence(ex.length)}です。` +
        "途中で寸法を測りにくいときの目安に使えます。",
    },
    {
      q: "10cmあたりの目数が小数でも同じ計算ですか？",
      a:
        "同じ計算です。小数のまま割ってください。" +
        `たとえば10cmあたり${decimal.per10cm}目で${decimal.count}目なら、${lengthSentence(decimal)}です。` +
        `割り切れないときは小数第1位に四捨五入し、${lengthCellText(decimal)}のように「約」を付けて読んでください。`,
    },
    {
      q: "計算した寸法と、実際に測った寸法がずれるのはなぜですか？",
      a:
        "ゲージが編み地全体で一定とは限らないからです。" +
        "洗ったあとや形を整えたあとで目の大きさが変わったり、模様によって縦横の詰まり方が違ったりします。" +
        "試し編みは仕上げの手順まで済ませてから測ると、計算とのずれが小さくなります。",
    },
  ];
}
