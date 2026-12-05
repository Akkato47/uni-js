import { BarElement, CategoryScale, Chart, LinearScale, Tooltip, type Plugin } from "chart.js";
import { Bar } from "react-chartjs-2";
import { money } from "@shared/lib/format";
import type { Candle } from "../api/queries";
import { chartColors } from "./chartColors";

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip);

// Floating bars draw open-to-close bodies. Their wicks span the full high-to-low range.
const candleWicks: Plugin<"bar"> = {
  id: "candleWicks",
  beforeDatasetsDraw(chart) {
    const dataset = chart.data.datasets[0];
    const points = dataset.data as unknown as CandleBody[];
    const { ctx, scales } = chart;
    ctx.save();
    points.forEach(({ high, low, rising }, index) => {
      const x = scales.x.getPixelForValue(index);
      ctx.strokeStyle = rising ? chartColors.up : chartColors.down;
      ctx.beginPath();
      ctx.moveTo(x, scales.y.getPixelForValue(high));
      ctx.lineTo(x, scales.y.getPixelForValue(low));
      ctx.stroke();
    });
    ctx.restore();
  }
};

interface CandleBody {
  x: string;
  y: [number, number];
  high: number;
  low: number;
  rising: boolean;
}

export function CandleChart({ candles, days }: { candles: Candle[]; days: string }) {
  const dateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
  const points: CandleBody[] = candles.map(([time, open, high, low, close]) => ({
    x: dateFormat.format(time),
    y: [open, close],
    high,
    low,
    rising: close >= open
  }));
  return (
    <>
      <div className='chart'>
        <Bar<CandleBody[], string>
          aria-label='Свечной график цены в долларах'
          role='img'
          plugins={[candleWicks]}
          data={{
            labels: points.map((point) => point.x),
            datasets: [
              {
                label: "Цена, USD",
                data: points,
                minBarLength: 1,
                maxBarThickness: 15,
                backgroundColor: points.map((point) =>
                  point.rising ? chartColors.up : chartColors.down
                )
              }
            ]
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            interaction: { mode: "index", intersect: false },
            scales: {
              x: { grid: { display: false }, ticks: { maxTicksLimit: 5, maxRotation: 0 } },
              y: {
                beginAtZero: false,
                suggestedMin: Math.min(...points.map((p) => p.low)),
                suggestedMax: Math.max(...points.map((p) => p.high)),
                ticks: { maxTicksLimit: 6 }
              }
            },
            plugins: {
              tooltip: {
                displayColors: false,
                callbacks: {
                  label: ({ dataIndex }) => {
                    const [, open, high, low, close] = candles[dataIndex];
                    return [
                      "Открытие  " + money(open),
                      "Максимум  " + money(high),
                      "Минимум  " + money(low),
                      "Закрытие  " + money(close)
                    ];
                  }
                }
              }
            }
          }}
        />
      </div>
      <p className='chart-caption'>
        Одна свеча · {days === "1" ? "30 минут" : days === "365" ? "4 дня" : "4 часа"}
      </p>
    </>
  );
}
