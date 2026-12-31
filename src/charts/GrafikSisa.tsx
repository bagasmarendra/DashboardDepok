import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { angka } from '../lib/format.ts';
import type { Model } from '../lib/regresi.ts';
import { BIRU, GARIS, SUMBU } from '../lib/warna.ts';
import { KotakTooltip } from './bagian.tsx';

/** Selisih garis model terhadap angka BPS per tahun. */
export function GrafikSisa({ model: m }: { model: Model }) {
  const maks = Math.max(...m.sisa.map((s) => Math.abs(s.persen)));
  const langkah = [0.25, 0.5, 1, 2, 5, 10, 20].find((x) => maks / x <= 2.2) ?? 50;
  const n = Math.max(1, Math.ceil(maks / langkah));
  const garis = Array.from({ length: 2 * n + 1 }, (_, k) => (k - n) * langkah);
  const teks = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${angka(Math.abs(v), langkah < 1 ? 2 : 0)}%`;
  return (
    <figure>
      <figcaption className="font-bold">Selisih garis model dari angka BPS</figcaption>
      <div className="mt-2 h-52" role="img" aria-label={`Selisih per tahun, paling besar ${angka(maks, 2)}%. Angka lengkap ada di tabel data.`}>
        <ResponsiveContainer>
          <BarChart data={m.sisa} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GARIS} />
            <XAxis dataKey="y" tick={SUMBU} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={SUMBU} tickLine={false} axisLine={false} width={58} domain={[garis[0]!, garis.at(-1)!]} ticks={garis} interval={0} tickFormatter={teks} />
            <Tooltip cursor={{ fill: '#edf5fd' }} content={({ active, payload, label }) => {
              const v = payload?.[0]?.value;
              return active && v !== undefined && <KotakTooltip judul={String(label)}><p className="font-bold">Model {pctMutlak(Number(v))} {Number(v) >= 0 ? 'lebih tinggi' : 'lebih rendah'} dari BPS</p></KotakTooltip>;
            }} />
            <ReferenceLine y={0} stroke="#52647a" />
            <Bar dataKey="persen" fill={BIRU} radius={4} maxBarSize={22} animationDuration={400} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-sm text-redup">Batang di atas nol berarti model terlalu tinggi, di bawah nol berarti terlalu rendah. Model yang baik menghasilkan batang pendek tanpa pola.</p>
    </figure>
  );
}
const pctMutlak = (v: number) => `${angka(Math.abs(v), 2)}%`;
