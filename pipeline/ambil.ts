import type { CacheApi, Indikator, Observasi, StatusApi, Sumber } from '../src/types/data.ts';
import { BpsError, type BpsClient, type InfoVariabel } from './bps-client.ts';
import { kunciObs } from './gabung.ts';
import { NAMA_DOMAIN, type SumberApi } from './sources.ts';
import { rapikan, transformasi } from './transform.ts';

const TAHUN_AWAL = 2015;

/** Cari variabel: ID yang tercatat dulu (judul wajib cocok), lalu pencarian judul yang harus unik. */
export function pilihVariabel(daftar: InfoVariabel[], s: SumberApi): InfoVariabel {
  const tercatat = daftar.find((v) => Number(v.var_id) === s.varId);
  if (tercatat && s.judul.test(rapikan(tercatat.title))) return tercatat;
  const cocok = daftar.filter((v) => s.judul.test(rapikan(v.title)));
  if (cocok.length === 1) return cocok[0]!;
  const rinci = cocok.slice(0, 5).map((v) => `${v.var_id}: ${rapikan(v.title)}`).join('; ');
  throw new BpsError(
    'kosong',
    cocok.length ? `Ada ${cocok.length} tabel yang mirip, tentukan varId secara manual (${rinci})` : `Tidak ada tabel berjudul ${s.judul}`,
  );
}

export async function ambilSemua(
  klien: Pick<BpsClient, 'variabel' | 'periode' | 'data'>,
  daftarSumber: SumberApi[],
  indikator: Indikator[],
  lama: CacheApi,
  sekarang: string,
  log: (s: string) => void = () => {},
): Promise<{ cache: CacheApi; katalog: Record<string, InfoVariabel[]> }> {
  const ind = new Map(indikator.map((i) => [i.id, i]));
  const masalah: StatusApi['masalah'] = [];
  const katalog: Record<string, InfoVariabel[]> = {};
  const gagalDomain = new Set<string>();
  const observasi = new Map<string, Observasi>();
  const sumber: Record<string, Sumber> = {};
  let sukses = 0;

  for (const s of daftarSumber) {
    const nama = `${s.domain}/${s.varId ?? '?'} ${s.aturan.map((a) => a.indikator).join(', ')}`;
    if (gagalDomain.has(s.domain)) continue;
    try {
      katalog[s.domain] ??= await klien.variabel(s.domain).catch((e) => {
        gagalDomain.add(s.domain);
        throw e;
      });
      const v = pilihVariabel(katalog[s.domain]!, s);
      const varId = Number(v.var_id);
      const id = `api-${s.domain}-${varId}`;
      const periode = (await klien.periode(s.domain, varId)).filter((p) => Number(String(p.th).slice(0, 4)) >= TAHUN_AWAL);
      let dapat = 0;
      let contohLabel = '';
      for (const p of periode) {
        let t;
        try {
          t = await klien.data(s.domain, varId, Number(p.th_id));
        } catch (e) {
          if (e instanceof BpsError && e.jenis === 'kosong') continue;
          throw e;
        }
        const contoh = (x: { label: string }[] = []) => x.slice(0, 6).map((i) => rapikan(i.label)).join(', ');
        contohLabel = `baris: ${contoh(t.vervar)}; turunan: ${contoh(t.turvar)}; periode: ${contoh(t.turtahun)}`;
        for (const a of s.aturan) {
          const h = transformasi(t, varId, a, ind.get(a.indikator)!, s.domain, id);
          for (const m of h.masalah) masalah.push({ sumber: nama, pesan: m });
          for (const o of h.observasi) {
            // Sumber yang ditulis lebih dulu di sources.ts diprioritaskan.
            const k = kunciObs(o);
            if (!observasi.has(k)) observasi.set(k, o);
            dapat++;
          }
        }
        const { nama: penerbit, situs } = NAMA_DOMAIN[s.domain]!;
        sumber[id] = {
          id, jenis: 'api', penerbit, diakses: sekarang, judul: rapikan(v.title),
          url: `${situs}/id/statistics-table/2/${Buffer.from(`${varId}#2`).toString('base64')}/tabel.html`,
          ...(t.last_update ? { diperbarui: t.last_update } : {}),
        };
      }
      if (dapat) sukses++;
      else masalah.push({ sumber: nama, pesan: `Tabel terbaca, tetapi tidak ada baris yang cocok dengan aturan di pipeline/sources.ts (${contohLabel || 'tanpa periode sejak ' + TAHUN_AWAL})` });
      log(`${dapat ? 'ok   ' : 'kosong'} ${nama}: ${dapat} nilai`);
    } catch (e) {
      const pesan = (e as Error).message;
      masalah.push({ sumber: nama, pesan });
      log(`gagal ${nama}: ${pesan}`);
      if (e instanceof BpsError && e.jenis === 'kunci') break;
    }
  }

  // Tabel yang gagal kali ini tetap memakai hasil valid sebelumnya, bukan dikosongkan.
  for (const o of lama.observasi) {
    const k = kunciObs(o);
    if (!observasi.has(k) && lama.sumber[o.s]) {
      observasi.set(k, o);
      sumber[o.s] ??= lama.sumber[o.s]!;
    }
  }

  const status: CacheApi['status'] = {
    status: sukses === 0 ? 'gagal' : sukses === daftarSumber.length ? 'berhasil' : 'sebagian',
    percobaanTerakhir: sekarang,
    masalah,
  };
  const suksesTerakhir = sukses ? sekarang : lama.status.suksesTerakhir;
  if (suksesTerakhir) status.suksesTerakhir = suksesTerakhir;
  status.pesan = `${sukses} dari ${daftarSumber.length} tabel berhasil diambil`;
  return { cache: { status, sumber, observasi: [...observasi.values()] }, katalog };
}
