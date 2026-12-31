import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

interface Props {
  tahun: number;
  tersedia: number[];
  rentang: [number, number];
  /** Tahun saat dasar perhitungan berubah, beserta alasannya. */
  putus: Record<number, string>;
  onPilih: (t: number) => void;
}

/** Penggeser waktu yang hanya berhenti di tahun yang benar-benar punya data. */
export function BilahWaktu({ tahun, tersedia, rentang: [awal, akhir], putus, onPilih }: Props) {
  const [putar, setPutar] = useState(false);
  const k = tersedia.indexOf(tahun);
  const semua = Array.from({ length: akhir - awal + 1 }, (_, n) => awal + n);
  const letak = (t: number) => `${((t - awal) / (akhir - awal)) * 100}%`;
  const bisaPutar = tersedia.length > 1;

  useEffect(() => {
    if (!putar) return;
    if (k >= tersedia.length - 1) return setPutar(false);
    // Tahun dengan perubahan dasar perhitungan ditahan lebih lama supaya catatannya sempat dibaca.
    const jam = setTimeout(() => onPilih(tersedia[k + 1]!), putus[tahun] ? 3200 : 1500);
    return () => clearTimeout(jam);
  }, [putar, k, tersedia, onPilih, putus, tahun]);

  const pilih = (t: number) => {
    setPutar(false);
    onPilih(t);
  };
  const mulai = () => {
    if (putar) return setPutar(false);
    if (k === tersedia.length - 1) onPilih(tersedia[0]!);
    setPutar(true);
  };
  const terdekat = (t: number) => tersedia.reduce((m, x) => (Math.abs(x - t) < Math.abs(m - t) ? x : m));
  const kosong = semua.filter((t) => !tersedia.includes(t) && t > tersedia[0]! && t < tersedia.at(-1)!);

  return (
    <section aria-label="Pilih tahun" className="border-t border-garis bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center gap-4 sm:gap-6">
        <button
          onClick={mulai} disabled={!bisaPutar} aria-label={putar ? 'Jeda' : 'Putar perubahan antar tahun'} title={bisaPutar ? undefined : 'Hanya ada satu tahun data'}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-biru text-white transition-colors hover:bg-biru-tua disabled:bg-garis disabled:text-redup"
        >
          {putar ? <Pause size={19} fill="currentColor" aria-hidden /> : <Play size={19} fill="currentColor" className="ml-0.5" aria-hidden />}
        </button>
        <output className="w-14 shrink-0 text-2xl font-extrabold tabular-nums sm:w-18 sm:text-3xl" aria-live="polite">{tahun}</output>
        <div className="relative min-w-0 flex-1 px-3">
          <div className="relative h-5">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded bg-garis" />
            {semua.map((t) => (
              <span key={t} aria-hidden className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${tersedia.includes(t) ? 'bg-biru' : 'border border-[#a3b4c6] bg-white'}`} style={{ left: letak(t) }} />
            ))}
            <span aria-hidden className="pointer-events-none absolute top-1/2 z-10 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-navy-900 shadow-[0_0_0_1.5px_var(--color-navy-900)] transition-[left] duration-300" style={{ left: letak(tahun) }} />
            <input
              type="range" min={awal} max={akhir} step={1} value={tahun} aria-label="Tahun data" aria-valuetext={String(tahun)}
              onChange={(e) => { const t = terdekat(Number(e.target.value)); if (t !== tahun) pilih(t); }}
              onKeyDown={(e) => {
                // Panah melompat ke tahun berikutnya yang ada datanya, bukan ke tahun kosong.
                const ke = { ArrowRight: k + 1, ArrowUp: k + 1, ArrowLeft: k - 1, ArrowDown: k - 1, Home: 0, End: tersedia.length - 1 }[e.key];
                if (ke === undefined) return;
                e.preventDefault();
                if (tersedia[ke] !== undefined) pilih(tersedia[ke]);
              }}
              className="geser-tahun absolute -inset-x-2.5 top-0 z-20 h-5 w-[calc(100%+1.25rem)]"
            />
          </div>
          <div className="relative mt-1 h-6">
            {semua.map((t) => {
              const ada = tersedia.includes(t);
              return (
                <button
                  key={t} disabled={!ada} onClick={() => pilih(t)} aria-pressed={t === tahun} title={ada ? `Lihat ${t}` : `Tidak ada data kecamatan ${t}`}
                  className={`absolute -translate-x-1/2 rounded px-0.5 py-1 text-[11px] leading-none tabular-nums sm:px-1.5 sm:text-xs ${t === tahun ? 'font-extrabold text-tinta' : ada ? 'font-semibold text-biru-tua hover:underline' : 'text-[#6f8195]'}`}
                  style={{ left: letak(t) }}
                >
                  <span className="sm:hidden">’{String(t).slice(2)}</span><span className="hidden sm:inline">{t}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="mt-1.5 text-[13px] leading-snug text-redup sm:min-h-[1.2rem]">
        {putus[tahun] ? <><strong className="text-tinta">Dasar perhitungan berubah.</strong> {putus[tahun]}</>
          : kosong.length ? `Data ${kosong.length > 2 && kosong.at(-1)! - kosong[0]! === kosong.length - 1 ? `${kosong[0]}–${kosong.at(-1)}` : kosong.join(', ')} tidak tersedia per kecamatan, jadi dilewati.`
          : `Tersedia ${tersedia.length > 2 ? `${tersedia[0]}–${tersedia.at(-1)}` : tersedia.join(' dan ')}. Titik kosong berarti tidak ada data.`}
      </p>
    </section>
  );
}
