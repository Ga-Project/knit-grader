// FAQ の一覧（native details）。app/Faq.tsx と同じ構造で、回答の中の式だけを折り返さない塊にする（EquationText）。
// 構造化データ（FAQPage）と同じ配列から描画するので、本文と JSON-LD の文字列は一致する。
import { Phrased } from "../Phrased";
import { EquationText } from "./EquationText";
import type { FaqEntry } from "../Faq";

export function AdjustFaq({ faqs }: { faqs: readonly FaqEntry[] }) {
  return (
    <div className="faq__list">
      {faqs.map((f) => (
        <details className="faq__item" key={f.q}>
          <summary>
            <span>
              <Phrased text={f.q} />
            </span>
          </summary>
          <div className="faq__body">
            <EquationText text={f.a} />
          </div>
        </details>
      ))}
    </div>
  );
}
