// 全ページ共通のヘッダー／フッター（静的・サーバーコンポーネント）。
// 内部リンクは next/link を使う（basePath 配信時にサブパスを自動付与するため。
// 素の <a href="/…"> は basePath が付かず、プロジェクトページで 404 になる）。
import { Words } from "./Words";
import Link from "next/link";
import { StitchMark } from "./StitchMark";
import { GAUGE_GUIDE_PATH } from "@/lib/gauge-guide";
import { SWATCH_GUIDE_PATH } from "@/lib/swatch-guide";
import { SHAPING_GUIDE_PATH } from "@/lib/shaping-guide";
import { NEEDLE_GUIDE_PATH } from "@/lib/needle-guide";
import { LENGTH_GUIDE_PATH } from "@/lib/length-guide";
import { ADJUST_GUIDE_PATH } from "@/lib/adjust-guide";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <StitchMark size={18} />
          </span>
          <span>
            <Words text="ニットゲージ計算" />
          </span>
        </Link>
      </div>
    </header>
  );
}

interface SiteFooterProps {
  /** 表示中のページ。そのページへのリンクに aria-current="page" を付ける。 */
  current?: "gauge" | "swatch" | "shaping" | "needles" | "length" | "gauge-adjust" | "privacy";
}

export function SiteFooter({ current }: SiteFooterProps = {}) {
  return (
    <footer className="site-footer">
      <div className="container">
        <p>
          <Words text="目数・段数は入力したゲージから算出した目安です。実際の製作では試し編みで再確認してください。" />
        </p>
        <p style={{ marginTop: "var(--sp-2)" }}>
          {"入力した内容はお使いのブラウザ内にのみ保存され、サーバーへ送信されません。"}
        </p>
        <ul className="footer-links">
          <li>
            <Link
              href={GAUGE_GUIDE_PATH}
              aria-current={current === "gauge" ? "page" : undefined}
            >
              <Words text="ゲージから目数・段数を出す方法" />
            </Link>
          </li>
          <li>
            <Link
              href={SWATCH_GUIDE_PATH}
              aria-current={current === "swatch" ? "page" : undefined}
            >
              <Words text="ゲージの測り方" />
            </Link>
          </li>
          <li>
            <Link
              href={SHAPING_GUIDE_PATH}
              aria-current={current === "shaping" ? "page" : undefined}
            >
              <Words text="増し目・減らし目の間隔の出し方" />
            </Link>
          </li>
          <li>
            <Link
              href={NEEDLE_GUIDE_PATH}
              aria-current={current === "needles" ? "page" : undefined}
            >
              <Words text="棒針・かぎ針の号数対応表" />
            </Link>
          </li>
          <li>
            <Link
              href={LENGTH_GUIDE_PATH}
              aria-current={current === "length" ? "page" : undefined}
            >
              <Words text="目数・段数から仕上がり寸法を出す方法" />
            </Link>
          </li>
          <li>
            <Link
              href={ADJUST_GUIDE_PATH}
              aria-current={current === "gauge-adjust" ? "page" : undefined}
            >
              <Words text="ゲージが違うときの目数の換算方法" />
            </Link>
          </li>
          <li>
            <Link
              href="/privacy/"
              aria-current={current === "privacy" ? "page" : undefined}
            >
              プライバシーについて
            </Link>
          </li>
        </ul>
        <p style={{ marginTop: "var(--sp-4)" }}>
          <Words text="© ニットゲージ計算" />
        </p>
      </div>
    </footer>
  );
}
