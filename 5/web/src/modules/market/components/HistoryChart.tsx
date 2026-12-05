import {
  Chart,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip
} from "chart.js";
import { Line } from "react-chartjs-2";
import { money } from "@shared/lib/format";
import { chartColors } from "./chartColors";
Chart.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);
export function HistoryChart({ prices, days }: { prices: [number, number][]; days: string }) {
  const fmt = new Intl.DateTimeFormat(
    "ru-RU",
    days === "1" ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" }
  );
  return (
    <div className='chart'>
      <Line
        role='img'
        aria-label='История цены в долларах'
        data={{
          labels: prices.map((p) => fmt.format(p[0])),
          datasets: [
            {
              label: "Цена, USD",
              data: prices.map((p) => p[1]),
              borderColor: chartColors.line,
              backgroundColor: chartColors.area,
              fill: true,
              pointRadius: 0,
              borderWidth: 2
            }
          ]
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          interaction: { mode: "index", intersect: false },
          scales: {
            x: { grid: { display: false }, ticks: { maxTicksLimit: 7 } },
            y: { ticks: { maxTicksLimit: 6 } }
          },
          plugins: { tooltip: { callbacks: { label: (c) => money(c.parsed.y) } } }
        }}
      />
    </div>
  );
}
