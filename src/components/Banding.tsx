import { GrafikBatang } from '../charts/GrafikBatang.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { insightBanding } from '../lib/insight.ts';
import { DEPOK, JABAR, type Gudang } from '../lib/gudang.ts';
import type { Observasi } from '../types/data.ts';
import { KartuGrafik } from './KartuGrafik.tsx';

/** Ambil nilai banyak wilayah pada SATU tahun yang sama, supaya sebanding. */
export function ambilBanding(g: Gudang, id: string, tahun: number | null, wilayah: string[]): Observasi[] {
  const pada = (y: number) => wilayah.flatMap((r) => g.pada(id, y, r) ?? []);
  if (tahun !== null) return pada(tahun);
  // Tahun terbaru yang memuat wilayah terbanyak, dengan syarat Depok ada.
  const calon = g.seri(id).map((o) => pada(o.y));
  return calon.reduce((m, x) => (x.length >= m.length ? x : m), [] as Observasi[]);
}

export function KartuBanding({ id, judul, deskripsi }: { id: string; judul: string; deskripsi: string }) {
  const g = useGudang();
  const [tahun] = useTahun();
  const i = g.indikator(id);
  const wilayah = Object.keys(g.data.wilayah).filter((r) => i.sifat === 'rasio' || r !== JABAR);
  const daftar = ambilBanding(g, id, tahun, wilayah).toSorted((a, b) => b.v - a.v);
  return (
    <KartuGrafik judul={judul} deskripsi={deskripsi} id={id} daftar={daftar} tahun={tahun} insight={daftar.length > 1 ? insightBanding(g, i, daftar, DEPOK) : undefined}>
      <GrafikBatang indikator={i} data={daftar.map((o) => ({ nama: g.wilayah(o.r), o, sorot: o.r === DEPOK }))} />
    </KartuGrafik>
  );
}
