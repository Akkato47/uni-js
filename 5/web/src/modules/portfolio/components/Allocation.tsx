import { Chart, ArcElement, Tooltip } from "chart.js";
import { Pie } from "react-chartjs-2";
import { percent } from "@shared/lib/format";
import type { Position } from "../lib/portfolio";
Chart.register(ArcElement, Tooltip);
export const colorAt = (i: number) => "hsl(" + ((206 + i * 137.5) % 360) + ", 54%, 44%)";
export function Allocation({ positions, value }: { positions: Position[]; value: number }) {
  return (
    <div className='allocation'>
      <div>
        <Pie
          aria-label='Доли монет в портфеле'
          role='img'
          data={{
            labels: positions.map((p) => p.name),
            datasets: [
              {
                data: positions.map((p) => p.value ?? 0),
                backgroundColor: positions.map((_, i) => colorAt(i)),
                borderWidth: 2
              }
            ]
          }}
          options={{
            maintainAspectRatio: false,
            plugins: {
              tooltip: {
                callbacks: {
                  label: (c) => c.label + " " + percent((c.parsed / value) * 100).replace("+", "")
                }
              }
            }
          }}
        />
      </div>
      <ul>
        {positions.map((p, i) => (
          <li key={p.id}>
            <i style={{ background: colorAt(i) }} />
            {p.name}
            <b>{percent(((p.value ?? 0) / value) * 100).replace("+", "")}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
