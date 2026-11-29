// 早見表（編む目数・段数 × 10cmあたり → 仕上がり寸法）。値はすべて lib/length-guide の buildLengthChart から導出する。
// 各セルの data-len に「10cmあたり,目数」を残し、書き出した HTML の検査（scripts/verify-export.mjs）が
// 表示値と lengthForCount の一致を確かめられるようにする。
import type { LengthChartRow } from "@/lib/length-guide";
import { LENGTH_CHART_PER10CM, lengthCellText } from "@/lib/length-guide";
import { ScrollRegion } from "../ScrollRegion";

const TITLE = "編む目数（段数）と10cmあたりの目数（段数）から出した仕上がり寸法（割り切れないときは約）";

interface Props {
  rows: readonly LengthChartRow[];
}

export function LengthChart({ rows }: Props) {
  return (
    <ScrollRegion titleId="length-chart-title" title={TITLE} hintId="length-chart-hint">
      <table className="data-table quick-chart" id="length-chart">
        <caption className="visually-hidden">{TITLE}</caption>
        <thead>
          <tr>
            <th scope="col">編む数</th>
            {LENGTH_CHART_PER10CM.map((per) => (
              <th scope="col" key={per}>
                {`10cmで${per}`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.count}>
              <th scope="row">{row.count}</th>
              {row.cells.map((cell) => (
                <td key={cell.per10cm} data-len={`${cell.per10cm},${cell.count}`}>
                  <span className="nowrap">{lengthCellText(cell)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
