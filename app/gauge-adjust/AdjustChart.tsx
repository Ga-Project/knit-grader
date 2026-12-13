// 早見表（編み図の目数 × 自分の10cmあたり → 自分のゲージで編む目数）。指定ゲージごとに1枚。
// 列見出しは数字と「目」だけにして列幅を詰める（「自分の10cmあたり」「編み図の」は読み上げ用に視覚的に隠す）。値はすべて lib/adjust-guide の buildAdjustChart から導出する。
// 各セルの data-adjust に「編み図の目数,自分の10cmあたり,指定の10cmあたり」を残し、書き出した HTML の検査
// （scripts/verify-export.mjs）が表示値を別実装の計算と照合できるようにする。
import type { AdjustChart as AdjustChartData } from "@/lib/adjust-guide";
import { ScrollRegion } from "../ScrollRegion";

interface Props {
  chart: AdjustChartData;
}

/** 表の題（割り切れないときは四捨五入した値）。 */
export function adjustChartTitle(pattern: number): string {
  return `指定が${pattern}目のとき、自分のゲージで編む目数（上の行は自分の10cmあたり・四捨五入）`;
}

export function AdjustChart({ chart }: Props) {
  const title = adjustChartTitle(chart.patternPer10cm);
  const id = `adjust-chart-${chart.patternPer10cm}`;
  return (
    <ScrollRegion titleId={`${id}-title`} title={title} hintId={`${id}-hint`}>
      <table className="data-table quick-chart" id={id}>
        <caption className="visually-hidden">{title}</caption>
        <thead>
          <tr>
            <th scope="col">編み図</th>
            {chart.mineList.map((mine) => (
              <th scope="col" key={mine}>
                <span className="visually-hidden">自分の10cmあたり</span>
                {`${mine}目`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row) => (
            <tr key={row.count}>
              <th scope="row">
                <span className="visually-hidden">編み図の</span>
                {`${row.count}目`}
              </th>
              {row.cells.map((cell) => (
                <td
                  key={cell.myPer10cm}
                  data-adjust={`${cell.count},${cell.myPer10cm},${cell.patternPer10cm}`}
                >
                  {cell.adjusted}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
