import type { CacheApi, Indikator, Observasi, StatusApi, Sumber } from '../src/types/data.ts';
import { BpsError, type BpsClient, type InfoVariabel, type TabelDinamis } from './bps-client.ts';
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
  indikator: Pick<Indikator, 'id' | 'wajar' | 'sifat'>[],
  lama: CacheApi,
  sekarang: string,
  log: (s: string) => void = () => {},
  /** Tahun paling awal yang diminta ke BPS. */
  tahunAwal = TAHUN_AWAL,
): Promise<{ cache: CacheApi; katalog: Record<string, InfoVariabel[]> }> {
  const ind = new Map(indikator.map((i) => [i.id, i]));
  const masalah: StatusApi['masalah'] = [];
  const katalog: Record<string, InfoVariabel[]> = {};
  const gagalDomain = new Set<string>();
  const observasi = new Map<string, Observasi>();
  const ditahan = new Set<string>();
  const sumber: Record<string, Sumber> = {};
  let sukses = 0;

  const tahunIni = Number(sekarang.slice(0, 4));
  // ID periode BPS adalah tahun dikurangi 1900. BPS melayani paling banyak tiga tahun per permintaan.
  const RENTANG: string[] = [];
  for (let t = tahunAwal; t <= tahunIni; t += 3) RENTANG.push(`${t - 1900}:${Math.min(t + 2, tahunIni) - 1900}`);

  let rentangGagal = 0;
  /** Ambil seluruh tahun satu tabel; bila rentang tidak dilayani, ambil per tahun. */
  const ambilTabel = async (domain: string, varId: number): Promise<TabelDinamis[]> => {
    // Bila BPS dua kali berturut-turut menolak rentang, jangan dicoba lagi pada tabel lain.
    if (rentangGagal < 2)
      try {
        const hasil: TabelDinamis[] = [];
        for (const th of RENTANG) {
          const t = await klien.data(domain, varId, th).catch((e) => {
            if (e instanceof BpsError && e.jenis === 'kosong') return null;
            throw e;
          });
          if (t) hasil.push(t);
        }
        rentangGagal = 0;
        if (hasil.length) return hasil;
      } catch (e) {
        if (!(e instanceof BpsError) || !['ditolak', 'format'].includes(e.jenis)) throw e;
        rentangGagal++;
        log(`      rentang tahun tidak dilayani (${e.message}), diambil per tahun`);
      }
    const hasil: TabelDinamis[] = [];
    for (const p of await klien.periode(domain, varId)) {
      if (Number(String(p.th).slice(0, 4)) < tahunAwal) continue;
      try {
        hasil.push(await klien.data(domain, varId, Number(p.th_id)));
      } catch (e) {
        if (!(e instanceof BpsError && e.jenis === 'kosong')) throw e;
      }
    }
    return hasil;
  };

  /** Tabel dengan ID tercatat diterima hanya bila judulnya cocok; selain itu dicari lewat daftar variabel. */
  const cariTabel = async (s: SumberApi): Promise<{ varId: number; judul: string; tabel: TabelDinamis[] }> => {
    if (s.varId !== undefined) {
      const tabel = await ambilTabel(s.domain, s.varId).catch((e) => {
        if (e instanceof BpsError && e.jenis === 'kosong') return [];
        throw e;
      });
      const judul = rapikan(tabel[0]?.var?.[0]?.label);
      if (tabel.length && s.judul.test(judul)) return { varId: s.varId, judul, tabel };
      if (judul) log(`      var ${s.domain}/${s.varId} ternyata berjudul "${judul}"`);
    }
    if (gagalDomain.has(s.domain)) throw new BpsError('ditolak', `Daftar tabel domain ${s.domain} tidak bisa dibuka`);
    katalog[s.domain] ??= await klien.variabel(s.domain).catch((e) => {
      gagalDomain.add(s.domain);
      throw e;
    });
    const v = pilihVariabel(katalog[s.domain]!, s);
    const varId = Number(v.var_id);
    return { varId, judul: rapikan(v.title), tabel: await ambilTabel(s.domain, varId) };
  };

  for (const s of daftarSumber) {
    const nama = `${s.domain}/${s.varId ?? '?'} ${s.aturan.map((a) => a.indikator).join(', ')}`;
    try {
      const { varId, judul, tabel } = await cariTabel(s);
      const id = `api-${s.domain}-${varId}`;
      let dapat = 0;
      const daftar = (x: { label: string }[] = [], n = 14) => x.slice(0, n).map((i) => rapikan(i.label)).join(', ') + (x.length > n ? `, … (${x.length})` : '');
      const bentuk = tabel.map((t) => `baris: ${daftar(t.vervar)}; kolom: ${daftar(t.turvar)}; tahun: ${daftar(t.tahun)}; periode: ${daftar(t.turtahun)}; satuan: ${rapikan(t.var?.[0]?.unit)}`).at(-1);
      for (const t of tabel)
        for (const a of s.aturan) {
          const h = transformasi(t, varId, a, ind.get(a.indikator)!, s.domain, id);
          for (const o of h.ditahan) ditahan.add(kunciObs(o));
          for (const m of h.masalah) masalah.push({ sumber: nama, pesan: m });
          for (const o of h.observasi) {
            // Sumber yang ditulis lebih dulu di sources.ts diprioritaskan.
            const k = kunciObs(o);
            if (!observasi.has(k)) observasi.set(k, o);
            dapat++;
          }
        }
      const { nama: penerbit, situs } = NAMA_DOMAIN[s.domain]!;
      const diperbarui = tabel.map((t) => t.last_update ?? '').sort().at(-1);
      if (dapat)
        sumber[id] = {
          id, jenis: 'api', penerbit, diakses: sekarang, judul,
          url: `${situs}/id/statistics-table/2/${Buffer.from(`${varId}#2`).toString('base64')}/tabel.html`,
          ...(diperbarui ? { diperbarui } : {}),
        };
      if (dapat) sukses++;
      else masalah.push({ sumber: nama, pesan: `Tabel terbaca, tetapi tidak ada baris yang cocok dengan aturan di pipeline/sources.ts (${bentuk ?? 'tanpa data sejak ' + tahunAwal})` });
      log(`${dapat ? 'ok    ' : 'kosong'} ${nama}: ${dapat} nilai dari var ${varId} "${judul}"\n      ${bentuk ?? 'tanpa data'}`);
    } catch (e) {
      const pesan = (e as Error).message;
      masalah.push({ sumber: nama, pesan });
      log(`gagal  ${nama}: ${pesan}`);
      // Kunci salah atau kuota habis tidak akan membaik pada tabel berikutnya.
      if (e instanceof BpsError && (e.jenis === 'kunci' || e.jenis === 'batas')) break;
    }
  }

  // Tabel yang gagal kali ini tetap memakai hasil valid sebelumnya, bukan dikosongkan.
  for (const o of lama.observasi) {
    const k = kunciObs(o);
    if (!observasi.has(k) && !ditahan.has(k) && lama.sumber[o.s]) {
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
