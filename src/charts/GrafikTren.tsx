import { Area, CartesianGrid, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { pendek, periode, skala, tampil, teksNilai } from '../lib/format.ts';
import { Gudang } from '../lib/gudang.ts';
import { GARIS, SUMBU, WARNA_WILAYAH } from '../lib/warna.ts';
import type { Indikator, Observasi } from '../types/data.ts';
import { BarisTooltip, KotakTooltip, Legenda } from './bagian.tsx';

export interface Deret {
  r: string;
  nama: string;
  data: Observasi[];
  /** Bila kosong, memakai warna tetap wilayahnya. */
  warna?: string;
}

interface Props {
  indikator: Indikator;
  seri: Deret[];
  tahunAktif?: number | null;
  onPilihTahun?: (t: number) => void;
  tinggi?: number;
}

/** Garis perkembangan antar tahun. Klik titik untuk memilih tahun. */
export function GrafikTren({ indikator: i, seri, tahunAktif = null, onPilihTahun, tinggi = 270 }: Props) {
  const terisi = seri.filter((s) => s.data.length);
  const tahun = [...new Set(terisi.flatMap((s) => s.data.map((o) => o.y)))].sort((a, b) => a - b);
  // Setiap potongan deret yang sebanding menjadi garis sendiri; garis tidak menyambung dua dasar perhitungan.
  const garis = terisi.flatMap((s) => Gudang.potong(s.data).map((data, k) => ({ s, data, kunci: `${s.r}_${k}` })));
  const baris = tahun.map((y) => ({ y, ...Object.fromEntries(garis.map((g) => [g.kunci, g.data.find((o) => o.y === y)?.v])) }));
  const sumbu = skala(i, terisi.flatMap((s) => s.data.map((o) => o.v)));
  const terputus = garis.length > terisi.length;
  const warna = (s: Deret) => s.warna ?? WARNA_WILAYAH[s.r]!;
  const tunggal = terisi.length === 1;
  const satuTitik = tahun.length === 1;

  // Satu tahun data bukan tren: tampilkan angkanya, bukan titik di bidang kosong.
  if (satuTitik)
    return (
      <dl className="flex flex-wrap items-end gap-x-10 gap-y-5 py-4">
        {terisi.map((s, k) => {
          const t = tampil(i, s.data[0]!.v);
          return (
            <div key={s.r}>
              <dt className="text-sm font-semibold text-redup">{s.nama}, {periode(s.data[0]!)}</dt>
              <dd className="mt-1.5">
                <span className={`${k ? 'text-3xl text-redup' : 'text-5xl'} leading-none font-extrabold tracking-tight`}>{t.angka}</span>
                {t.satuan && <span className="ml-2 text-redup">{t.satuan}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    );

  return (
    <div>
      {!tunggal && <Legenda bentuk="garis" item={terisi.map((s) => ({ nama: s.nama, warna: warna(s) }))} />}
      <div style={{ height: tinggi }} role="img" aria-label={`Grafik ${i.nama} ${tahun[0]}–${tahun.at(-1)}. Angka lengkap ada di tabel.`}>
        <ResponsiveContainer>
          <ComposedChart
            data={baris}
            margin={{ top: 24, right: 28, bottom: 4, left: 4 }}
            onClick={(e) => e.activeLabel !== undefined && onPilihTahun?.(Number(e.activeLabel))}
            style={onPilihTahun ? { cursor: 'pointer' } : undefined}
          >
            <CartesianGrid vertical={false} stroke={GARIS} />
            <XAxis dataKey="y" type="number" domain={['dataMin', 'dataMax']} ticks={tahun} tick={SUMBU} tickLine={false} axisLine={{ stroke: '#b9c7d6' }} padding={{ left: 30, right: 24 }} />
            <YAxis
              tick={SUMBU} tickLine={false} axisLine={false} width={66} ticks={sumbu.garis} domain={sumbu.domain} interval={0} tickFormatter={sumbu.teks}
            />
            <Tooltip
              cursor={{ stroke: '#8fa3b8', strokeWidth: 1 }}
              content={({ active, label }) =>
                active && (
                  <KotakTooltip judul={terisi.map((s) => s.data.find((o) => o.y === label)).find(Boolean)?.p ?? String(label)}>
                    {terisi.map((s) => {
                      const o = s.data.find((x) => x.y === label);
                      return <BarisTooltip key={s.r} warna={warna(s)} nama={s.nama} nilai={o ? teksNilai(i, o.v) : 'Belum tersedia'} />;
                    })}
                  </KotakTooltip>
                )
              }
            />
            {tahunAktif !== null && tahun.includes(tahunAktif) && <ReferenceLine x={tahunAktif} stroke="#52647a" strokeDasharray="6 4" strokeWidth={1.5} />}
            {tunggal && garis.map((g) => <Area key={g.kunci} dataKey={g.kunci} type="linear" stroke="none" fill={warna(g.s)} fillOpacity={0.1} connectNulls isAnimationActive={false} tooltipType="none" activeDot={false} />)}
            {garis.map(({ s, data, kunci }) => (
              <Line
                key={kunci} dataKey={kunci} name={s.nama} type="linear" stroke={warna(s)} strokeWidth={2} connectNulls animationDuration={450}
                dot={{ r: 4.5, fill: warna(s), stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
              >
                {tunggal && (
                  <LabelList
                    dataKey={kunci}
                    content={({ x, y, value, index }) => {
                      if (value == null || (index !== 0 && index !== baris.length - 1)) return null;
                      // Label ditaruh di bawah titik bila garisnya datang dari atas, supaya tidak tertimpa garis.
                      const k = data.findIndex((o) => o.y === baris[index]!.y);
                      const tetangga = data[k + (index === 0 ? 1 : -1)];
                      const diBawah = tetangga !== undefined && tetangga.v > Number(value);
                      return (
                        <text x={Number(x)} y={Number(y) + (diBawah ? 22 : -12)} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#12263f">
                          {pendek(i, Number(value))}
                        </text>
                      );
                    }}
                  />
                )}
              </Line>
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-redup">
        {sumbu.domain[0] !== 0 && 'Sumbu tegak tidak mulai dari nol agar perubahannya terlihat. '}
        {terputus && 'Garis terputus karena dasar perhitungan atau tabel BPS-nya berbeda.'}
      </p>
    </div>
  );
}
