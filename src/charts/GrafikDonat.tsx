import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { angka, teksNilai } from '../lib/format.ts';
import type { Indikator } from '../types/data.ts';
import { BarisTooltip, KotakTooltip } from './bagian.tsx';

export interface Potongan {
  nama: string;
  v: number;
  warna: string;
}

/** Komposisi terhadap keseluruhan; legenda memuat persentase sehingga tidak bergantung pada warna. */
export function GrafikDonat({ indikator: i, data, tengah, ket }: { indikator: Indikator; data: Potongan[]; tengah: string; ket: string }) {
  const total = data.reduce((n, d) => n + d.v, 0);
  const persen = (v: number) => `${angka((v / total) * 100, 1)}%`;
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative size-52 shrink-0" role="img" aria-label={data.map((d) => `${d.nama} ${persen(d.v)}`).join(', ')}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="v" nameKey="nama" innerRadius="68%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} animationDuration={450}>
              {data.map((d) => <Cell key={d.nama} fill={d.warna} />)}
            </Pie>
            <Tooltip
              wrapperStyle={{ zIndex: 10 }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as Potongan | undefined;
                return active && d ? (
                  <KotakTooltip judul={d.nama}>
                    <BarisTooltip warna={d.warna} nilai={persen(d.v)} nama={teksNilai(i, d.v)} />
                  </KotakTooltip>
                ) : null;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <p className="text-xl font-extrabold">{tengah}</p>
          <p className="mx-auto max-w-28 text-xs text-redup">{ket}</p>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.nama} className="flex items-baseline gap-2">
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: d.warna }} />
            <span className="min-w-0 flex-1">{d.nama}</span>
            <span className="font-bold tabular-nums">{persen(d.v)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
