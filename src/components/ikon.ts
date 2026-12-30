import {
  Activity, Baby, Banknote, BookOpen, Briefcase, Building2, Factory, GraduationCap, HandCoins, HeartPulse, Hospital,
  House, Landmark, Layers, MapPin, Percent, PiggyBank, Scale, School, Stethoscope, TrendingUp, UserSearch, Users, Wallet,
  type LucideIcon,
} from 'lucide-react';

export const IKON: Record<string, LucideIcon> = {
  penduduk: Users, laju_penduduk: TrendingUp, kepadatan: MapPin, rasio_jk: Scale, penduduk_jk: Users, penduduk_umur: Baby,
  penduduk_kecamatan: House, kepadatan_kecamatan: MapPin, pdrb_adhb: Landmark, pdrb_adhk: Building2, lpe: TrendingUp,
  pdrb_kapita_adhk: Wallet, pdrb_sektor: Factory, inflasi: Percent, miskin_persen: HandCoins, miskin_jumlah: Users,
  garis_kemiskinan: Banknote, ipm: Layers, ipm_sp2010: Layers, uhh: HeartPulse, rls: BookOpen, hls: GraduationCap,
  pengeluaran: PiggyBank, aps: School, apm: School, apk: School, rls_jk: BookOpen, sekolah: School, guru: GraduationCap,
  murid: Users, rs_umum: Hospital, rs_khusus: Hospital, puskesmas: Stethoscope, nakes: Stethoscope, tpt: UserSearch,
  tpak: Briefcase, tpt_pemuda: UserSearch, angkatan_kerja: Users, bekerja: Briefcase, penganggur: UserSearch,
};
export const ikonUntuk = (id: string): LucideIcon => IKON[id] ?? Activity;
