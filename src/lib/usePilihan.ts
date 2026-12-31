import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Pilihan pengguna, disimpan di komponen lalu disalin ke alamat halaman. Router memperbarui alamat sedikit
 * terlambat, jadi alamat tidak dipakai langsung sebagai sumber: tekan tombol cepat-cepat akan ada yang hilang.
 */
export function usePilihan(halaman: string) {
  const [alamat, setAlamat] = useSearchParams();
  const [p, setP] = useState(alamat);
  useEffect(() => {
    if (p.toString() !== alamat.toString()) setAlamat(p, { replace: true });
    // Hanya bereaksi pada pilihan baru; alamat yang datang belakangan tidak boleh menimpanya.
  }, [p]);
  useEffect(() => {
    // Terpicu hanya bila pengguna sendiri mengubah alamat, bukan saat halaman ini menulisnya.
    const baca = () => {
      const [jalur, isi = ''] = location.hash.slice(1).split('?');
      if (jalur === halaman) setP(new URLSearchParams(isi));
    };
    addEventListener('hashchange', baca);
    return () => removeEventListener('hashchange', baca);
  }, [halaman]);
  const atur = useCallback((ubah: Record<string, string | null>) => setP((lama) => {
    const n = new URLSearchParams(lama);
    for (const [k, v] of Object.entries(ubah)) if (v === null) n.delete(k);
    else n.set(k, v);
    return n;
  }), []);
  return [p, atur] as const;
}
