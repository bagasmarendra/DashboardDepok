import { Component, type ReactNode } from 'react';

/** Bila satu halaman gagal (misalnya berkas lama setelah situs diperbarui), menu tetap bisa dipakai. */
export class BatasGalat extends Component<{ children: ReactNode }, { galat: boolean }> {
  override state = { galat: false };

  static getDerivedStateFromError() {
    return { galat: true };
  }

  override render() {
    if (!this.state.galat) return this.props.children;
    return (
      <div role="alert" className="kartu mx-auto mt-16 max-w-lg p-8 text-center">
        <h1 className="text-xl font-bold">Halaman ini gagal ditampilkan</h1>
        <p className="mt-2 text-redup">Situs mungkin baru saja diperbarui. Muat ulang untuk mengambil versi terbaru.</p>
        <button onClick={() => location.reload()} className="mt-5 rounded-lg bg-biru px-4 py-2.5 font-semibold text-white hover:bg-biru-tua">Muat ulang</button>
      </div>
    );
  }
}
