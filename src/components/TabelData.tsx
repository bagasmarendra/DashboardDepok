import { useGudang } from '../context/DataContext.tsx';
import { angka, periode } from '../lib/format.ts';
import type { Dimensi, Observasi } from '../types/data.ts';

const NAMA_DIM: Record<Dimensi, string> = { jk: 'Jenis kelamin', profesi: 'Profesi', umur: 'Kelompok umur', kecamatan: 'Kecamatan', sektor: 'Lapangan usaha', jenjang: 'Jenjang', status: 'Status', triwulan: 'Triwulan' };

/** Angka asli dari BPS, tanpa pembulatan tampilan. */
export function TabelData({ daftar }: { daftar: Observasi[] }) {
  const g = useGudang();
  const banyakInd = new Set(daftar.map((o) => o.i)).size > 1;
  const banyakWil = new Set(daftar.map((o) => o.r)).size > 1;
  const dims = [...new Set(daftar.flatMap((o) => Object.keys(o.d ?? {}) as Dimensi[]))];
  const th = 'px-3 py-2 text-left font-semibold whitespace-nowrap';
  return (
    <div className="max-h-96 overflow-auto rounded-xl border border-garis" tabIndex={0} role="region" aria-label="Tabel data">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-langit-50">
          <tr>
            {banyakInd && <th scope="col" className={th}>Indikator</th>}
            {banyakWil && <th scope="col" className={th}>Wilayah</th>}
            {dims.map((d) => <th scope="col" key={d} className={th}>{NAMA_DIM[d]}</th>)}
            <th scope="col" className={th}>Periode</th>
            <th scope="col" className={`${th} text-right`}>Nilai</th>
            <th scope="col" className={th}>Satuan</th>
            <th scope="col" className={th}>Sumber</th>
          </tr>
        </thead>
        <tbody>
          {daftar.map((o, k) => {
            const i = g.indikator(o.i);
            const s = g.sumber(o);
            return (
              <tr key={k} className="border-t border-garis">
                {banyakInd && <td className="px-3 py-2">{i.nama}</td>}
                {banyakWil && <td className="px-3 py-2">{g.wilayah(o.r)}</td>}
                {dims.map((d) => <td key={d} className="px-3 py-2">{o.d?.[d] ?? '–'}</td>)}
                <td className="px-3 py-2 whitespace-nowrap">{periode(o)}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{angka(o.v, i.desimal)}</td>
                <td className="px-3 py-2 whitespace-nowrap text-redup">{i.satuan}</td>
                <td className="px-3 py-2">
                  <a href={s.url} target="_blank" rel="noreferrer" title={s.judul} className="whitespace-nowrap text-biru-tua underline underline-offset-2">{s.penerbit}</a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
