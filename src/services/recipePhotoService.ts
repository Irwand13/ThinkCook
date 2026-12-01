import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

const PHOTOS_KEY = 'thinkcook:recipe-photos';

// Foto custom disimpan sebagai peta id resep -> URI file lokal, supaya foto
// yang sama tampil di daftar, favorit, dan detail.
type PhotoMap = Record<string, string>;

async function readMap(): Promise<PhotoMap> {
  try {
    const raw = await AsyncStorage.getItem(PHOTOS_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as PhotoMap;
  } catch {
    return {};
  }
}

async function writeMap(map: PhotoMap): Promise<void> {
  await AsyncStorage.setItem(PHOTOS_KEY, JSON.stringify(map));
}

// Salin foto ke documentDirectory supaya URI-nya tidak hilang saat cache
// dibersihkan (URI hasil kamera/galeri bersifat sementara). Kembalikan URI
// permanennya dan catat di peta.
export async function saveRecipePhoto(
  recipeId: number,
  sourceUri: string,
): Promise<string> {
  const folder = new Directory(Paths.document, 'recipe-photos');
  if (!folder.exists) {
    folder.create({ idempotent: true });
  }
  const target = new File(folder, `${recipeId}-${Date.now()}.jpg`);

  const map = await readMap();
  const oldUri = map[String(recipeId)];
  await new File(sourceUri).copy(target, { overwrite: true });
  if (oldUri && oldUri !== target.uri) {
    const oldFile = new File(oldUri);
    if (oldFile.exists) {
      oldFile.delete();
    }
  }
  map[String(recipeId)] = target.uri;
  await writeMap(map);
  return target.uri;
}

export async function getRecipePhotoUri(
  recipeId: number,
): Promise<string | null> {
  const map = await readMap();
  return map[String(recipeId)] ?? null;
}

export async function removeRecipePhoto(recipeId: number): Promise<void> {
  const map = await readMap();
  const oldUri = map[String(recipeId)];
  if (oldUri) {
    const oldFile = new File(oldUri);
    if (oldFile.exists) {
      oldFile.delete();
    }
  }
  delete map[String(recipeId)];
  await writeMap(map);
}
