import { useEffect, useRef } from 'react';
import { Download, ExternalLink, X } from 'lucide-react';
import { GrafikTren } from '../charts/GrafikTren.tsx';
import { useDetail, useGudang } from '../context/DataContext.tsx';
import { periode, tampil, tanggal } from '../lib/format.ts';
import { insightTren } from '../lib/insight.ts';
import { unduhCsv } from '../lib/csv.ts';
import { DEPOK } from '../lib/gudang.ts';
import { TabelData } from './TabelData.tsx';

function Isi({ id }: { id: string }) {
  const g = useGudang();
  const { tutup } = useDetail();
  const i = g.indikator(id);
  const semua = g.semua(id).toSorted((a, b) => Number(b.r === DEPOK) - Number(a.r === DEPOK) || b.y - a.y);
  const seri = g.seri(id);
  const z = seri.at(-1);
  const sumber = [...new Map(semua.map((o) => [o.s, g.sumber(o)])).values()];
  const catatan = [i.catatan, ...new Set(semua.map((o) => o.n))].filter(Boolean);
  return (
    <div className="p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl leading-tight font-extrabold">{i.nama}</h2>
          <p className="mt-1 text-sm text-redup">Istilah resmi: {i.resmi}</p>
        </div>
        <button onClick={tutup} aria-label="Tutup detail" className="-mt-1 -mr-2 rounded-lg p-2 hover:bg-langit-50"><X size={20} /></button>
      </div>
      <p className="mt-4 leading-relaxed">{i.definisi}</p>
      {catatan.length > 0 && <p className="mt-2 text-sm leading-relaxed text-redup">Catatan: {catatan.join(' ')}</p>}
      {z && (
        <p className="mt-5">
          <span className="text-4xl font-extrabold tracking-tight">{tampil(i, z.v).angka}</span>{' '}
          <span className="text-redup">{[tampil(i, z.v).satuan, `Kota Depok, ${periode(z)}`].filter(Boolean).join(', ')}</span>
        </p>
      )}
      {seri.length > 1 && (
        <div className="mt-4">
          <GrafikTren indikator={i} seri={[{ r: DEPOK, nama: 'Kota Depok', data: seri }]} tinggi={200} />
          <p className="mt-2 text-sm leading-relaxed">{insightTren(i, seri)}</p>
        </div>
      )}
      <div className="mt-6 mb-2 flex items-center justify-between">
        <h3 className="font-bold">Seluruh data yang tersedia</h3>
        {semua.length > 0 && <button className="tombol" onClick={() => unduhCsv(g, semua, id)}><Download size={15} aria-hidden /> Unduh CSV</button>}
      </div>
      {semua.length ? <TabelData daftar={semua} /> : <p className="text-sm text-redup">Data belum tersedia.</p>}
      <h3 className="mt-6 mb-2 font-bold">Sumber</h3>
      <ul className="space-y-2.5 text-sm">
        {sumber.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline underline-offset-2">{s.judul} <ExternalLink size={12} className="inline" aria-hidden /></a>
            <br />
            <span className="text-redup">
              {s.penerbit}. {s.jenis === 'api' ? 'Diambil dari API BPS' : 'Dikutip dari tabel resmi'} {tanggal(s.diakses)}
              {s.diperbarui && `, diperbarui BPS ${tanggal(s.diperbarui)}`}
            </span>
          </li>
        ))}
        {!sumber.length && i.tabel && <li><a href={i.tabel} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline">Buka tabel resmi BPS</a></li>}
      </ul>
    </div>
  );
}

export function DialogDetail() {
  const { aktif, tutup } = useDetail();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (aktif && !el.open) el.showModal();
    if (!aktif && el.open) el.close();
    el.scrollTop = 0;
  }, [aktif]);
  return (
    <dialog ref={ref} aria-label="Detail indikator" onClose={tutup} onClick={(e) => e.target === e.currentTarget && tutup()} className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-white text-tinta shadow-2xl">
      {aktif && <Isi id={aktif} />}
    </dialog>
  );
}
