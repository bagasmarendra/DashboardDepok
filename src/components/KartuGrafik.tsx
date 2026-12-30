import { useId, useState, type ReactNode } from 'react';
import { Download, Info, Lightbulb, Table2 } from 'lucide-react';
import { useDetail, useGudang } from '../context/DataContext.tsx';
import { rentang } from '../lib/format.ts';
import { unduhCsv } from '../lib/csv.ts';
import type { Observasi } from '../types/data.ts';
import { BelumTersedia, TautanSumber } from './dasar.tsx';
import { TabelData } from './TabelData.tsx';

interface Props {
  judul: string;
  deskripsi: string;
  /** Indikator utama: menentukan satuan, definisi, dan pesan saat kosong. */
  id: string;
  /** Persis data yang digambar; tabel, CSV, tahun, dan sumber mengikuti ini. */
  daftar: Observasi[];
  tahun: number | null;
  insight?: string | undefined;
  catatan?: string | undefined;
  className?: string;
  children: ReactNode;
}

export function KartuGrafik({ judul, deskripsi, id, daftar, tahun, insight, catatan, className = '', children }: Props) {
  const g = useGudang();
  const { buka } = useDetail();
  const [tabel, setTabel] = useState(false);
  const idTabel = useId();
  const i = g.indikator(id);
  const catatanData = [catatan ?? i.catatan, ...new Set(daftar.map((o) => o.n))].filter(Boolean);
  const kosong = daftar.length === 0;

  return (
    <article className={`kartu flex min-w-0 flex-col p-5 sm:p-6 ${className}`}>
      <h3 className="text-lg leading-snug font-bold">{judul}</h3>
      <p className="mt-1 text-sm leading-relaxed text-redup">{deskripsi}</p>
      <div className="mt-5 flex min-w-0 flex-1 flex-col justify-center">{kosong ? <BelumTersedia id={id} tahun={tahun} /> : children}</div>
      {!kosong && (
        <>
          {insight && (
            <p className="mt-5 flex gap-2.5 rounded-xl bg-langit-50 px-4 py-3 text-sm leading-relaxed">
              <Lightbulb size={18} className="mt-0.5 shrink-0 text-biru" aria-hidden />
              <span>{insight}</span>
            </p>
          )}
          {catatanData.length > 0 && <p className="mt-3 text-[13px] leading-relaxed text-redup">Catatan: {catatanData.join(' ')}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-garis pt-3">
            <p className="text-[13px] text-redup">
              Satuan: {i.satuan}. Data {rentang(daftar)}. Sumber: <TautanSumber daftar={daftar} />
            </p>
            <div className="tanpa-cetak -mx-2.5 flex flex-wrap">
              <button className="tombol" aria-expanded={tabel} aria-controls={idTabel} onClick={() => setTabel(!tabel)}>
                <Table2 size={15} aria-hidden /> {tabel ? 'Tutup tabel' : 'Lihat tabel'}
              </button>
              <button className="tombol" onClick={() => unduhCsv(g, daftar, `${id}_${rentang(daftar)}`)}>
                <Download size={15} aria-hidden /> Unduh CSV
              </button>
              <button className="tombol" onClick={() => buka(id)}>
                <Info size={15} aria-hidden /> Detail
              </button>
            </div>
          </div>
          <div id={idTabel} hidden={!tabel} className="mt-3">{tabel && <TabelData daftar={daftar} />}</div>
        </>
      )}
    </article>
  );
}
