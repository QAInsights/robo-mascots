/** Rasterises same-origin SVG markup into a square canvas. */
export async function drawSvg(svg: string, size: number): Promise<CanvasRenderingContext2D> {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0, size, size);
        return context;
    } finally {
        URL.revokeObjectURL(url);
    }
}
