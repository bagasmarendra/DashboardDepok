import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { angka } from '../lib/format.ts';
import { pakaiPatahan, pct, rp } from '../lib/narasi.ts';
import { TAHUN_PATAH, type Model, type Titik } from '../lib/regresi.ts';
import { LAB } from '../lib/warna.ts';

interface Props {
  model: Model;
  /** Semua angka BPS, termasuk yang tidak dipakai model. */
  semua: Titik[];
  /** Tahun prediksi terakhir yang digambar. */
  batas: number;
  target: number;
  onPilih: (y: number) => void;
}

const SUMBU = { fontSize: 13, fill: LAB.sumbu };

function Contoh({ jenis }: { jenis: 'titik' | 'luar' | 'model' | 'prediksi' | 'pita' }) {
  return (
    <svg width="26" height="12" aria-hidden className="shrink-0">
      {jenis === 'titik' && <circle cx="13" cy="6" r="4.5" fill={LAB.data} />}
      {jenis === 'luar' && <circle cx="13" cy="6" r="4" fill="none" stroke={LAB.data} strokeWidth="1.5" />}
      {jenis === 'model' && <path d="M0 6H26" stroke={LAB.model} strokeWidth="2.5" />}
      {jenis === 'prediksi' && <path d="M0 6H26" stroke={LAB.prediksi} strokeWidth="2.5" strokeDasharray="6 4" />}
      {jenis === 'pita' && <rect width="26" height="12" rx="2" fill={LAB.prediksi} opacity="0.32" />}
    </svg>
  );
}

/** Diagram pencar + garis regresi + prediksi. Titik putih selalu angka BPS; garis dan pita selalu hitungan model. */
export function GrafikRegresi({ model: m, semua, batas, target, onPilih }: Props) {
  const awal = semua[0]!.y;
  const nyata = new Map(semua.map((t) => [t.y, t.v]));
  const patah = pakaiPatahan(m);
  const baris = Array.from({ length: batas - awal + 1 }, (_, k) => {
    const y = awal + k;
    const dalam = y >= m.awal && y <= m.akhir;
    const p = y > m.akhir ? m.prediksi(y) : null;
    return {
      y,
      dipakai: dalam ? nyata.get(y) : undefined,
      luar: dalam ? undefined : nyata.get(y),
      model0: dalam && (!patah || y < TAHUN_PATAH) ? m.taksir(y) : undefined,
      model1: dalam && patah && y >= TAHUN_PATAH ? m.taksir(y) : undefined,
      prediksi: p ? p.nilai : y === m.akhir ? m.taksir(y) : undefined,
      pita: p ? [p.bawah, p.atas] : undefined,
    };
  });
  const nilai = baris.flatMap((b) => [b.dipakai, b.luar, b.model0, b.model1, b.prediksi, ...(b.pita ?? [])]).filter((v) => v !== undefined);
  const langkah = Math.max(...nilai) - Math.min(...nilai) > 45 ? 10 : 5;
  const bawah = Math.floor((Math.min(...nilai) - 2) / langkah) * langkah;
  const atas = Math.ceil((Math.max(...nilai) + 1) / langkah) * langkah;
  const garis = Array.from({ length: (atas - bawah) / langkah + 1 }, (_, k) => bawah + k * langkah);
  const terpilih = m.prediksi(target);
  const adaLuar = baris.some((b) => b.luar !== undefined);

  return (
    <figure>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-langit-100">
        {([['titik', 'Angka BPS'], ...(adaLuar ? [['luar', 'Angka BPS, tidak dipakai model']] : []), ['model', 'Hasil model'], ['prediksi', 'Prediksi model'], ['pita', 'Rentang prediksi 95%']] as ['titik', string][]).map(([j, n]) => (
          <li key={j} className="flex items-center gap-2"><Contoh jenis={j} />{n}</li>
        ))}
      </ul>
      <div className="h-80 sm:h-[27rem] xl:h-[31rem]" role="img" aria-label={`Diagram pencar PDRB riil Kota Depok ${awal}–${semua.at(-1)!.y} dengan garis regresi dan prediksi sampai ${batas}. Angka lengkap ada di tabel data.`}>
        <ResponsiveContainer>
          <ComposedChart
            data={baris} margin={{ top: 26, right: 30, bottom: 4, left: 0 }}
            onClick={(e) => { const y = Number(e.activeLabel); if (y > m.akhir) onPilih(y); }}
          >
            <CartesianGrid vertical={false} stroke={LAB.garis} />
            <XAxis dataKey="y" type="number" domain={[awal, batas]} ticks={baris.map((b) => b.y)} interval="equidistantPreserveStart" minTickGap={14} tick={SUMBU} tickLine={false} axisLine={{ stroke: '#3a5a85' }} padding={{ left: 14, right: 22 }} />
            <YAxis tick={SUMBU} tickLine={false} axisLine={false} width={64} domain={[bawah, atas]} ticks={garis} interval={0} tickFormatter={(v: number) => `Rp${angka(v)} T`} />
            <Tooltip cursor={{ stroke: '#6c8bb3' }} content={({ active, label }) => active && <Isi m={m} y={Number(label)} nyata={nyata.get(Number(label))} />} />
            {patah && <ReferenceLine x={TAHUN_PATAH - 0.5} stroke="#6c8bb3" strokeDasharray="3 4" label={{ value: `Patahan ${TAHUN_PATAH}`, position: 'insideTopLeft', fill: LAB.sumbu, fontSize: 13, offset: 8 }} />}
            <ReferenceLine x={target} stroke={LAB.prediksi} strokeWidth={1.5} />
            <Area dataKey="pita" stroke="none" fill={LAB.prediksi} fillOpacity={0.32} isAnimationActive={false} activeDot={false} />
            <Line dataKey="model0" stroke={LAB.model} strokeWidth={2.5} dot={false} activeDot={false} animationDuration={450} />
            <Line dataKey="model1" stroke={LAB.model} strokeWidth={2.5} dot={false} activeDot={false} animationDuration={450} />
            <Line dataKey="prediksi" stroke={LAB.prediksi} strokeWidth={2.5} strokeDasharray="6 4" dot={false} activeDot={{ r: 5, fill: LAB.prediksi, stroke: '#071a33', strokeWidth: 2 }} isAnimationActive={false} />
            <Line dataKey="luar" stroke="none" dot={{ r: 4.5, fill: '#071a33', stroke: LAB.data, strokeWidth: 1.5 }} activeDot={false} isAnimationActive={false} />
            <Line dataKey="dipakai" stroke="none" dot={{ r: 5, fill: LAB.data, stroke: '#071a33', strokeWidth: 2 }} activeDot={{ r: 7, fill: LAB.data, stroke: '#071a33', strokeWidth: 2 }} isAnimationActive={false} />
            <ReferenceDot x={target} y={terpilih.nilai} r={6.5} fill={LAB.prediksi} stroke="#fff" strokeWidth={2} label={{ value: `Rp${angka(terpilih.nilai, 1)} T`, position: target === batas ? 'left' : 'top', fill: '#fff', fontSize: 15, fontWeight: 700, offset: 14 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

function Isi({ m, y, nyata }: { m: Model; y: number; nyata?: number }) {
  const dalam = y >= m.awal && y <= m.akhir;
  const p = y > m.akhir ? m.prediksi(y) : null;
  const estimasi = p ? p.nilai : dalam ? m.taksir(y) : null;
  return (
    <div className="max-w-72 rounded-lg bg-white px-4 py-3 text-sm text-tinta shadow-xl">
      <p className="font-extrabold">{y}{p && <span className="font-semibold text-redup">, prediksi model</span>}</p>
      <dl className="mt-1.5 grid grid-cols-[auto_auto] gap-x-5 gap-y-1 [&_dd]:text-right [&_dd]:font-bold [&_dd]:tabular-nums [&_dt]:text-redup">
        {nyata !== undefined && <><dt>Angka BPS</dt><dd>{rp(nyata, 2)}</dd></>}
        {estimasi !== null && <><dt>{p ? 'Prediksi' : 'Estimasi model'}</dt><dd>{rp(estimasi, 2)}</dd></>}
        {p && <><dt>Rentang 95%</dt><dd>{angka(p.bawah, 1)}–{angka(p.atas, 1)}</dd></>}
        {nyata !== undefined && estimasi !== null && <><dt>Model {estimasi >= nyata ? 'lebih tinggi' : 'lebih rendah'}</dt><dd>{pct(Math.abs(estimasi / nyata - 1) * 100)}</dd></>}
      </dl>
      {!dalam && !p && <p className="mt-1.5 text-xs text-redup">Di luar rentang analisis, tidak dipakai model.</p>}
      {p && nyata === undefined && <p className="mt-1.5 text-xs text-redup">Bukan angka resmi BPS.</p>}
    </div>
  );
}
