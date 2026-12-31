import { ArrowLeftRight, Download, ExternalLink, Lightbulb, X } from 'lucide-react';
import { GrafikTren } from '../../charts/GrafikTren.tsx';
import { Legenda } from '../../charts/bagian.tsx';
import { unduhCsv } from '../../lib/csv.ts';
import { angka, tanggal, teksNilai } from '../../lib/format.ts';
import { Gudang } from '../../lib/gudang.ts';
import { KECAMATAN, KODE_DEPOK, namaKecamatan } from '../../lib/kecamatan.ts';
import { insightDua, insightKecamatan, insightPeta, insightRiwayat, nomorKelas, type DataSpasial, type Kelas, type Lapisan } from '../../lib/spasial.ts';
import { WARNA_A, WARNA_B } from '../../lib/warna.ts';
import type { Dataset } from '../../types/data.ts';
import { KATEGORI } from './PemilihLapisan.tsx';

interface Props {
  d: DataSpasial;
  /** null bila indikator yang dipilih hanya tersedia untuk kota. */
  lapisan: Lapisan | null;
  tahun: number;
  kelas: Kelas;
  a: string | null;
  b: string | null;
  memilihB: boolean;
  onPilih: (a: string | null, b?: string | null) => void;
  onMemilihB: (x: boolean) => void;
  onLapisan: (l: Lapisan) => void;
  onTahun: (t: number) => void;
}

const Judul = ({ children }: { children: string }) => <h3 className="mt-7 mb-3 text-base font-bold">{children}</h3>;

function Insight({ kalimat }: { kalimat: string[] }) {
  if (!kalimat.length) return null;
  return (
    <div className="mt-4 flex gap-2.5 rounded-xl bg-langit-50 px-4 py-3 text-sm leading-relaxed">
      <Lightbulb size={18} className="mt-0.5 shrink-0 text-biru" aria-hidden />
      <div>
        <h3 className="font-bold">Spatial Insight</h3>
        {kalimat.map((k) => <p key={k} className="mt-1">{k}</p>)}
        <p className="mt-2 text-[13px] text-redup">Dihitung langsung dari data. Perbedaan angka tidak menjelaskan penyebabnya.</p>
      </div>
    </div>
  );
}

/** Angka terbaru satu kecamatan untuk satu lapisan. */
const terbaru = (d: DataSpasial, l: Lapisan, r: string) => d.seri(l, r).at(-1);

function Profil({ d, r }: { d: DataSpasial; r: string }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-garis py-4">
      {['kec_penduduk', 'kec_kepadatan', 'kec_luas', 'kec_kelurahan'].map((id) => {
        const o = terbaru(d, { id }, r);
        const i = d.tampil({ id });
        return (
          <div key={id}>
            <dt className="text-[13px] text-redup">{i.nama}</dt>
            <dd className="font-bold">{o ? teksNilai(i, o.v).replace(' kelurahan', '') : 'Belum tersedia'}{o && <span className="ml-1.5 text-[13px] font-normal text-redup">{o.y}</span>}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function Peringkat({ d, l, tahun, kelas, a, onPilih }: { d: DataSpasial; l: Lapisan; tahun: number; kelas: Kelas; a: string | null; onPilih: (a: string) => void }) {
  const i = d.tampil(l);
  const n = d.pada(l, tahun);
  const min = Math.min(...n.map((o) => o.v), 0);
  const lebar = Math.max(...n.map((o) => o.v), 0) - min || 1;
  const kosong = KECAMATAN.filter((k) => !n.some((o) => o.r === k.kode));
  return (
    <ol className="space-y-0.5">
      {n.map((o) => (
        <li key={o.r}>
          <button onClick={() => onPilih(o.r)} aria-pressed={o.r === a} className={`grid w-full grid-cols-[1.4rem_6.3rem_1fr_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-langit-50 ${o.r === a ? 'bg-langit-100' : ''}`}>
            <span className="text-redup tabular-nums">{n.filter((x) => x.v > o.v).length + 1}</span>
            <span className="font-semibold">{namaKecamatan(o.r)}</span>
            <span className="relative h-3" aria-hidden><span className={`absolute inset-y-0 ${o.v < 0 ? 'rounded-l-[3px]' : 'rounded-r-[3px]'}`} style={{ left: `${((Math.min(o.v, 0) - min) / lebar) * 100}%`, width: `${(Math.abs(o.v) / lebar) * 100}%`, background: kelas.warna[nomorKelas(kelas, o.v)] }} /></span>
            <span className="text-right font-bold tabular-nums">{angka(o.v, i.desimal)}{i.satuan === '%' && '%'}</span>
          </button>
        </li>
      ))}
      {kosong.map((k) => (
        <li key={k.kode}>
          <button onClick={() => onPilih(k.kode)} aria-pressed={k.kode === a} className={`grid w-full grid-cols-[1.4rem_6.3rem_1fr] items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-langit-50 ${k.kode === a ? 'bg-langit-100' : ''}`}>
            <span className="text-redup">–</span><span className="font-semibold">{k.nama}</span><span className="text-right text-redup">Tidak ada isian</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Batang berpasangan; tiap indikator memakai skalanya sendiri karena satuannya berbeda. */
function BatangPasangan({ d, daftar, a, b }: { d: DataSpasial; daftar: { l: Lapisan; tahun: number }[]; a: string; b: string }) {
  return (
    <ul className="space-y-4">
      {daftar.map(({ l, tahun }) => {
        const i = d.tampil(l);
        const isi = [[a, WARNA_A], [b, WARNA_B]].map(([r, warna]) => ({ r: r!, warna: warna!, v: d.satu(l, r!, tahun)?.v }));
        const v = isi.flatMap((x) => x.v ?? []);
        const min = Math.min(0, ...v);
        const lebar = Math.max(0, ...v) - min || 1;
        return (
          <li key={`${l.id}${l.rinci}${l.per}`}>
            <p className="text-sm"><span className="font-semibold">{i.nama}</span> <span className="text-[13px] text-redup">{tahun}</span></p>
            {isi.map((x) => (
              <div key={x.r} className="mt-1 grid grid-cols-[1fr_auto] items-center gap-3">
                <span className="relative h-3.5" aria-hidden>
                  {x.v !== undefined && <span className="absolute inset-y-0 rounded-r-[3px]" style={{ left: `${((Math.min(x.v, 0) - min) / lebar) * 100}%`, width: `max(2px, ${(Math.abs(x.v) / lebar) * 100}%)`, background: x.warna }} />}
                </span>
                <span className="w-32 text-right text-[13px] tabular-nums"><span className="sr-only">{namaKecamatan(x.r)}: </span><span className="font-bold">{x.v === undefined ? 'Tidak ada isian' : teksNilai({ ...i, satuan: i.satuan.replace(' per 10.000 penduduk', '') }, x.v)}</span></span>
              </div>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

export function PanelWilayah({ d, lapisan: l, tahun, kelas, a, b, memilihB, onPilih, onMemilihB, onLapisan, onTahun }: Props) {
  const i = l && d.tampil(l);
  const nilaiA = l && a ? d.satu(l, a, tahun) : undefined;
  const kota = l ? d.satu(l, KODE_DEPOK, tahun) : undefined;
  const riwayat = l && a ? [{ r: a, nama: namaKecamatan(a), data: d.seri(l, a), warna: WARNA_A }, ...(b ? [{ r: b, nama: namaKecamatan(b), data: d.seri(l, b), warna: WARNA_B }] : [])] : [];
  const sumber = l ? [...new Set(d.pada(l, tahun).flatMap((o) => o.sumber))].map((s) => d.sumber(s)) : [];
  const catatan = l ? [i!.catatan, d.semua(l).find((o) => o.y === tahun && !o.putus)?.n].filter(Boolean) : [];

  /** Indikator lain pada tahun terbaru yang dimiliki kedua kecamatan. */
  const lain = a && b ? d.pilihan().map((x) => d.rapikan({ id: x.id, rinci: l?.rinci })).filter((x) => x.id !== l?.id).flatMap((x) => {
    const y = d.tahun(x).findLast((t) => d.satu(x, a, t) && d.satu(x, b, t));
    return y ? [{ l: x, tahun: y }] : [];
  }) : [];

  const unduh = () => {
    if (!l) return;
    const g = new Gudang({ ...d.data, indikator: [i!] } as unknown as Dataset);
    unduhCsv(g, d.semua(l), `kecamatan_${i!.nama}`);
  };

  return (
    <div className="p-5 sm:p-6">
      {a ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] text-redup">Kecamatan, kode BPS {a}</p>
              <h2 className="text-2xl font-extrabold tracking-tight">{namaKecamatan(a)}</h2>
            </div>
            <button onClick={() => onPilih(null)} aria-label={`Tutup rincian ${namaKecamatan(a)}`} className="-mt-1 -mr-2 rounded-lg p-2 text-redup hover:bg-langit-50 hover:text-tinta"><X size={20} /></button>
          </div>
          {!b && <Profil d={d} r={a} />}
        </>
      ) : (
        <>
          <p className="text-[13px] text-redup">11 kecamatan</p>
          <h2 className="text-2xl font-extrabold tracking-tight">Kota Depok</h2>
          {l && <p className="mt-1 text-sm text-redup">Klik kecamatan di peta atau di daftar untuk melihat rinciannya.</p>}
        </>
      )}

      {i && !b && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-redup">{i.nama}, {tahun}</p>
          <p className="mt-1 text-3xl leading-none font-extrabold tracking-tight">
            {a ? (nilaiA ? angka(nilaiA.v, i.desimal) + (i.satuan === '%' ? '%' : '') : 'Tidak ada isian') : kota ? angka(kota.v, i.desimal) + (i.satuan === '%' ? '%' : '') : 'Total kota tidak tersedia'}
            {(a ? nilaiA : kota) && i.satuan !== '%' && <span className="ml-2 text-base font-normal tracking-normal text-redup">{i.satuan}</span>}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-redup">{i.definisi}</p>
          {a && !nilaiA && <p className="mt-2 text-sm leading-relaxed">BPS tidak mengisi angka {namaKecamatan(a)} pada tabel ini untuk {tahun}. Dashboard tidak menggantinya dengan nol atau perkiraan.</p>}
        </div>
      )}

      {l && <Insight kalimat={a && b ? [insightDua(d, l, tahun, a, b)] : a ? insightKecamatan(d, l, tahun, a) : insightPeta(d, l, tahun)} />}

      {a && (
        <div className="mt-5">
          {b || memilihB ? (
            <div className="rounded-xl border border-garis p-4">
              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1 text-sm font-semibold">
                  Bandingkan {namaKecamatan(a)} dengan
                  <select value={b ?? ''} onChange={(e) => onPilih(a, e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-[#b9cadb] bg-white px-3 font-bold">
                    <option value="">Pilih kecamatan</option>
                    {KECAMATAN.filter((k) => k.kode !== a).map((k) => <option key={k.kode} value={k.kode}>{k.nama}</option>)}
                  </select>
                </label>
                <button onClick={() => { onMemilihB(false); onPilih(a, null); }} className="h-10 rounded-lg px-3 text-sm font-semibold text-biru-tua hover:bg-langit-50">Batal</button>
              </div>
              {!b && <p className="mt-2 text-[13px] text-redup">Atau klik kecamatan kedua langsung di peta.</p>}
            </div>
          ) : (
            <button onClick={() => onMemilihB(true)} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-biru font-semibold text-white hover:bg-biru-tua"><ArrowLeftRight size={17} aria-hidden /> Bandingkan dengan kecamatan lain</button>
          )}
        </div>
      )}

      {a && b && (
        <section>
          <Judul>Perbandingan</Judul>
          <Legenda item={[{ nama: namaKecamatan(a), warna: WARNA_A }, { nama: namaKecamatan(b), warna: WARNA_B }]} />
          {l && <BatangPasangan d={d} daftar={[{ l, tahun }]} a={a} b={b} />}
        </section>
      )}

      {l && a && riwayat.some((s) => s.data.length) && (
        <section>
          <Judul>Perkembangan dari tahun ke tahun</Judul>
          <GrafikTren key={`${l.id}${l.rinci}${l.per}${a}${b}`} indikator={{ ...i!, satuan: i!.satuan.replace(' per 10.000 penduduk', '') }} seri={riwayat} tahunAktif={tahun} onPilihTahun={onTahun} tinggi={220} />
          {!b && <p className="mt-2 text-sm leading-relaxed text-redup">{insightRiwayat(d, l, a)}</p>}
        </section>
      )}

      {a && b && (
        <section>
          <Judul>Indikator lain, tahun terbaru</Judul>
          <BatangPasangan d={d} daftar={lain} a={a} b={b} />
          <p className="mt-4 text-[13px] text-redup">Panjang batang hanya bisa dibandingkan di dalam indikator yang sama.</p>
        </section>
      )}

      {l && !b && (
        <section>
          <Judul>{`Urutan kecamatan, ${tahun}`}</Judul>
          <Peringkat d={d} l={l} tahun={tahun} kelas={kelas} a={a} onPilih={(k) => onPilih(k === a ? null : k)} />
        </section>
      )}

      {a && !b && (
        <section>
          <Judul>{`Semua data ${namaKecamatan(a)}`}</Judul>
          {KATEGORI.map((k) => (
            <div key={k.id} className="mt-3">
              <h4 className="text-[13px] font-semibold text-redup">{k.nama}</h4>
              <ul className="mt-1 divide-y divide-garis border-y border-garis">
                {d.pilihan().filter((x) => x.kategori === k.id).map((x) => {
                  const lx = d.rapikan({ id: x.id, rinci: l?.rinci });
                  const o = terbaru(d, lx, a);
                  const ix = d.tampil(lx);
                  return (
                    <li key={x.id}>
                      <button onClick={() => onLapisan(lx)} aria-current={x.id === l?.id} className={`flex w-full items-baseline justify-between gap-3 py-2 text-left text-sm hover:text-biru-tua ${x.id === l?.id ? 'font-bold' : ''}`}>
                        <span>{ix.nama}</span>
                        <span className="text-right whitespace-nowrap">{o ? <><span className="font-bold tabular-nums">{angka(o.v, ix.desimal)}{ix.satuan === '%' && '%'}</span> <span className="text-[13px] font-normal text-redup">{o.y}</span></> : <span className="text-redup">Tidak ada isian</span>}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <p className="mt-2 text-[13px] text-redup">Klik satu baris untuk melihatnya di peta.</p>
        </section>
      )}

      {!l && !a && (
        <section>
          <p className="mt-3 text-sm leading-relaxed text-redup">Indikator yang Anda pilih hanya ada untuk kota. Indikator berikut tersedia untuk setiap kecamatan:</p>
          {KATEGORI.map((k) => (
            <div key={k.id} className="mt-4">
              <h3 className="text-[13px] font-semibold text-redup">{k.nama}</h3>
              <ul className="mt-1 divide-y divide-garis border-y border-garis">
                {d.pilihan().filter((x) => x.kategori === k.id).map((x) => <li key={x.id}><button onClick={() => onLapisan({ id: x.id })} className="w-full py-2 text-left text-sm font-semibold text-biru-tua hover:underline">{x.nama}</button></li>)}
              </ul>
            </div>
          ))}
        </section>
      )}

      {l && (
        <section className="mt-7 border-t border-garis pt-4 text-[13px] leading-relaxed text-redup">
          <h3 className="font-bold text-tinta">Sumber angka</h3>
          <ul className="mt-1 space-y-2">
            {sumber.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline decoration-garis underline-offset-2 hover:decoration-biru">{s.judul} <ExternalLink size={12} className="inline" aria-hidden /></a>
                <span className="block">{s.penerbit}, tingkat kecamatan. {s.diperbarui && `Diperbarui BPS ${tanggal(s.diperbarui.slice(0, 10))}. `}Diambil {tanggal(s.diakses)}.</span>
              </li>
            ))}
          </ul>
          {catatan.map((c) => <p key={c} className="mt-2">Catatan: {c}</p>)}
          <button onClick={unduh} className="tombol mt-2 -ml-2.5"><Download size={15} aria-hidden /> Unduh CSV semua kecamatan</button>
        </section>
      )}
      <details className="mt-3 border-t border-garis pt-4 text-[13px] leading-relaxed text-redup">
        <summary className="font-bold text-tinta">Tentang batas wilayah dan warna peta</summary>
        <p className="mt-2">Garis batas berasal dari <a href={d.peta.sumber.url} target="_blank" rel="noreferrer" className="font-semibold text-biru-tua underline underline-offset-2">{d.peta.sumber.penerbit}</a>, edisi {d.peta.sumber.edisi}, lalu disederhanakan agar ringan. Peta memakai edisi yang sama untuk semua tahun. Sejak 2015 data BPS sudah memuat 11 kecamatan dengan 63 kelurahan, tetapi pergeseran kecil garis batas di antara tahun-tahun itu tidak bisa dipastikan.</p>
        <p className="mt-2">Batas dan angka statistik dihubungkan lewat kode wilayah, bukan nama. Peta ini tidak bisa dipakai sebagai rujukan hukum batas wilayah.</p>
        <p className="mt-2">Batas kelas warna dihitung dari semua tahun sekaligus (pembagian alami), sehingga warna yang sama berarti rentang nilai yang sama di setiap tahun.</p>
      </details>
    </div>
  );
}
