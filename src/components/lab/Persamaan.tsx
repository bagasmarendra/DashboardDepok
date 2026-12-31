import type { ReactNode } from 'react';
import { angka } from '../../lib/format.ts';
import { pakaiPatahan } from '../../lib/narasi.ts';
import { TAHUN_PATAH, type Model } from '../../lib/regresi.ts';

const MATEMATIKA = 'font-[Cambria_Math,STIX_Two_Math,Latin_Modern_Math,Cambria,Georgia,serif]';
const V = ({ children }: { children: ReactNode }) => <i className={`font-normal ${MATEMATIKA}`}>{children}</i>;

/** Persamaan yang dihasilkan model, dalam bentuk regresi dan bentuk yang bisa dicoba dengan kalkulator. */
export function Persamaan({ model: m }: { model: Model }) {
  const b = m.koef.map((k) => k.nilai);
  const suku = (v: number) => <>{v < 0 ? '− ' : '+ '}{angka(Math.abs(v), 4)}</>;
  const patah = pakaiPatahan(m);
  const fase = (dasar: number, laju: number, pangkat: string) => <>PDRB ≈ {angka(dasar, 1)} × {angka(1 + laju / 100, 4)}<sup>{pangkat}</sup></>;
  return (
    <section aria-label="Persamaan model" className="border-t border-navy-700 py-8">
      <h2 className="text-sm font-semibold text-langit">Persamaan yang dihasilkan</h2>
      <p id="persamaan" className="mt-3 font-[Cambria_Math,STIX_Two_Math,Latin_Modern_Math,Cambria,Georgia,serif] text-[1.35rem] leading-snug text-white sm:text-3xl">
        ln(<V>PDRB</V>) = {angka(b[0]!, 4)}{' '}
        <span className="whitespace-nowrap">{suku(b[1]!)} <V>t</V></span>{' '}
        {patah && <><span className="whitespace-nowrap">{suku(b[2]!)} <V>D</V></span>{' '}<span className="whitespace-nowrap">{suku(b[3]!)} <V>D</V> (<V>tahun</V> − {TAHUN_PATAH})</span></>}
      </p>
      <p className="mt-3 max-w-4xl text-sm leading-relaxed text-langit-100">
        PDRB dalam triliun rupiah dengan harga 2010, dan <V>t</V> = tahun − {m.awal}. {patah && <><V>D</V> bernilai 1 mulai {TAHUN_PATAH} dan 0 sebelumnya. </>}
        Memakai logaritma karena ekonomi tumbuh dalam persen, bukan dalam rupiah yang tetap.
      </p>
      <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-4 text-white">
        <div>
          <dt className="text-sm text-langit">{patah ? `Sebelum ${TAHUN_PATAH}, dengan kalkulator` : 'Dengan kalkulator'}</dt>
          <dd className="mt-1 text-lg font-bold tabular-nums">{fase(m.taksir(m.awal), m.laju.utama.nilai, `tahun − ${m.awal}`)}</dd>
        </div>
        {patah && (
          <div>
            <dt className="text-sm text-langit">Sejak {TAHUN_PATAH}, dengan kalkulator</dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{fase(m.taksir(TAHUN_PATAH), m.laju.sejak!.nilai, `tahun − ${TAHUN_PATAH}`)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
