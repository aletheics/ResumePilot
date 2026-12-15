/** 读取图片文件为压缩后的 data URL（用于简历免冠照，限制尺寸避免数据库过大） */
export async function compressPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('请选择图片文件（JPG / PNG / WebP）');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('照片不能超过 8MB，请压缩后再上传');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法解析这张图片'));
    img.src = dataUrl;
  });

  const maxWidth = 480;
  const maxHeight = 640;
  const ratio = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持图片处理');

  // 透明 PNG 填充白色背景，导出 JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.86);
}

/** 读取头像图片并裁剪成 256x256 的正方形 JPEG data URL（用于个人中心头像） */
export async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('请选择图片文件（JPG / PNG / WebP）');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('头像图片不能超过 8MB，请压缩后再上传');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法解析这张图片'));
    img.src = dataUrl;
  });

  const size = 256;
  const side = Math.min(image.width, image.height);
  const sx = Math.round((image.width - side) / 2);
  const sy = Math.round((image.height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持图片处理');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * 自动识别上传的原始照片是「圆形头像」还是「方形 / 证件照」：
 * - 宽高近似 1:1 且四角透明、中心不透明（透明圆形头像 PNG）→ circle
 * - 其余（含常规一寸/两寸免冠照、普通方形照片）→ square
 */
export async function detectUploadedPhotoShape(file: File): Promise<'circle' | 'square'> {
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(file);
    });
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('无法解析图片'));
      img.src = dataUrl;
    });
    if (!image.width || !image.height) return 'square';

    const ratio = Math.min(image.width, image.height) / Math.max(image.width, image.height);
    if (ratio < 0.92) return 'square';

    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'square';
    ctx.drawImage(image, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const alphaAt = (x: number, y: number) => data[(y * size + x) * 4 + 3] ?? 0;
    const corners = [
      alphaAt(1, 1),
      alphaAt(size - 2, 1),
      alphaAt(1, size - 2),
      alphaAt(size - 2, size - 2),
    ];
    const center = alphaAt(size >> 1, size >> 1);
    const edgeOpaque = alphaAt(size >> 1, 1) > 180 && alphaAt(size >> 1, size - 2) > 180;
    if (center > 180 && edgeOpaque && corners.every((alpha) => alpha < 32)) {
      return 'circle';
    }
    return 'square';
  } catch {
    return 'square';
  }
}
