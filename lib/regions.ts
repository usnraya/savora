// Cities and regencies (kabupaten) available in the prototype, grouped by province.
// Display only: the database checks the code against private.regions (migrations 20 and 28).
export const provinces: Record<string, string> = {
  '11': 'Aceh',
  '12': 'Sumatera Utara',
  '13': 'Sumatera Barat',
  '14': 'Riau',
  '15': 'Jambi',
  '16': 'Sumatera Selatan',
  '17': 'Bengkulu',
  '18': 'Lampung',
  '19': 'Kepulauan Bangka Belitung',
  '21': 'Kepulauan Riau',
  '31': 'DKI Jakarta',
  '32': 'Jawa Barat',
  '33': 'Jawa Tengah',
  '34': 'DI Yogyakarta',
  '35': 'Jawa Timur',
  '36': 'Banten',
  '51': 'Bali',
  '52': 'Nusa Tenggara Barat',
  '53': 'Nusa Tenggara Timur',
  '61': 'Kalimantan Barat',
  '62': 'Kalimantan Tengah',
  '63': 'Kalimantan Selatan',
  '64': 'Kalimantan Timur',
  '65': 'Kalimantan Utara',
  '71': 'Sulawesi Utara',
  '72': 'Sulawesi Tengah',
  '73': 'Sulawesi Selatan',
  '74': 'Sulawesi Tenggara',
  '75': 'Gorontalo',
  '76': 'Sulawesi Barat',
  '81': 'Maluku',
  '82': 'Maluku Utara',
  '91': 'Papua'
};

export const cities = [
  { code: '1171', name: 'Kota Banda Aceh', province: '11' },
  { code: '1275', name: 'Kota Medan', province: '12' },
  { code: '1371', name: 'Kota Padang', province: '13' },
  { code: '1471', name: 'Kota Pekanbaru', province: '14' },
  { code: '1571', name: 'Kota Jambi', province: '15' },
  { code: '1671', name: 'Kota Palembang', province: '16' },
  { code: '1771', name: 'Kota Bengkulu', province: '17' },
  { code: '1871', name: 'Kota Bandar Lampung', province: '18' },
  { code: '1971', name: 'Kota Pangkalpinang', province: '19' },
  { code: '2171', name: 'Kota Batam', province: '21' },
  { code: '2172', name: 'Kota Tanjungpinang', province: '21' },
  { code: '3171', name: 'Kota Jakarta Selatan', province: '31' },
  { code: '3172', name: 'Kota Jakarta Timur', province: '31' },
  { code: '3173', name: 'Kota Jakarta Pusat', province: '31' },
  { code: '3174', name: 'Kota Jakarta Barat', province: '31' },
  { code: '3175', name: 'Kota Jakarta Utara', province: '31' },
  { code: '3201', name: 'Kabupaten Bogor', province: '32' },
  { code: '3204', name: 'Kabupaten Bandung', province: '32' },
  { code: '3216', name: 'Kabupaten Bekasi', province: '32' },
  { code: '3271', name: 'Kota Bogor', province: '32' },
  { code: '3273', name: 'Kota Bandung', province: '32' },
  { code: '3275', name: 'Kota Bekasi', province: '32' },
  { code: '3276', name: 'Kota Depok', province: '32' },
  { code: '3372', name: 'Kota Surakarta', province: '33' },
  { code: '3374', name: 'Kota Semarang', province: '33' },
  { code: '3402', name: 'Kabupaten Bantul', province: '34' },
  { code: '3404', name: 'Kabupaten Sleman', province: '34' },
  { code: '3471', name: 'Kota Yogyakarta', province: '34' },
  { code: '3515', name: 'Kabupaten Sidoarjo', province: '35' },
  { code: '3573', name: 'Kota Malang', province: '35' },
  { code: '3578', name: 'Kota Surabaya', province: '35' },
  { code: '3603', name: 'Kabupaten Tangerang', province: '36' },
  { code: '3671', name: 'Kota Tangerang', province: '36' },
  { code: '3673', name: 'Kota Serang', province: '36' },
  { code: '3674', name: 'Kota Tangerang Selatan', province: '36' },
  { code: '5103', name: 'Kabupaten Badung', province: '51' },
  { code: '5171', name: 'Kota Denpasar', province: '51' },
  { code: '5271', name: 'Kota Mataram', province: '52' },
  { code: '5371', name: 'Kota Kupang', province: '53' },
  { code: '6171', name: 'Kota Pontianak', province: '61' },
  { code: '6271', name: 'Kota Palangka Raya', province: '62' },
  { code: '6371', name: 'Kota Banjarmasin', province: '63' },
  { code: '6471', name: 'Kota Balikpapan', province: '64' },
  { code: '6472', name: 'Kota Samarinda', province: '64' },
  { code: '6571', name: 'Kota Tarakan', province: '65' },
  { code: '7171', name: 'Kota Manado', province: '71' },
  { code: '7271', name: 'Kota Palu', province: '72' },
  { code: '7371', name: 'Kota Makassar', province: '73' },
  { code: '7471', name: 'Kota Kendari', province: '74' },
  { code: '7571', name: 'Kota Gorontalo', province: '75' },
  { code: '7604', name: 'Kabupaten Mamuju', province: '76' },
  { code: '8171', name: 'Kota Ambon', province: '81' },
  { code: '8271', name: 'Kota Ternate', province: '82' },
  { code: '9171', name: 'Kota Jayapura', province: '91' },
] as const;

export type CityCode = (typeof cities)[number]['code'];

// Grouped for a <select> with one <optgroup> per province, in province-code order.
export function citiesByProvince() {
  return Object.entries(provinces)
    .map(([code, name]) => ({ code, name, cities: cities.filter((c) => c.province === code) }))
    .filter((group) => group.cities.length > 0);
}

// Flat list for the searchable city field (name plus province).
export function cityOptions() {
  return citiesByProvince().flatMap((g) => g.cities.map((c) => ({ code: c.code, name: c.name, province: g.name })));
}
