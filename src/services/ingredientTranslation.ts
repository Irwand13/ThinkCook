const aliases: Record<string, string> = {
  ayam: 'chicken', 'daging ayam': 'chicken', 'ayam dada': 'chicken breast', 'dada ayam': 'chicken breast', 'ayam paha': 'chicken thighs',
  sapi: 'beef', 'daging sapi': 'beef', 'daging cincang': 'minced beef', 'daging giling': 'minced beef',
  kambing: 'lamb', 'ikan': 'fish', 'ikan tuna': 'tuna', 'ikan salmon': 'salmon', 'ikan teri': 'anchovy', 'udang': 'prawns', 'cumi': 'squid', 'sosis': 'sausages',
  telur: 'eggs', 'telur ayam': 'eggs', 'tahu': 'tofu', 'tempe': 'tempeh', 'tempeh': 'tempeh',
  nasi: 'rice', 'beras': 'rice', 'mi': 'noodles', 'mie': 'noodles', 'mi instan': 'noodles', 'mie instan': 'noodles', 'pasta': 'pasta', 'roti': 'bread', 'kentang': 'potatoes',
  bawang: 'onions', 'bawang merah': 'shallots', 'bawang putih': 'garlic', 'bawang bombai': 'onions', 'daun bawang': 'spring onions',
  cabai: 'chilli', 'cabe': 'chilli', 'cabai rawit': 'chilli', 'cabai merah': 'red chilli', 'tomat': 'tomatoes', 'wortel': 'carrots', 'kol': 'cabbage', 'kubis': 'cabbage',
  sawi: 'pak choi', 'sawi putih': 'chinese cabbage', 'bayam': 'spinach', 'kangkung': 'water spinach', 'buncis': 'green beans', 'brokoli': 'broccoli', 'jagung': 'sweetcorn', 'jamur': 'mushrooms', 'mentimun': 'cucumber', 'timun': 'cucumber', 'terong': 'aubergine', 'labu': 'pumpkin',
  santan: 'coconut milk', 'susu': 'milk', 'keju': 'cheese', 'mentega': 'butter', 'margarin': 'butter', 'minyak': 'oil', 'minyak goreng': 'oil',
  kecap: 'soy sauce', 'kecap manis': 'soy sauce', 'saus tiram': 'oyster sauce', 'saus tomat': 'tomato sauce', 'saus sambal': 'chilli sauce', 'tepung': 'flour', 'tepung terigu': 'flour', 'tepung maizena': 'cornstarch',
  gula: 'sugar', 'garam': 'salt', 'merica': 'pepper', 'lada': 'pepper', 'kaldu': 'stock', 'kaldu ayam': 'chicken stock', 'jahe': 'ginger', 'kunyit': 'turmeric', 'ketumbar': 'coriander', 'kemiri': 'candlenuts', 'serai': 'lemongrass', 'daun jeruk': 'kaffir lime leaves', 'daun salam': 'bay leaves',
  jeruk: 'lime', 'jeruk nipis': 'lime', 'lemon': 'lemon', 'alpukat': 'avocado', 'pisang': 'banana', 'apel': 'apple', 'nanas': 'pineapple', 'kelapa': 'coconut',
};

export function translateIngredient(input: string): string {
  const normalized = input.trim().toLocaleLowerCase('id-ID').replace(/\s+/g, ' ');
  return aliases[normalized] ?? normalized;
}

const categoryLabels: Record<string, string> = {
  Beef: 'Daging Sapi',
  Chicken: 'Ayam',
  Dessert: 'Makanan Penutup',
  Seafood: 'Makanan Laut',
  Vegetarian: 'Vegetarian',
  Vegan: 'Vegan',
  Pasta: 'Pasta',
  Breakfast: 'Sarapan',
  Side: 'Lauk Pendamping',
  Starter: 'Pembuka',
  Goat: 'Kambing',
  Lamb: 'Domba',
  Pork: 'Babi',
  Miscellaneous: 'Lainnya',
};

// label tampil saja, nilai kategori ke API tetap bahasa Inggris aslinya
export function categoryLabel(category: string): string {
  return categoryLabels[category] ?? category;
}

const dishAliases: Record<string, string> = {
  'ayam geprek': 'fried chicken',
  'ayam goreng': 'fried chicken',
  'ayam bakar': 'chicken',
  'ayam panggang': 'roast chicken',
  'nasi goreng': 'fried rice',
  'mie goreng': 'noodle',
  'sate ayam': 'skewer',
  'soto ayam': 'chicken soup',
  'sup ayam': 'chicken soup',
  'kari ayam': 'chicken curry',
  'telur dadar': 'omelette',
  'daging sapi': 'beef',
  'ikan bakar': 'fish',
  'udang goreng': 'prawn',
  'kue cokelat': 'chocolate cake',
  ayam: 'chicken',
  sapi: 'beef',
  kambing: 'lamb',
  domba: 'lamb',
  babi: 'pork',
  udang: 'prawn',
  ikan: 'fish',
  cumi: 'squid',
  kepiting: 'crab',
  nasi: 'rice',
  mie: 'noodle',
  mi: 'noodle',
  telur: 'egg',
  kentang: 'potato',
  cokelat: 'chocolate',
  coklat: 'chocolate',
  keju: 'cheese',
  sup: 'soup',
  soto: 'soup',
  kue: 'cake',
  salad: 'salad',
  kari: 'curry',
  rendang: 'rendang',
  sate: 'skewer',
  bakso: 'meatball',
  pasta: 'pasta',
  roti: 'bread',
  pisang: 'banana',
  jamur: 'mushroom',
  tahu: 'tofu',
  tempe: 'tofu',
  santan: 'coconut',
  kelapa: 'coconut',
  tomat: 'tomato',
  wortel: 'carrot',
  bayam: 'spinach',
  brokoli: 'broccoli',
  jagung: 'corn',
  apel: 'apple',
  lemon: 'lemon',
  daging: 'beef',
  goreng: 'fried',
  bakar: 'grilled',
  panggang: 'roast',
  rebus: 'boiled',
  kukus: 'steamed',
  pedas: 'spicy',
  manis: 'sweet',
  asam: 'sour',
};

// kata Indonesia diterjemahkan, yang tidak dikenal diteruskan apa adanya
export function translateSearchQuery(input: string): string {
  const normalized = input.trim().toLocaleLowerCase('id-ID').replace(/\s+/g, ' ');
  if (!normalized) return normalized;
  if (dishAliases[normalized]) return dishAliases[normalized];
  return normalized
    .split(' ')
    .map((word) => dishAliases[word] ?? word)
    .join(' ');
}
