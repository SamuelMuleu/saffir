const MAX_DIMENSION = 1600; // px no maior lado — de sobra pra tela, bem menor que uma foto de celular
const JPEG_QUALITY = 0.82;

/**
 * Redimensiona/comprime uma foto no navegador antes do upload, via canvas (sem
 * dependência nova). `imageOrientation: 'from-image'` é essencial aqui: sem isso,
 * fotos tiradas na vertical no celular (que carregam a rotação real só no EXIF)
 * saem deitadas depois de desenhadas no canvas.
 */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob) return file;

    const nameWithoutExtension = file.name.replace(/\.[^./\\]+$/, '');
    return new File([blob], `${nameWithoutExtension}.jpg`, { type: 'image/jpeg' });
  } catch (error) {
    console.error('Falha ao comprimir a imagem, enviando o arquivo original:', error);
    return file;
  }
}
