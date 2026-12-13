// knit-grader — ガイド「ゲージが違うときの目数の換算方法」（/gauge-adjust/）。
// 本文の数字（実例・早見表・FAQ）はすべて lib/adjust-guide（= lib/grading の分数演算）から導出し、
// 手書きの数値を置かない。「＝」「≈」も計算結果から決める。
// 和文の段落は1つの文字列で書く（JSX の改行が和文の間に半角スペースとして入るのを防ぐ）。
// 内部リンクは next/link（basePath 配信でサブパスを自動付与）。
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "../chrome";
import { Words } from "../Words";
import { Phrased } from "../Phrased";
import { SITE_URL } from "../config";
import { absoluteUrl, pageMetadata } from "../seo";
import {
  ADJUST_CAVEAT_TEXT,
  ADJUST_CHART_INTRO_TEXT,
  ADJUST_CHART_PATTERNS,
  ADJUST_GUIDE_PATH,
  ADJUST_IDEA_TEXT,
  ADJUST_REASON_TEXT,
  adjustCheckText,
  adjustParts,
  buildAdjustChart,
  buildAdjustExample,
  buildAdjustFaqs,
} from "@/lib/adjust-guide";
import type { AdjustStep } from "@/lib/adjust-guide";
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  serializeJsonLd,
} from "@/lib/json-ld";
import { GAUGE_GUIDE_PATH } from "@/lib/gauge-guide";
import { SWATCH_GUIDE_PATH } from "@/lib/swatch-guide";
import { SHAPING_GUIDE_PATH } from "@/lib/shaping-guide";
import { NEEDLE_GUIDE_PATH } from "@/lib/needle-guide";
import { LENGTH_GUIDE_PATH } from "@/lib/length-guide";
import { AdjustChart } from "./AdjustChart";
import { AdjustFaq } from "./AdjustFaq";
import { EquationText } from "./EquationText";

const PAGE_NAME = "ゲージが違うときの目数の換算方法";

export const metadata: Metadata = pageMetadata({
  path: ADJUST_GUIDE_PATH,
  title: "ゲージが違うときの目数の換算方法｜編み図の目数を自分のゲージに合わせる｜ニットゲージ計算",
  description:
    "編み図の指定ゲージと自分のゲージが違うとき、編み図の目数・段数を自分のゲージ用に換算する計算式を実例つきで解説。編み図の目数×自分の10cmあたりの目数÷指定の10cmあたりの目数で出せます。早見表と、割り切れないときの四捨五入の考え方もまとめました。",
  type: "article",
});

const example = buildAdjustExample();
const charts = ADJUST_CHART_PATTERNS.map((p) => buildAdjustChart(p));
const faqs = buildAdjustFaqs();

const faqJsonLd = buildFaqPageJsonLd(faqs);
const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "ニットゲージ計算", url: SITE_URL },
  { name: PAGE_NAME, url: absoluteUrl(ADJUST_GUIDE_PATH) },
]);

/**
 * 計算式の1行「88 × 24 ÷ 22 ＝ 96目」。data-adjust に「編み図の目数,自分の10cmあたり,指定の10cmあたり」を残し、
 * 書き出した HTML の検査が式の数字と表示の目数を別実装の計算と照合できるようにする。語の途中では折り返さない。
 */
function AdjustLine({ step, unit }: { step: AdjustStep; unit: string }) {
  const p = adjustParts(step);
  return (
    <p
      className="calc-line tabular"
      data-adjust={`${step.count},${step.myPer10cm},${step.patternPer10cm}`}
    >
      <span className="nowrap">{p.expression}</span>{" "}
      {p.rounded ? (
        <>
          <span className="nowrap">{`${p.relation} ${p.rawText}`}</span>{" "}
          <span className="nowrap">
            {"→ 四捨五入して "}
            <b>{p.adjusted}</b>
            {unit}
          </span>
        </>
      ) : (
        <span className="nowrap">
          {`${p.relation} `}
          <b>{p.adjusted}</b>
          {unit}
        </span>
      )}
    </p>
  );
}

/** 一般式「自分の目数 ＝ 編み図の目数 × 自分の10cmあたりの目数 ÷ 指定の10cmあたりの目数」。演算子の前後の間隔は CSS の余白で取る。 */
function Formula({ result, count, mine, pattern }: { result: string; count: string; mine: string; pattern: string }) {
  // 演算子は次の項と1つの塊にし、折り返すときは演算子が行頭に来る（行末に残さない）
  const term = (op: string, text: string) => (
    <span className="formula__term">
      <span className="formula__op">{op}</span>
      <span className="nowrap">{text}</span>
    </span>
  );
  return (
    <p className="formula">
      <span className="nowrap">{result}</span>
      {term("＝", count)}
      {term("×", mine)}
      {term("÷", pattern)}
    </p>
  );
}

/** 結果カード。data-adjust-result に換算の入力を残し、表示値を検査できるようにする。 */
function ResultCount({ step, label, unit }: { step: AdjustStep; label: string; unit: string }) {
  return (
    <div className="result-figure">
      <div className="result-figure__label">{label}</div>
      <div
        className="result-figure__num"
        data-adjust-result={`${step.count},${step.myPer10cm},${step.patternPer10cm}`}
      >
        {step.adjusted}
        <span className="result-figure__unit">{unit}</span>
      </div>
    </div>
  );
}

export default function GaugeAdjustGuide() {
  const ex = example;
  return (
    <>
      <script
        type="application/ld+json"
        // 自前の静的データのみ（外部入力なし）。"<" は serializeJsonLd でエスケープ済み。
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <a className="skip-link" href="#main">
        本文へスキップ
      </a>
      <SiteHeader />

      <main id="main" className="adjust-guide" tabIndex={-1} style={{ outline: "none" }}>
        <section className="hero-band">
          <div className="container container-narrow">
            <nav className="breadcrumb" aria-label="パンくずリスト">
              <ol>
                <li>
                  <Link href="/">
                    <Words text="ニットゲージ計算" />
                  </Link>
                </li>
                <li aria-current="page">
                  <span>
                    <Words text={PAGE_NAME} />
                  </span>
                </li>
              </ol>
            </nav>
            <span className="eyebrow">
              <Words text="ゲージの使い方" />
            </span>
            <h1>
              <Phrased text={PAGE_NAME} />
            </h1>
            <p className="hero-lead">
              <Phrased text="編み図の目数・段数を、自分のゲージに合わせて直す方法です。" />
            </p>
            <p className="hero-lead">
              <Phrased text="計算式と実例、早見表をまとめました。" />
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/">
                <span>
                  <Words text="計算ツールで目数・段数を出す" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="idea-heading">
          <div className="container container-narrow">
            <span className="eyebrow">考え方</span>
            <h2 id="idea-heading"><Phrased text="編み図の目数に、ゲージの比を掛ける" /></h2>
            <p>
              <Words text={ADJUST_IDEA_TEXT} />
            </p>
            <p>
              <Words text={ADJUST_REASON_TEXT} />
            </p>
            <p>
              <Words text={ADJUST_CAVEAT_TEXT} />
            </p>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="formula-heading">
          <div className="container container-narrow">
            <span className="eyebrow">計算式</span>
            <h2 id="formula-heading"><Phrased text="計算式と実例" /></h2>
            <div className="formula-box">
              <Formula result="自分の目数" count="編み図の目数" mine="自分の10cmあたりの目数" pattern="指定の10cmあたりの目数" />
              <Formula result="自分の段数" count="編み図の段数" mine="自分の10cmあたりの段数" pattern="指定の10cmあたりの段数" />
              <p className="formula-box__note">
                <Words text="割り切れないときは、最後に四捨五入して整数にします。" />
              </p>
            </div>

            <h3>
              {"実例："}
              <span className="nowrap">{`指定${ex.pattern.stitches}目・${ex.pattern.rows}段`}</span>
              {"、"}
              <span className="nowrap">{`自分${ex.mine.stitches}目・${ex.mine.rows}段`}</span>
            </h3>
            <p>{`作り目（編み図は${ex.width.count}目）`}</p>
            <AdjustLine step={ex.width} unit="目" />
            <p>{`丈（編み図は${ex.length.count}段）`}</p>
            <AdjustLine step={ex.length} unit="段" />

            <div className="result-pair guide-result">
              <ResultCount step={ex.width} label="作り目" unit="目" />
              <ResultCount step={ex.length} label="段数" unit="段" />
            </div>

            <p>
              <EquationText text={adjustCheckText(ex)} />
            </p>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="chart-heading">
          <div className="container container-narrow">
            <span className="eyebrow">早見表</span>
            <h2 id="chart-heading"><Phrased text="編み図の目数から見る早見表" /></h2>
            <p>
              <Words text={ADJUST_CHART_INTRO_TEXT} />
            </p>
            {charts.map((chart) => (
              <div key={chart.patternPer10cm}>
                <h3>{`編み図の指定が10cmあたり${chart.patternPer10cm}目のとき`}</h3>
                <AdjustChart chart={chart} />
              </div>
            ))}
          </div>
        </section>

        <section className="faq" aria-labelledby="faq-heading">
          <div className="container container-narrow">
            <span className="eyebrow">よくある質問</span>
            <h2 id="faq-heading" style={{ marginTop: "var(--sp-2)" }}><Phrased text="ゲージが違うときのよくある質問" /></h2>
            <AdjustFaq faqs={faqs} />
          </div>
        </section>

        <section className="guide-section guide-cta" aria-labelledby="cta-heading">
          <div className="container container-narrow">
            <h2 id="cta-heading"><Phrased text="自分のゲージで計算する" /></h2>
            <p>
              <Words text="計算ツールにゲージと幅・丈を入れると、目数と段数を同時に出します。入力はブラウザに自動保存され、あとから何度でも編集できます。" />
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/">
                計算ツールを開く
              </Link>
            </div>
          </div>
        </section>

        <nav className="guide-section related-guides" aria-labelledby="related-heading">
          <div className="container container-narrow">
            <h2 id="related-heading"><Phrased text="関連ガイド" /></h2>
            <ul>
              <li>
                <Link href={GAUGE_GUIDE_PATH}>
                  <Words text="ゲージから目数・段数を出す方法（寸法から目数・段数へ）" />
                </Link>
              </li>
              <li>
                <Link href={LENGTH_GUIDE_PATH}>
                  <Words text="目数・段数から仕上がり寸法を出す方法（目数・段数から寸法へ）" />
                </Link>
              </li>
              <li>
                <Link href={SWATCH_GUIDE_PATH}>
                  <Words text="ゲージの測り方（スワッチの編み方と数え方）" />
                </Link>
              </li>
              <li>
                <Link href={SHAPING_GUIDE_PATH}>
                  <Words text="増し目・減らし目の間隔の出し方（何段ごとに何回）" />
                </Link>
              </li>
              <li>
                <Link href={NEEDLE_GUIDE_PATH}>
                  <Words text="棒針・かぎ針の号数対応表（号数とミリ数）" />
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </main>

      <SiteFooter current="gauge-adjust" />
    </>
  );
}
