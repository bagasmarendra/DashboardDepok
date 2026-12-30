import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { angka } from '../lib/format.ts';
import { JK, SUMBU } from '../lib/warna.ts';
import type { Observasi } from '../types/data.ts';
import { BarisTooltip, KotakTooltip, Legenda } from './bagian.tsx';

/** Piramida penduduk: laki-laki ke kiri, perempuan ke kanan, skala sama. */
export function Piramida({ data }: { data: Observasi[] }) {
  const umur = [...new Set(data.map((o) => o.d!.umur!))].sort((a, b) => parseInt(b) - parseInt(a));
  const cari = (u: string, jk: string) => data.find((o) => o.d!.umur === u && o.d!.jk === jk)?.v ?? 0;
  const baris = umur.map((u) => ({ u, l: -cari(u, 'Laki-laki'), p: cari(u, 'Perempuan') }));
  const maks = Math.ceil(Math.max(...data.map((o) => o.v)) / 25_000) * 25_000;
  return (
    <div>
      <Legenda item={[{ nama: 'Laki-laki', warna: JK['Laki-laki'] }, { nama: 'Perempuan', warna: JK.Perempuan }]} />
      <div style={{ height: umur.length * 25 + 40 }} role="img" aria-label="Piramida penduduk menurut kelompok umur dan jenis kelamin. Angka lengkap ada di tabel.">
        <ResponsiveContainer>
          <BarChart data={baris} layout="vertical" stackOffset="sign" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={3}>
            <XAxis type="number" domain={[-maks, maks]} ticks={[-maks, -maks / 2, 0, maks / 2, maks]} tick={SUMBU} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v ? `${angka(Math.abs(v) / 1000)} rb` : '0')} />
            <YAxis type="category" dataKey="u" width={52} tick={SUMBU} tickLine={false} axisLine={false} interval={0} />
            <Tooltip
              cursor={{ fill: '#edf5fd' }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as (typeof baris)[number] | undefined;
                return active && d ? (
                  <KotakTooltip judul={`Umur ${d.u} tahun`}>
                    <BarisTooltip warna={JK['Laki-laki']} nama="laki-laki" nilai={angka(-d.l)} />
                    <BarisTooltip warna={JK.Perempuan} nama="perempuan" nilai={angka(d.p)} />
                    <BarisTooltip nama="jumlah" nilai={angka(d.p - d.l)} />
                  </KotakTooltip>
                ) : null;
              }}
            />
            <Bar dataKey="l" stackId="a" fill={JK['Laki-laki']} radius={[0, 4, 4, 0]} animationDuration={450} />
            <Bar dataKey="p" stackId="a" fill={JK.Perempuan} radius={[0, 4, 4, 0]} animationDuration={450} />
            <ReferenceLine x={0} stroke="#fff" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
