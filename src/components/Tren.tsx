import { GrafikTren } from '../charts/GrafikTren.tsx';
import { useGudang, useTahun } from '../context/DataContext.tsx';
import { insightTren } from '../lib/insight.ts';
import { DEPOK, JABAR } from '../lib/gudang.ts';
import { KartuGrafik } from './KartuGrafik.tsx';

/** Kartu perkembangan satu indikator, bisa disertai garis Jawa Barat bila sebanding. */
export function KartuTren({ id, judul, deskripsi, jabar, className }: { id: string; judul: string; deskripsi: string; jabar?: boolean; className?: string }) {
  const g = useGudang();
  const [tahun, atur] = useTahun();
  const i = g.indikator(id);
  const depok = g.seri(id);
  // Provinsi hanya relevan pada tahun yang juga dimiliki Depok.
  const awal = depok[0]?.y ?? 0;
  const prov = jabar && i.sifat === 'rasio' ? g.seri(id, JABAR).filter((o) => o.y >= awal) : [];
  const seri = [{ r: DEPOK, nama: 'Kota Depok', data: depok }, ...(prov.length ? [{ r: JABAR, nama: 'Jawa Barat', data: prov }] : [])];
  const pilih = (t: number) => {
    if (g.daftarTahun().includes(t)) atur(t);
  };
  return (
    <KartuGrafik judul={judul} deskripsi={deskripsi} id={id} daftar={depok.length ? [...depok, ...prov] : []} tahun={tahun} insight={insightTren(i, depok)} className={className ?? ''}>
      <GrafikTren indikator={i} seri={seri} tahunAktif={tahun} onPilihTahun={pilih} />
    </KartuGrafik>
  );
}
