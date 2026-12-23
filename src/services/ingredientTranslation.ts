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
