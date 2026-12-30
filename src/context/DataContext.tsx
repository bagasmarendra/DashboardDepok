import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Gudang } from '../lib/gudang.ts';
import { muatDataset } from '../services/dataset.ts';

type Keadaan = { status: 'memuat' } | { status: 'gagal'; pesan: string } | { status: 'siap'; gudang: Gudang };

const Konteks = createContext<{ keadaan: Keadaan; muatUlang: () => void } | null>(null);
const KonteksDetail = createContext<{ aktif: string | null; buka: (id: string) => void; tutup: () => void } | null>(null);

export function PenyediaData({ children }: { children: ReactNode }) {
  const [keadaan, setKeadaan] = useState<Keadaan>({ status: 'memuat' });
  const [aktif, setAktif] = useState<string | null>(null);

  const muat = useCallback((paksa: boolean) => {
    setKeadaan((k) => (k.status === 'siap' ? k : { status: 'memuat' }));
    muatDataset(paksa).then(
      (d) => setKeadaan({ status: 'siap', gudang: new Gudang(d) }),
      (e: Error) => setKeadaan({ status: 'gagal', pesan: e.message }),
    );
  }, []);
  useEffect(() => {
    muat(false);
  }, [muat]);

  const nilai = useMemo(() => ({ keadaan, muatUlang: () => muat(true) }), [keadaan, muat]);
  const detail = useMemo(() => ({ aktif, buka: setAktif, tutup: () => setAktif(null) }), [aktif]);
  return (
    <Konteks.Provider value={nilai}>
      <KonteksDetail.Provider value={detail}>{children}</KonteksDetail.Provider>
    </Konteks.Provider>
  );
}

export function useKeadaanData() {
  const k = useContext(Konteks);
  if (!k) throw new Error('PenyediaData belum dipasang');
  return k;
}

/** Hanya dipakai di bawah batas "siap" pada Tata Letak. */
export function useGudang(): Gudang {
  const { keadaan } = useKeadaanData();
  if (keadaan.status !== 'siap') throw new Error('Data belum siap');
  return keadaan.gudang;
}

export function useDetail() {
  return useContext(KonteksDetail)!;
}

/** Filter tahun disimpan di URL agar tampilan bisa dibagikan. null = data terbaru tiap indikator. */
export function useTahun(): [number | null, (t: number | null) => void] {
  const [p, setP] = useSearchParams();
  const g = useGudang();
  const t = Number(p.get('tahun'));
  const tahun = g.daftarTahun().includes(t) ? t : null;
  const atur = useCallback(
    (baru: number | null) =>
      setP(
        (lama) => {
          const n = new URLSearchParams(lama);
          if (baru === null) n.delete('tahun');
          else n.set('tahun', String(baru));
          return n;
        },
        { replace: true },
      ),
    [setP],
  );
  return [tahun, atur];
}
