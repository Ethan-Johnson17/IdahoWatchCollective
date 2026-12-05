import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type CleanPhoto = { uri: string; data: ArrayBuffer; width: number; height: number };

/**
 * Lets the member pick or take a photo, then re-encodes it as a JPEG.
 * Re-encoding drops all EXIF metadata, including GPS location and camera
 * details, before anything is uploaded.
 */
export async function pickPhoto(source: 'library' | 'camera' = 'library', maxSide = 2000): Promise<CleanPhoto | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false, allowsEditing: false };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Camera access is needed to take a photo.');
  }
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (result.canceled || !result.assets[0]) return null;
  return cleanPhoto(result.assets[0], maxSide);
}

export async function cleanPhoto(asset: { uri: string; width: number; height: number }, maxSide = 2000): Promise<CleanPhoto> {
  const ctx = ImageManipulator.manipulate(asset.uri);
  const scale = Math.min(1, maxSide / Math.max(asset.width || maxSide, asset.height || maxSide));
  if (scale < 1) ctx.resize({ width: Math.round(asset.width * scale) });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  const data = await (await fetch(saved.uri)).arrayBuffer();
  return { uri: saved.uri, data, width: saved.width, height: saved.height };
}
