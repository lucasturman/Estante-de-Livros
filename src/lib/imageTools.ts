/**
 * Returns consistent inline CSS styling so cover zoom and pan match identically
 * across the editor preview, shelf grid cards, and book detail modal.
 */
export function getCoverImageStyle(
  scale?: number,
  posX?: number,
  posY?: number
): { objectPosition: string; transform?: string; transformOrigin: string } {
  const safeX = typeof posX === 'number' && Number.isFinite(posX) ? posX : 50;
  const safeY = typeof posY === 'number' && Number.isFinite(posY) ? posY : 50;
  const safeScale = typeof scale === 'number' && Number.isFinite(scale) ? scale : 1;
  const origin = `${safeX}% ${safeY}%`;

  return {
    objectPosition: origin,
    transformOrigin: origin,
    transform: safeScale !== 1 ? `scale(${safeScale})` : undefined,
  };
}

/**
 * Compresses an uploaded image file to a lightweight WebP data URL (max 900x1350)
 * while preserving original aspect ratio so the user can freely pan/zoom inside the 2:3 frame.
 */
export function compressUploadedCover(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado pelo navegador.'));
      img.onload = () => {
        const maxWidth = 900;
        const maxHeight = 1350;
        const ratio = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
        const width = Math.max(1, Math.round(img.naturalWidth * ratio));
        const height = Math.max(1, Math.round(img.naturalHeight * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const webp = canvas.toDataURL('image/webp', 0.86);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Renders the exact framed 2:3 cover (with current zoom & pan) into a downloadable 600x900 WebP file
 * ready to place inside public/capas/.
 */
export function downloadFramedCover(
  src: string,
  filenameSlug: string,
  scale = 1,
  posX = 50,
  posY = 50
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Não foi possível exportar a capa atual.'));
    img.onload = () => {
      const outW = 600;
      const outH = 900;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas indisponível neste navegador.'));
        return;
      }

      // Compute object-cover dimensions
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = outW / outH;
      let drawW: number;
      let drawH: number;
      if (imgAspect > boxAspect) {
        drawH = outH;
        drawW = outH * imgAspect;
      } else {
        drawW = outW;
        drawH = outW / imgAspect;
      }

      const fx = posX / 100;
      const fy = posY / 100;
      const baseLeft = (outW - drawW) * fx;
      const baseTop = (outH - drawH) * fy;

      ctx.fillStyle = '#EEEDE9';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      const originX = outW * fx;
      const originY = outH * fy;
      ctx.translate(originX, originY);
      ctx.scale(scale, scale);
      ctx.translate(-originX, -originY);
      ctx.drawImage(img, baseLeft, baseTop, drawW, drawH);
      ctx.restore();

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Erro ao gerar imagem da capa.'));
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${filenameSlug || 'capa'}.webp`;
          a.click();
          URL.revokeObjectURL(url);
          resolve();
        },
        'image/webp',
        0.88
      );
    };
    img.src = src;
  });
}
