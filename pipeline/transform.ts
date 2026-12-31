import { KECAMATAN, KODE_DEPOK } from '../src/lib/kecamatan.ts';
import type { Indikator, Observasi } from '../src/types/data.ts';
import type { TabelDinamis } from './bps-client.ts';
import type { AturanAmbil } from './sources.ts';

/** Nama persis wajib memakai "Kota": "Bogor" atau "Bekasi" saja bisa berarti kabupaten. */
const WILAYAH_LABEL: Record<string, string> = {
  'kota depok': '3276',
  'kota bogor': '3271',
  'kota bekasi': '3275',
  'kota bandung': '3273',
  'kota tangerang selatan': '3674',
  'jawa barat': '3200',
  'provinsi jawa barat': '3200',
};
const NAMA_TUNGGAL: Record<string, string> = { depok: '3276', 'tangerang selatan': '3674' };

export const rapikan = (s: unknown): string =>
  String(s ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function kodeWilayah(label: string): string | undefined {
  const l = rapikan(label).toLowerCase();
  return WILAYAH_LABEL[l] ?? NAMA_TUNGGAL[l];
}

/**
 * Kode kecamatan dari nomor baris tabel BPS (10 → 3276010). Nomor dan nama harus menunjuk wilayah yang sama;
 * bila tidak, barisnya ditolak karena beberapa tabel BPS memakai nomor urut sendiri.
 */
export function kodeKecamatan(baris: { val: number | string; label: string }): string | undefined {
  const nama = rapikan(baris.label).toLowerCase();
  if (Number(baris.val) === Number(KODE_DEPOK) && nama === 'kota depok') return KODE_DEPOK;
  const kode = `${KODE_DEPOK}${String(baris.val).padStart(3, '0')}`;
  return KECAMATAN.find((k) => k.kode === kode && k.nama.toLowerCase() === nama)?.kode;
}
const NAMA_KECAMATAN = new Set(KECAMATAN.map((k) => k.nama.toLowerCase()));

/** "0-4", "0 – 4 tahun", "75+" → bentuk baku. */
function normalUmur(label: string, indikator: string): string {
  const b = label.replace(/\s*(tahun|years?)\s*/i, '').replace(/\s*[-–]\s*/, '–').replace(/\s+\+/, '+').trim();
  const baku = /^\d+–$/.test(b) ? b.replace('–', '+') : b;
  return indikator === 'aps' ? `${baku} tahun` : baku;
}

const judulKata = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export interface HasilTransformasi {
  observasi: Observasi[];
  masalah: string[];
  /** Nilai BPS yang ditahan karena bertentangan dengan rinciannya sendiri. */
  ditahan: Observasi[];
}

export function transformasi(
  tabel: TabelDinamis,
  varId: number,
  aturan: AturanAmbil,
  indikator: Pick<Indikator, 'id' | 'wajar' | 'sifat'>,
  domain: string,
  sumberId: string,
): HasilTransformasi {
  const masalah: string[] = [];
  const ditahan: Observasi[] = [];
  const barisKecamatan = tabel.vervar.filter((v) => NAMA_KECAMATAN.has(rapikan(v.label).toLowerCase()));
  /** Bagian tidak mungkin melebihi keseluruhan: jumlah kecamatan di atas total kota berarti totalnya salah ketik. */
  const totalJanggal = (label: string, v: number, akhiran: string): number | undefined => {
    if (indikator.sifat !== 'jumlah' || !/^(kota depok|jumlah|total)$/i.test(label)) return undefined;
    const jumlah = barisKecamatan.reduce((n, b) => n + (Number(tabel.datacontent[`${b.val}${akhiran}`]) || 0), 0);
    return jumlah > v * 1.005 ? jumlah : undefined;
  };
  const satuan = rapikan(tabel.var?.[0]?.unit);
  const kali = aturan.skala?.find((s) => s.pola.test(satuan))?.kali ?? 1;
  const terkumpul = new Map<string, { o: Observasi; asal: string }>();
  const ganda = new Set<string>();

  for (const ver of tabel.vervar)
    for (const tur of tabel.turvar?.length ? tabel.turvar : [{ val: 0, label: '' }])
      for (const th of tabel.tahun)
        for (const tt of tabel.turtahun?.length ? tabel.turtahun : [{ val: 0, label: '' }]) {
          const mentah = tabel.datacontent[`${ver.val}${varId}${tur.val}${th.val}${tt.val}`];
          if (mentah === undefined || mentah === null || mentah === '') continue;
          const label = [ver.label, tur.label, tt.label].map(rapikan);
          if (aturan.barisPola && !aturan.barisPola.test(label[0]!)) continue;
          if (aturan.kolomPola && !aturan.kolomPola.test(label[1]!)) continue;
          if (aturan.wajib && !aturan.wajib.every((p) => label.some((l) => p.test(l)))) continue;
          if (aturan.tolak && label.some((l) => aturan.tolak!.test(l))) continue;
          const triwulan = /^triwulan\s+(I{1,3}|IV)$/i.exec(label[2]!)?.[1]?.toUpperCase();
          if (aturan.triwulan ? !triwulan : /semester|triwulan|februari/i.test(label[2]!)) continue;

          const r = aturan.baris === 'kabkota' ? kodeWilayah(label[0]!) : aturan.baris === 'kecamatan' ? kodeKecamatan(ver) : domain;
          if (!r) {
            if (aturan.baris === 'kecamatan' && NAMA_KECAMATAN.has(label[0]!.toLowerCase())) masalah.push(`${indikator.id}: baris "${label[0]}" bernomor ${ver.val}, tidak sesuai kode kecamatannya`);
            continue;
          }

          const y = Number(rapikan(th.label).slice(0, 4));
          const v = typeof mentah === 'number' ? mentah : Number(String(mentah).replace(',', '.'));
          if (!Number.isFinite(v) || !Number.isInteger(y)) continue;
          const [min, maks] = indikator.wajar;
          const wajar = (n: number) => n >= min && n <= maks;
          const nilai = aturan.satuanBisaKeliru && !wajar(v * kali) && wajar(v) ? v : Number((v * kali).toFixed(6));
          if (nilai < min || nilai > maks) {
            masalah.push(`${indikator.id} ${r} ${y}: nilai ${nilai} di luar rentang wajar (satuan BPS: "${satuan || 'kosong'}")`);
            continue;
          }

          const d: Observasi['d'] = { ...aturan.tetap, ...(aturan.triwulan && triwulan ? { triwulan } : {}) };
          for (const [dim, pola] of Object.entries(aturan.dimensi ?? {})) {
            const l = label.find((x) => pola.test(x))!;
            d[dim as keyof typeof d] = dim === 'umur' ? normalUmur(l, indikator.id) : dim === 'jk' ? (/^l/i.test(l) ? 'Laki-laki' : 'Perempuan') : judulKata(l);
          }

          const o: Observasi = { i: indikator.id, r, y, v: nilai, s: sumberId };
          if (Object.keys(d).length) o.d = d;
          if (aturan.bulan) o.p = `${aturan.bulan} ${y}`;
          const jumlah = totalJanggal(label[0]!, v, `${varId}${tur.val}${th.val}${tt.val}`);
          if (jumlah !== undefined) {
            ditahan.push(o);
            masalah.push(`${indikator.id} ${y}${label[1] ? ` ${label[1]}` : ''}: total kota di tabel BPS tertulis ${v}, padahal jumlah kecamatannya ${jumlah}. Total ini tidak ditampilkan`);
            continue;
          }
          const kunci = `${r}|${y}|${JSON.stringify(d)}`;
          const asal = label.join(' / ');
          const lama = terkumpul.get(kunci);
          if (lama && lama.o.v !== nilai) {
            ganda.add(kunci);
            masalah.push(`${indikator.id} ${r} ${y}: lebih dari satu sel cocok ("${lama.asal}" dan "${asal}"), tidak dipakai agar tidak salah pilih`);
          }
          terkumpul.set(kunci, { o, asal });
        }

  return {
    observasi: [...terkumpul].filter(([k]) => !ganda.has(k)).map(([, x]) => x.o),
    masalah: [...new Set(masalah)],
    ditahan,
  };
}
