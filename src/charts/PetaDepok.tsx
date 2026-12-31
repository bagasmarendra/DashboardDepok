import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { WARNA_KOSONG } from '../lib/spasial.ts';
import { WARNA_A, WARNA_B } from '../lib/warna.ts';
import type { PetaBatas } from '../types/spasial.ts';

export interface IsiWilayah {
  /** Nilai lengkap dengan satuan, atau keterangan bahwa datanya tidak ada. */
  teks: string;
  /** Nilai pendek untuk label di peta. */
  label?: string;
  warna?: string;
  gelap?: boolean;
}

interface Props {
  peta: PetaBatas;
  isi: Record<string, IsiWilayah>;
  /** Dua baris pertama tooltip: indikator dan tahun. */
  judul: string;
  keterangan: string;
  a: string | null;
  b: string | null;
  onPilih: (kode: string) => void;
  petaDasar: boolean;
  onPetaDasarGagal: () => void;
  /** Bertambah setiap kali tombol reset ditekan. */
  ulang: number;
  /** Roda tetikus memperbesar peta; dimatikan bila halaman perlu digulir. */
  roda: boolean;
}

const ATRIBUSI = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Kontributor OpenStreetMap</a>';
const elemen = (tag: string, kelas: string, teks: string) => {
  const e = document.createElement(tag);
  e.className = kelas;
  e.textContent = teks;
  return e;
};

/** Peta Leaflet dengan batas kecamatan asli. Leaflet dipakai langsung, tanpa pembungkus React. */
export function PetaDepok({ peta, isi, judul, keterangan, a, b, onPilih, petaDasar, onPetaDasarGagal, ulang, roda }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const refPeta = useRef<{ m: L.Map; lapis: Map<string, L.Polygon>; batas: L.LatLngBounds; label: L.LayerGroup; garis: L.LayerGroup; pas: () => void } | null>(null);
  // Penangan peristiwa Leaflet dipasang sekali, jadi selalu membaca properti terbaru dari sini.
  const kini = useRef({ isi, judul, keterangan, onPilih, a, b, onPetaDasarGagal });
  kini.current = { isi, judul, keterangan, onPilih, a, b, onPetaDasarGagal };

  useEffect(() => {
    const m = L.map(wadah.current!, { zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.5, minZoom: 10, maxZoom: 16, maxBoundsViscosity: 0.8, attributionControl: false });
    L.control.zoom({ position: 'topright', zoomInTitle: 'Perbesar peta', zoomOutTitle: 'Perkecil peta' }).addTo(m);
    L.control.attribution({ position: 'bottomright', prefix: '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>' }).addTo(m);

    const lapis = new Map<string, L.Polygon>();
    const geo = L.geoJSON(peta as unknown as GeoJSON.FeatureCollection, {
      attribution: `Batas: <a href="${peta.sumber.url}" target="_blank" rel="noreferrer">BIG</a>`,
      onEachFeature: (f, lap) => {
        const { kode, nama } = f.properties as { kode: string; nama: string };
        const p = lap as L.Polygon;
        lapis.set(kode, p);
        p.bindTooltip(() => {
          const k = kini.current;
          const kotak = elemen('div', '', '');
          kotak.append(elemen('strong', 'nama', nama), elemen('span', 'indikator', k.judul), elemen('span', 'nilai', k.isi[kode]?.teks ?? ''), elemen('span', 'ket', k.keterangan));
          return kotak;
        }, { sticky: true, direction: 'top', offset: [0, -8], className: 'tooltip-peta', opacity: 1 });
        p.on('mouseover', () => p.getElement()?.classList.add('disorot'));
        p.on('mouseout', () => p.getElement()?.classList.remove('disorot'));
        p.on('click', () => kini.current.onPilih(kode));
      },
    });
    // Posisi peta harus sudah diatur sebelum lapisan ditambahkan; sebelum itu elemen SVG-nya belum ada.
    const batas = geo.getBounds();
    const pas = () => void m.fitBounds(batas, { padding: [8, 8], animate: false });
    m.setMaxBounds(batas.pad(0.6));
    pas();
    geo.addTo(m);

    // Setiap kecamatan bisa dicapai dengan tombol Tab dan dipilih dengan Enter atau Spasi.
    for (const [kode, p] of lapis) {
      const e = p.getElement() as SVGElement;
      e.setAttribute('tabindex', '0');
      e.setAttribute('role', 'button');
      e.dataset.kode = kode;
      e.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        kini.current.onPilih(kode);
      });
      e.addEventListener('focus', () => e.matches(':focus-visible') && p.openTooltip(p.getBounds().getCenter()));
      e.addEventListener('blur', () => p.closeTooltip());
    }

    const sentuh = window.matchMedia('(pointer: coarse)').matches;
    // Di layar sentuh, satu jari menggulir halaman sampai peta diperbesar.
    const geser = () => {
      const boleh = !sentuh || m.getZoom() > m.getBoundsZoom(batas) + 0.3;
      if (boleh) m.dragging.enable();
      else m.dragging.disable();
      wadah.current?.classList.toggle('peta-kecil', wadah.current.clientWidth < 520 && m.getZoom() < 12);
    };
    m.on('zoomend resize', geser);
    geser();
    refPeta.current = { m, lapis, batas, label: L.layerGroup().addTo(m), garis: L.layerGroup().addTo(m), pas };

    let lebar = wadah.current!.clientWidth;
    const amati = new ResizeObserver(() => {
      m.invalidateSize({ animate: false });
      const baru = wadah.current?.clientWidth ?? lebar;
      if (Math.abs(baru - lebar) > 40) pas();
      lebar = baru;
      geser();
    });
    amati.observe(wadah.current!);
    return () => {
      amati.disconnect();
      m.remove();
      refPeta.current = null;
    };
  }, [peta]);

  useEffect(() => {
    if (roda) refPeta.current?.m.scrollWheelZoom.enable();
    else refPeta.current?.m.scrollWheelZoom.disable();
  }, [roda, peta]);

  useEffect(() => {
    const r = refPeta.current;
    if (!petaDasar || !r) return;
    let gagal = 0;
    const ubin = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: ATRIBUSI, className: 'ubin-pucat' });
    // Peta tetap lengkap tanpa ubin; bila server ubin menolak, latar dimatikan saja.
    ubin.on('tileerror', () => ++gagal === 6 && kini.current.onPetaDasarGagal());
    ubin.addTo(r.m);
    return () => void ubin.remove();
  }, [petaDasar, peta]);

  useEffect(() => {
    const r = refPeta.current;
    if (!r) return;
    r.label.clearLayers();
    for (const f of peta.features) {
      const { kode, nama, titik } = f.properties;
      const x = isi[kode];
      const p = r.lapis.get(kode)!;
      p.setStyle({ fillColor: x?.warna ?? WARNA_KOSONG, fillOpacity: x?.warna ? 0.86 : 0.72, color: '#ffffff', weight: 1.6, opacity: 1 });
      p.getElement()?.setAttribute('aria-label', `${nama}, ${judul}: ${x?.teks ?? 'tidak ada data'}. ${keterangan}`);
      const isiLabel = elemen('div', x?.gelap ? 'gelap' : 'terang', '');
      isiLabel.append(elemen('span', 'nama', nama));
      if (x?.label) isiLabel.append(elemen('span', 'nilai', x.label));
      L.marker(titik, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'label-kecamatan', html: isiLabel, iconSize: [0, 0] }) }).addTo(r.label);
    }
  }, [peta, isi, judul, keterangan]);

  useEffect(() => {
    const r = refPeta.current;
    if (!r) return;
    r.garis.clearLayers();
    for (const [kode, warna] of [[a, WARNA_A], [b, WARNA_B]] as const) {
      const p = kode && r.lapis.get(kode);
      if (!p) continue;
      for (const [w, tebal] of [['#ffffff', 7], [warna, 3.5]] as const) L.polygon(p.getLatLngs() as L.LatLng[][], { fill: false, color: w, weight: tebal, interactive: false, lineJoin: 'round' }).addTo(r.garis);
    }
    for (const [kode, p] of r.lapis) p.getElement()?.setAttribute('aria-pressed', String(kode === a || kode === b));
  }, [peta, a, b]);

  useEffect(() => {
    if (ulang) refPeta.current?.pas();
  }, [ulang]);

  return <div ref={wadah} className="absolute inset-0 isolate bg-[#e9eef4]" role="group" aria-label="Peta 11 kecamatan Kota Depok. Pilih kecamatan untuk melihat rinciannya. Angka yang sama tersedia pada daftar peringkat." />;
}
