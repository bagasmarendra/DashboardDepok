/** SEMENTARA: menjajaki tabel kecamatan yang benar-benar terisi. Dihapus setelah riset selesai. */
import { BpsClient, BpsError } from './bps-client.ts';
const VAR = [30, 34, 56, 76, 71, 73, 104, 105, 120, 121, 122, 124, 125, 126, 127, 128, 129, 135, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 164, 165, 166, 167, 168, 169, 170, 171, 77, 176, 207, 333, 334, 335, 336, 337, 642, 252, 290, 241, 255, 265, 272, 273];
const k = new BpsClient({ apiKey: process.env.BPS_API_KEY!.trim() });
for (const v of VAR) {
  for (const th of ['115:117', '118:120', '121:123', '124:126']) {
    try {
      const t = await k.data('3276', v, th);
      console.log(`@@${JSON.stringify({ v, th, judul: t.var?.[0]?.label, satuan: t.var?.[0]?.unit, ubah: t.last_update, ver: t.vervar, tur: t.turvar, tahun: t.tahun, tt: t.turtahun, isi: t.datacontent })}`);
    } catch (e) {
      console.log(`@!${v} ${th} ${e instanceof BpsError ? e.jenis : ''} ${(e as Error).message}`);
      if (e instanceof BpsError && (e.jenis === 'kunci' || e.jenis === 'batas')) process.exit(1);
    }
  }
}
