import { Building2, GraduationCap, HandHeart, HeartPulse, Users } from 'lucide-react';
import type { Gudang } from '../../lib/gudang.ts';
import type { DataSpasial, Lapisan } from '../../lib/spasial.ts';
import type { IndikatorKecamatan } from '../../types/spasial.ts';

type Kategori = IndikatorKecamatan['kategori'];
export const KATEGORI: { id: Kategori; nama: string; ikon: typeof Users }[] = [
  { id: 'demografi', nama: 'Demografi', ikon: Users },
  { id: 'pendidikan', nama: 'Pendidikan', ikon: GraduationCap },
  { id: 'kesehatan', nama: 'Kesehatan', ikon: HeartPulse },
  { id: 'ekonomi', nama: 'Ekonomi', ikon: Building2 },
  { id: 'sosial', nama: 'Sosial', ikon: HandHeart },
];

/** Indikator penting yang hanya diterbitkan BPS untuk kota. Ditawarkan supaya jelas bahwa datanya memang tidak ada per kecamatan. */
export const HANYA_KOTA: Record<string, { kategori: Kategori; halaman: string }> = {
  aps: { kategori: 'pendidikan', halaman: '/pendidikan' },
  rls: { kategori: 'pendidikan', halaman: '/pendidikan' },
  uhh: { kategori: 'kesehatan', halaman: '/kesehatan' },
  pdrb_adhb: { kategori: 'ekonomi', halaman: '/ekonomi' },
  tpt: { kategori: 'ekonomi', halaman: '/ketenagakerjaan' },
  miskin_persen: { kategori: 'sosial', halaman: '/sosial' },
  ipm: { kategori: 'sosial', halaman: '/sosial' },
};

interface Props {
  d: DataSpasial;
  g: Gudang;
  id: string;
  lapisan: Lapisan | null;
  onPilih: (l: Lapisan) => void;
}

const pilihan = 'h-10 min-w-0 rounded-lg border border-[#b9cadb] bg-white px-3 pr-8 text-sm font-bold text-tinta';

export function PemilihLapisan({ d, g, id, lapisan, onPilih }: Props) {
  const kategori = d.indikator(id)?.kategori ?? HANYA_KOTA[id]!.kategori;
  const isi = (k: Kategori) => d.pilihan().filter((i) => i.kategori === k);
  const kota = Object.keys(HANYA_KOTA).filter((x) => HANYA_KOTA[x]!.kategori === kategori);
  const i = lapisan && d.indikator(lapisan.id);
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <div role="group" aria-label="Kategori data" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 py-0.5">
        {KATEGORI.map(({ id: k, nama, ikon: Ikon }) => (
          <button
            key={k} aria-pressed={k === kategori} onClick={() => k !== kategori && onPilih({ id: isi(k)[0]!.id })}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${k === kategori ? 'bg-navy-900 text-white' : 'text-redup hover:bg-langit-50 hover:text-tinta'}`}
          >
            <Ikon size={16} aria-hidden /> {nama}
          </button>
        ))}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <select aria-label="Indikator" value={id} onChange={(e) => onPilih({ id: e.target.value, rinci: lapisan?.rinci, per: lapisan?.per ?? false })} className={`${pilihan} w-full sm:w-68`}>
          <optgroup label="Tersedia per kecamatan">{isi(kategori).map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</optgroup>
          {kota.length > 0 && <optgroup label="Hanya tingkat kota">{kota.map((x) => <option key={x} value={x}>{g.indikator(x).nama}</option>)}</optgroup>}
        </select>
        {i?.rincian && (
          <select aria-label={i.rincian.dimensi === 'jenjang' ? 'Jenjang sekolah' : 'Profesi'} value={lapisan!.rinci} onChange={(e) => onPilih({ ...lapisan!, rinci: e.target.value })} className={`${pilihan} max-w-52`}>
            {i.rincian.pilihan.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
        {i?.perPenduduk && (
          <div role="group" aria-label="Cara menghitung" className="flex h-10 rounded-lg border border-[#b9cadb] bg-white p-0.5 text-[13px] font-semibold">
            {([[false, 'Jumlah'], [true, 'Per 10.000 penduduk']] as const).map(([per, nama]) => (
              <button key={nama} aria-pressed={!!lapisan!.per === per} onClick={() => onPilih({ ...lapisan!, per })} className={`rounded-md px-2.5 whitespace-nowrap ${!!lapisan!.per === per ? 'bg-langit-100 text-navy-900' : 'text-redup hover:text-tinta'}`}>{nama}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
