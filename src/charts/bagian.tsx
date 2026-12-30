import type { ReactNode } from 'react';

export function KotakTooltip({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <div className="max-w-64 rounded-lg border border-garis bg-white px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 text-xs font-semibold text-redup">{judul}</p>
      {children}
    </div>
  );
}

export function BarisTooltip({ warna, nama, nilai }: { warna?: string; nama?: string; nilai: string }) {
  return (
    <p className="flex items-baseline gap-2 whitespace-normal">
      {warna && <span className="inline-block h-0.5 w-3.5 shrink-0 self-center rounded" style={{ background: warna }} />}
      <span className="font-bold text-tinta">{nilai}</span>
      {nama && <span className="text-redup">{nama}</span>}
    </p>
  );
}

export function Legenda({ item, bentuk = 'kotak' }: { item: { nama: string; warna: string }[]; bentuk?: 'kotak' | 'garis' }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-redup">
      {item.map((x) => (
        <li key={x.nama} className="flex items-center gap-1.5">
          <span className={bentuk === 'garis' ? 'h-0.5 w-4 rounded' : 'size-2.5 rounded-[3px]'} style={{ background: x.warna }} />
          {x.nama}
        </li>
      ))}
    </ul>
  );
}
