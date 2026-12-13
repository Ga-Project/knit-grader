// knit-grader — ガイド「目数・段数から仕上がり寸法を出す方法」（/length/）。
// 本文の数字（実例・早見表・FAQ）はすべて lib/length-guide（= lib/grading の lengthForCount）から導出し、
// 手書きの数値を置かない。「＝」「≈」「約」も計算結果から決める。
// 和文の段落は1つの文字列で書く（JSX の改行が和文の間に半角スペースとして入るのを防ぐ）。
// 内部リンクは next/link（basePath 配信でサブパスを自動付与）。
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "../chrome";
import { Words } from "../Words";
import { Phrased } from "../Phrased";
import { FaqList } from "../Faq";
import { SITE_URL } from "../config";
import { absoluteUrl, pageMetadata } from "../seo";
import {
  LENGTH_CAVEAT_TEXT,
  LENGTH_CHART_INTRO_TEXT,
  LENGTH_GUIDE_PATH,
  LENGTH_IDEA_TEXT,
  buildLengthChart,
  buildLengthExample,
  buildLengthFaqs,
  lengthParts,
  lengthStep,
} from "@/lib/length-guide";
import type { LengthStep } from "@/lib/length-guide";
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  serializeJsonLd,
} from "@/lib/json-ld";
import { GAUGE_GUIDE_PATH } from "@/lib/gauge-guide";
import { SWATCH_GUIDE_PATH } from "@/lib/swatch-guide";
import { SHAPING_GUIDE_PATH } from "@/lib/shaping-guide";
import { NEEDLE_GUIDE_PATH } from "@/lib/needle-guide";
import { ADJUST_GUIDE_PATH } from "@/lib/adjust-guide";
import { LengthChart } from "./LengthChart";

const PAGE_NAME = "目数・段数から仕上がり寸法を出す方法";

export const metadata: Metadata = pageMetadata({
  path: LENGTH_GUIDE_PATH,
  title: "目数・段数から仕上がり寸法（cm）を出す方法｜早見表つき｜ニットゲージ計算",
  description:
    "編んだ目数・段数が、ゲージで何cmになるかを出す計算式を実例つきで解説。作り目の目数から幅、段数から丈を逆算する方法と、目数（段数）×10cmあたりの早見表をまとめました。",
  type: "article",
});

const example = buildLengthExample();
const chartRows = buildLengthChart();
const faqs = buildLengthFaqs();

const faqJsonLd = buildFaqPageJsonLd(faqs);
const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "ニットゲージ計算", url: SITE_URL },
  { name: PAGE_NAME, url: absoluteUrl(LENGTH_GUIDE_PATH) },
]);

/**
 * 計算式の1行「88 ÷ 22 × 10 ＝ 40cm」。data-length に「10cmあたり,目数」を残し、
 * 書き出した HTML の検査が式の数字と表示の寸法を lengthForCount と照合できるようにする。語の途中では折り返さない。
 */
function LengthLine({ step }: { step: LengthStep }) {
  const p = lengthParts(step);
  return (
    <p className="calc-line tabular" data-length={`${step.per10cm},${step.count}`}>
      <span className="nowrap">{p.expression}</span>{" "}
      <span className="nowrap">
        {`${p.relation} `}
        <b>{p.valueText.replace(/cm$/, "")}</b>cm
      </span>
    </p>
  );
}

/**
 * 結果カードの寸法。/gauge/ の結果カードと同じく数字だけを大きくし、「約」「cm」は小さい単位として分ける。
 * 文字の大きさは数字の桁数（--n）から決める（単位まで数えると狭い画面で大きすぎて途中で折り返す）。
 */
function ResultCm({ per10cm, count }: { per10cm: number; count: number }) {
  const step = lengthStep(per10cm, count);
  const num = step.tenthsText;
  return (
    <div
      className="result-figure__num"
      data-len={`${per10cm},${count}`}
      style={{ "--n": num.length } as CSSProperties}
    >
      {step.approx ? <span className="result-figure__unit result-figure__unit--pre">約</span> : null}
      {num}
      <span className="result-figure__unit">cm</span>
    </div>
  );
}

/** 一般式「寸法（cm） ＝ 目数 ÷ 10cmあたりの目数 × 10」。演算子の前後の間隔は CSS の余白で取る。 */
function Formula({ result, count, per }: { result: string; count: string; per: string }) {
  return (
    <p className="formula">
      <span className="nowrap">{result}</span>
      <span className="formula__op">＝</span>
      <span className="nowrap">{count}</span>
      <span className="formula__op">÷</span>
      <span className="nowrap">{per}</span>
      <span className="formula__op">×</span>
      <span className="nowrap">10</span>
    </p>
  );
}

export default function LengthGuide() {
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

      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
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
              <Phrased text="作り目の目数や段数から、仕上がりが何cmになるかをゲージで逆算できます。計算式と実例、早見表をまとめました。" />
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
            <h2 id="idea-heading"><Phrased text="目数・段数を10cmあたりで割る" /></h2>
            <p>
              <Words text={LENGTH_IDEA_TEXT} />
            </p>
            <p>
              <Words text={LENGTH_CAVEAT_TEXT} />
            </p>
            <p className="faq__more">
              <Link href={GAUGE_GUIDE_PATH}>
                <Words text="ゲージから目数・段数を出す方法（寸法から目数・段数へ）" />
              </Link>
            </p>
            <p className="faq__more">
              <Link href={SWATCH_GUIDE_PATH}>
                <Words text="ゲージの測り方（スワッチの編み方と数え方）" />
              </Link>
            </p>
            <p className="faq__more">
              <Link href={SHAPING_GUIDE_PATH}>
                <Words text="増し目・減らし目の間隔の出し方（何段ごとに何回）" />
              </Link>
            </p>
            <p className="faq__more">
              <Link href={NEEDLE_GUIDE_PATH}>
                <Words text="棒針・かぎ針の号数対応表（号数とミリ数）" />
              </Link>
            </p>
            <p className="faq__more">
              <Link href={ADJUST_GUIDE_PATH}>
                <Words text="ゲージが違うときの目数の換算方法（編み図の目数を自分のゲージに合わせる）" />
              </Link>
            </p>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="formula-heading">
          <div className="container container-narrow">
            <span className="eyebrow">計算式</span>
            <h2 id="formula-heading"><Phrased text="計算式と実例" /></h2>
            <div className="formula-box">
              <Formula result="幅（cm）" count="目数" per="10cmあたりの目数" />
              <Formula result="丈（cm）" count="段数" per="10cmあたりの段数" />
              <p className="formula-box__note">
                <Words text="割り切れないときは、小数第1位に四捨五入して「約」を付けます。" />
              </p>
            </div>

            <h3>
              {"実例："}
              <span className="nowrap">{`ゲージ${ex.gauge.stitches}目・${ex.gauge.rows}段`}</span>
            </h3>
            <p>{`幅（作り目${ex.width.count}目）`}</p>
            <LengthLine step={ex.width} />
            <p>{`丈（${ex.length.count}段）`}</p>
            <LengthLine step={ex.length} />

            <div className="result-pair guide-result">
              <div className="result-figure">
                <div className="result-figure__label">幅</div>
                <ResultCm per10cm={ex.width.per10cm} count={ex.width.count} />
              </div>
              <div className="result-figure">
                <div className="result-figure__label">丈</div>
                <ResultCm per10cm={ex.length.per10cm} count={ex.length.count} />
              </div>
            </div>
          </div>
        </section>

        <section className="guide-section" aria-labelledby="chart-heading">
          <div className="container container-narrow">
            <span className="eyebrow">早見表</span>
            <h2 id="chart-heading"><Phrased text="編む目数（段数）から見る早見表" /></h2>
            <p>
              <Words text={LENGTH_CHART_INTRO_TEXT} />
            </p>
            <LengthChart rows={chartRows} />
          </div>
        </section>

        <section className="faq" aria-labelledby="faq-heading">
          <div className="container container-narrow">
            <span className="eyebrow">よくある質問</span>
            <h2 id="faq-heading" style={{ marginTop: "var(--sp-2)" }}><Phrased text="目数・段数と寸法のよくある質問" /></h2>
            <FaqList faqs={faqs} />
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
      </main>

      <SiteFooter current="length" />
    </>
  );
}
