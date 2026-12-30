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
}

export function transformasi(
  tabel: TabelDinamis,
  varId: number,
  aturan: AturanAmbil,
  indikator: Indikator,
  domain: string,
  sumberId: string,
): HasilTransformasi {
  const masalah: string[] = [];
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
          if (/semester|triwulan|februari/i.test(label[2]!)) continue;

          const r = aturan.baris === 'kabkota' ? kodeWilayah(label[0]!) : domain;
          if (!r) continue;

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

          const d: Observasi['d'] = { ...aturan.tetap };
          for (const [dim, pola] of Object.entries(aturan.dimensi ?? {})) {
            const l = label.find((x) => pola.test(x))!;
            d[dim as keyof typeof d] = dim === 'umur' ? normalUmur(l, indikator.id) : dim === 'jk' ? (/^l/i.test(l) ? 'Laki-laki' : 'Perempuan') : judulKata(l);
          }

          const o: Observasi = { i: indikator.id, r, y, v: nilai, s: sumberId };
          if (Object.keys(d).length) o.d = d;
          if (aturan.bulan) o.p = `${aturan.bulan} ${y}`;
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
  };
}
