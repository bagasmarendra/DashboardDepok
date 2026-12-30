import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { pendek, periode, teksNilai } from '../lib/format.ts';
import { BIRU, REDUP } from '../lib/warna.ts';
import type { Indikator, Observasi } from '../types/data.ts';
import { BarisTooltip, KotakTooltip } from './bagian.tsx';

export interface Batang {
  nama: string;
  o: Observasi;
  /** Batang yang ditonjolkan; bila tidak ada yang ditonjolkan semua batang berwarna sama. */
  sorot?: boolean;
  keterangan?: string;
}

/** Peringkat batang mendatar dengan nilai di ujungnya; selalu mulai dari nol. */
export function GrafikBatang({ indikator: i, data, onPilih, lebarLabel = 132 }: { indikator: Indikator; data: Batang[]; onPilih?: (b: Batang) => void; lebarLabel?: number }) {
  const adaSorot = data.some((d) => d.sorot);
  return (
    <div className="relative flex-1" style={{ minHeight: data.length * 42 + 12, maxHeight: data.length * 74 + 12 }} role="img" aria-label={`Diagram batang ${i.nama}. Angka lengkap ada di tabel.`}>
      <div className="absolute inset-0"><ResponsiveContainer>
        <BarChart data={data.map((d) => ({ ...d, v: d.o.v }))} layout="vertical" margin={{ top: 4, right: 74, bottom: 4, left: 0 }} barCategoryGap={0}>
          <XAxis type="number" hide domain={[(min: number) => Math.min(0, min), 'dataMax']} />
          <YAxis type="category" dataKey="nama" width={lebarLabel} tickLine={false} axisLine={{ stroke: '#b9c7d6' }} interval={0} tick={{ fontSize: 12.5, fill: '#12263f' }} />
          <Tooltip
            cursor={{ fill: '#edf5fd' }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as Batang | undefined;
              return active && d ? (
                <KotakTooltip judul={`${d.nama}, ${periode(d.o)}`}>
                  <BarisTooltip nilai={teksNilai(i, d.o.v)} />
                  {d.keterangan && <p className="text-redup">{d.keterangan}</p>}
                </KotakTooltip>
              ) : null;
            }}
          />
          <Bar dataKey="v" barSize={20} radius={[0, 4, 4, 0]} animationDuration={450} onClick={(_, k) => onPilih?.(data[k]!)} style={onPilih ? { cursor: 'pointer' } : undefined}>
            {data.map((d) => <Cell key={d.nama} fill={!adaSorot || d.sorot ? BIRU : REDUP} />)}
            <LabelList dataKey="v" position="right" formatter={(v) => pendek(i, Number(v))} style={{ fontSize: 12.5, fontWeight: 700, fill: '#12263f' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer></div>
    </div>
  );
}
