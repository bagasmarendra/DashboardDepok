/** SEMENTARA: mencari deret tahunan Depok yang panjang untuk evaluasi metode statistik. Dihapus setelah riset selesai. */
import { BpsClient, BpsError } from './bps-client.ts';
const SEJARAH = ['100:102', '103:105', '106:108', '109:111', '112:114', '115:117', '118:120', '121:123', '124:126'];
const PROYEKSI = ['118:120', '121:123', '124:126', '127:129', '130:132', '133:135'];
const SEMUA = SEJARAH.slice(3);
const DAFTAR: [string, number, string[]][] = [
  ['3200', 101, ['114']], ['3276', 48, SEMUA], ['3276', 83, SEMUA], ['3276', 99, SEMUA], ['3276', 726, ['115:117', '121:123', '124:126']], ['3276', 710, ['112:114', '124:126']], ['3276', 93, ['124:126']],
];
const k = new BpsClient({ apiKey: process.env.BPS_API_KEY!.trim() });
for (const [dom, v, daftar] of DAFTAR)
  for (const th of daftar)
    try {
      const t = await k.data(dom, v, th);
      const baris: string[] = [];
      for (const r of t.vervar) {
        if (dom === '3200' && !/depok/i.test(r.label)) continue;
        for (const c of t.turvar) for (const y of t.tahun) for (const p of t.turtahun) {
          const x = t.datacontent[`${r.val}${v}${c.val}${y.val}${p.val}`];
          if (x !== undefined && x !== null && x !== '') baris.push([r.label, c.label, y.label, p.label, x].join('~'));
        }
      }
      console.log(`@@${JSON.stringify({ dom, v, th, judul: t.var?.[0]?.label, satuan: t.var?.[0]?.unit, catatan: t.var?.[0]?.note, ubah: t.last_update, baris })}`);
    } catch (e) {
      console.log(`@!${dom} ${v} ${th} ${(e as Error).message}`);
      if (e instanceof BpsError && e.jenis === 'kunci') process.exit(1);
    }
