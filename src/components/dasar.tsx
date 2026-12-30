import type { ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, ExternalLink, SearchX } from 'lucide-react';
import { useDetail, useGudang, useTahun } from '../context/DataContext.tsx';
import { periode, tampil } from '../lib/format.ts';
import { perubahan, type Perubahan } from '../lib/insight.ts';
import type { Observasi } from '../types/data.ts';
import { ikonUntuk } from './ikon.ts';

export function JudulHalaman({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <div className="mb-7 max-w-3xl">
      <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight sm:text-4xl">{judul}</h1>
      <p className="mt-2.5 leading-relaxed text-redup sm:text-lg">{children}</p>
    </div>
  );
}

export function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold sm:text-2xl">{judul}</h2>
      {children}
    </section>
  );
}

export function TandaPerubahan({ p, sejak, terang }: { p: Perubahan; sejak: string; terang?: boolean }) {
  const Ikon = p.arah === 'naik' ? ArrowUp : p.arah === 'turun' ? ArrowDown : ArrowRight;
  const warna = terang ? 'text-langit-100' : p.makna === 'baik' ? 'text-baik' : p.makna === 'buruk' ? 'text-buruk' : 'text-redup';
  return (
    <p className={`flex items-start gap-1 text-[13px] leading-snug font-semibold ${warna}`}>
      <Ikon size={15} className="mt-px shrink-0" aria-hidden />
      <span>
        {p.teks[0]!.toUpperCase() + p.teks.slice(1)} dari {sejak}
        {p.makna !== 'netral' && !terang && <span className="font-medium"> ({p.makna === 'baik' ? 'membaik' : 'kurang baik'})</span>}
      </span>
    </p>
  );
}

/** Ajakan ke tahun yang memang punya data, alih-alih menampilkan kotak kosong. */
export function BelumTersedia({ id, tahun, ringkas }: { id: string; tahun: number | null; ringkas?: boolean }) {
  const g = useGudang();
  const [, atur] = useTahun();
  const i = g.indikator(id);
  const ada = g.tahunUntuk(id);
  const dekat = tahun === null ? undefined : ada.toSorted((a, b) => Math.abs(a - tahun) - Math.abs(b - tahun) || b - a)[0];
  return (
    <div className={ringkas ? '' : 'flex min-h-52 flex-1 flex-col items-center justify-center rounded-xl bg-langit-50 p-6 text-center'}>
      {!ringkas && <SearchX className="mb-2 text-redup" size={26} aria-hidden />}
      <p className={ringkas ? 'text-lg font-bold text-redup' : 'font-bold'}>{ada.length ? `Belum ada data ${tahun}` : 'Data belum tersedia'}</p>
      {dekat !== undefined ? (
        <button onClick={() => atur(dekat)} className="mt-1 text-sm font-semibold text-biru-tua underline underline-offset-2">
          Lihat data {dekat}
        </button>
      ) : (
        !ringkas && (
          <p className="mt-1 max-w-sm text-sm text-redup">
            Angka ini akan tampil setelah diambil dari API BPS.{' '}
            {i.tabel && (
              <a href={i.tabel} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-biru-tua underline underline-offset-2">
                Buka tabel resmi BPS <ExternalLink size={13} aria-hidden />
              </a>
            )}
          </p>
        )
      )}
    </div>
  );
}

export function Kpi({ id, tahun, r }: { id: string; tahun: number | null; r?: string }) {
  const g = useGudang();
  const { buka } = useDetail();
  const i = g.indikator(id);
  const o = g.pada(id, tahun, r);
  const Ikon = ikonUntuk(id);
  if (!o)
    return (
      <div className="kartu flex flex-col p-5">
        <p className="flex items-start gap-2 text-sm leading-snug font-semibold text-redup sm:min-h-10"><Ikon size={18} className="shrink-0" aria-hidden /> {i.nama}</p>
        <div className="mt-3"><BelumTersedia id={id} tahun={tahun} ringkas /></div>
      </div>
    );
  const t = tampil(i, o.v);
  const lalu = g.sebelum(o);
  return (
    <button onClick={() => buka(id)} className="kartu group flex flex-col p-5 text-left transition-colors hover:border-biru" aria-label={`${i.nama}: ${t.angka} ${t.satuan}, ${periode(o)}. Buka detail`}>
      <span className="flex items-start gap-2 text-sm leading-snug font-semibold text-redup sm:min-h-10">
        <Ikon size={18} className="shrink-0 text-biru" aria-hidden /> {i.nama}
      </span>
      <span className="mt-3 block text-[1.75rem] leading-none font-extrabold tracking-tight">{t.angka}</span>
      <span className="mt-1.5 block text-sm text-redup">{[t.satuan, periode(o)].filter(Boolean).join(', ')}</span>
      <span className="mt-auto block pt-4">
        {lalu ? <TandaPerubahan p={perubahan(i, lalu.v, o.v)} sejak={String(lalu.y)} /> : <span className="text-[13px] text-redup">Belum ada data pembanding</span>}
      </span>
    </button>
  );
}

export function GridKpi({ ids, tahun }: { ids: string[]; tahun: number | null }) {
  const kolom = ids.length === 5 ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5' : ids.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4';
  return (
    <div className={`grid gap-4 ${kolom}`}>
      {ids.map((id) => (
        <Kpi key={id} id={id} tahun={tahun} />
      ))}
    </div>
  );
}

export function TautanSumber({ daftar }: { daftar: Observasi[] }) {
  const g = useGudang();
  const s = [...new Map(daftar.map((o) => [o.s, g.sumber(o)])).values()];
  const tahun = (id: string) => daftar.find((o) => o.s === id)!.y;
  const label = s.map((x, k) => {
    if (s.filter((y) => y.penerbit === x.penerbit).length === 1) return x.penerbit;
    const ke = s.slice(0, k + 1).filter((y) => y.penerbit === x.penerbit && tahun(y.id) === tahun(x.id)).length;
    return `${x.penerbit} (${tahun(x.id)}${ke > 1 ? `, tabel ${ke}` : ''})`;
  });
  return (
    <>
      {s.map((x, k) => (
        <span key={x.id}>
          {k > 0 && ', '}
          <a href={x.url} target="_blank" rel="noreferrer" title={x.judul} className="font-semibold text-biru-tua underline decoration-garis underline-offset-2 hover:decoration-biru">
            {label[k]}
          </a>
        </span>
      ))}
    </>
  );
}
