/**
 * Klien WebAPI BPS (https://webapi.bps.go.id/v1/api).
 * Hanya dipakai di sisi build/GitHub Actions. Jangan pernah diimpor dari src/ supaya
 * kunci API tidak ikut terkirim ke browser.
 */

const BASE = 'https://webapi.bps.go.id/v1/api';

export interface Item {
  val: number | string;
  label: string;
}

/** Bentuk jawaban model=data (tabel dinamis). */
export interface TabelDinamis {
  status: string;
  'data-availability'?: string;
  message?: string;
  last_update?: string;
  var: { val: number; label: string; unit?: string; def?: string; note?: string }[];
  vervar: Item[];
  turvar: Item[];
  tahun: Item[];
  turtahun: Item[];
  labelvervar?: string;
  datacontent: Record<string, number | string>;
}

export interface InfoVariabel {
  var_id: number;
  title: string;
  sub_name?: string;
  unit?: string;
}

export class BpsError extends Error {
  readonly jenis: 'kunci' | 'jaringan' | 'ditolak' | 'kosong' | 'format';
  constructor(jenis: BpsError['jenis'], pesan: string) {
    super(pesan);
    this.jenis = jenis;
  }
}

export interface OpsiKlien {
  apiKey: string;
  fetchImpl?: typeof fetch;
  jedaMs?: number;
  percobaan?: number;
  timeoutMs?: number;
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class BpsClient {
  private readonly o: Required<OpsiKlien>;
  private antrean: Promise<unknown> = Promise.resolve();

  constructor(opsi: OpsiKlien) {
    this.o = { fetchImpl: fetch, jedaMs: 250, percobaan: 3, timeoutMs: 30_000, ...opsi };
  }

  /** Hapus kunci dari teks apa pun sebelum masuk log. */
  private samarkan(teks: string): string {
    return teks.split(this.o.apiKey).join('***');
  }

  /** Permintaan dijalankan berurutan dengan jeda, agar tidak membebani server BPS. */
  private get<T>(segmen: string): Promise<T> {
    const jalan = this.antrean.then(() => this.ambil<T>(segmen));
    this.antrean = jalan.catch(() => undefined).then(() => tunggu(this.o.jedaMs));
    return jalan;
  }

  private async ambil<T>(segmen: string): Promise<T> {
    const url = `${BASE}/${segmen}/key/${encodeURIComponent(this.o.apiKey)}/`;
    let terakhir: BpsError | undefined;
    for (let ke = 1; ke <= this.o.percobaan; ke++) {
      try {
        const res = await this.o.fetchImpl(url, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(this.o.timeoutMs),
        });
        const teks = await res.text();
        let isi: unknown;
        try {
          isi = JSON.parse(teks);
        } catch {
          // Halaman HTML berarti ditahan firewall/proteksi bot, bukan jawaban API.
          throw new BpsError(
            res.status === 403 || res.status === 429 ? 'ditolak' : 'format',
            `HTTP ${res.status}: jawaban bukan JSON (${segmen})`,
          );
        }
        const pesan = String((isi as { message?: unknown }).message ?? '');
        if ((isi as { status?: string }).status !== 'OK') {
          const soalKunci = res.status === 401 || /\bkey\b|token/i.test(pesan);
          throw new BpsError(soalKunci ? 'kunci' : 'ditolak', this.samarkan(`HTTP ${res.status}: ${pesan || 'status bukan OK'} (${segmen})`));
        }
        return isi as T;
      } catch (e) {
        terakhir = e instanceof BpsError ? e : new BpsError('jaringan', this.samarkan(`${(e as Error).message} (${segmen})`));
        // Kunci salah tidak akan membaik dengan mencoba lagi.
        if (terakhir.jenis === 'kunci') break;
        if (ke < this.o.percobaan) await tunggu(1000 * 2 ** (ke - 1));
      }
    }
    throw terakhir!;
  }

  /** Ambil semua halaman dari endpoint daftar. */
  private async daftar<T>(segmen: string): Promise<T[]> {
    const hasil: T[] = [];
    for (let hal = 1, jumlah = 1; hal <= jumlah; hal++) {
      const r = await this.get<{ data?: [{ pages?: number }, T[]] | '' }>(`${segmen}/page/${hal}`);
      if (!Array.isArray(r.data) || !Array.isArray(r.data[1])) break;
      hasil.push(...r.data[1]);
      jumlah = Math.min(Number(r.data[0]?.pages ?? 1), 200);
    }
    return hasil;
  }

  variabel(domain: string): Promise<InfoVariabel[]> {
    return this.daftar<InfoVariabel>(`list/model/var/lang/ind/domain/${domain}`);
  }

  periode(domain: string, varId: number): Promise<{ th_id: number; th: string }[]> {
    return this.daftar(`list/model/th/lang/ind/domain/${domain}/var/${varId}`);
  }

  async data(domain: string, varId: number, thId: number): Promise<TabelDinamis> {
    const r = await this.get<TabelDinamis>(`list/model/data/lang/ind/domain/${domain}/var/${varId}/th/${thId}`);
    if (r['data-availability'] && r['data-availability'] !== 'available') {
      throw new BpsError('kosong', `Data tidak tersedia (domain ${domain}, var ${varId}, th ${thId})`);
    }
    if (!r.datacontent || !Array.isArray(r.vervar)) {
      throw new BpsError('format', `Struktur jawaban tidak dikenal (domain ${domain}, var ${varId})`);
    }
    return r;
  }
}
