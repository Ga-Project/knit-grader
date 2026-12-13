// 長文の中の式（「96÷24×10＝40cm」「88×24÷22＝96目」）を、途中で折り返さない塊（nowrap の span）にして描く。
// 式以外の部分は核語だけを保護する（app/Words.tsx）。式の切り出しは lib/adjust-guide の splitEquations（検査と同じ書式）。
// span は空白を足さず textContent を変えないので、構造化データ（FAQPage）の文字列と一致したままになる。
import { Words } from "../Words";
import { splitEquations } from "@/lib/adjust-guide";

export function EquationText({ text }: { text: string }) {
  return (
    <>
      {splitEquations(text).map((part, i) =>
        part.equation ? (
          <span className="nowrap" key={`${i}:${part.text}`}>
            {part.text}
          </span>
        ) : (
          <Words key={`${i}:${part.text}`} text={part.text} />
        ),
      )}
    </>
  );
}
