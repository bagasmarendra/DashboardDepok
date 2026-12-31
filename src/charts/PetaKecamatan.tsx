import { Link } from 'react-router-dom';
import { pendek, teksNilai } from '../lib/format.ts';
import { RAMP } from '../lib/warna.ts';
import type { Indikator, Observasi } from '../types/data.ts';

/** Letak relatif (kolom, baris). Skematik: bukan batas administrasi. */
const LETAK: Record<string, [number, number]> = {
  Cinere: [2, 1], Limo: [2, 2], Beji: [3, 2], Cimanggis: [4, 2],
  Bojongsari: [1, 3], Sawangan: [2, 3], 'Pancoran Mas': [3, 3], Sukmajaya: [4, 3], Tapos: [5, 3],
  Cipayung: [3, 4], Cilodong: [4, 4],
};

export function PetaKecamatan({ indikator: i, data }: { indikator: Indikator; data: Observasi[] }) {
  const nilai = data.map((o) => o.v);
  const min = Math.min(...nilai);
  const maks = Math.max(...nilai);
  const kelas = (v: number) => Math.min(RAMP.length - 1, Math.floor(((v - min) / (maks - min || 1)) * RAMP.length));
  return (
    <div>
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        {data.map((o) => {
          const nama = o.d!.kecamatan!;
          const [k, b] = LETAK[nama] ?? [1, 1];
          const c = kelas(o.v);
          return (
            <div
              key={nama} tabIndex={0} title={`${nama}: ${teksNilai(i, o.v)}`}
              className={`flex aspect-square flex-col items-center justify-center rounded-lg p-1 text-center transition-transform hover:scale-105 ${c >= 3 ? 'text-white' : 'text-tinta'}`}
              style={{ gridColumn: k, gridRow: b, background: RAMP[c] }}
            >
              <span className="text-[10px] leading-tight font-semibold sm:text-xs">{nama}</span>
              <span className="text-xs font-extrabold sm:text-base">{pendek({ ...i, desimal: 0 }, o.v)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-redup">
        {pendek(i, min)}
        <span className="flex h-2.5 w-32 overflow-hidden rounded-full">{RAMP.map((w) => <span key={w} className="flex-1" style={{ background: w }} />)}</span>
        {pendek(i, maks)}
        <span className="ml-auto text-right">Susunan skematik. <Link to="/peta" className="font-semibold text-biru-tua underline underline-offset-2">Buka peta sebenarnya</Link></span>
      </div>
    </div>
  );
}
