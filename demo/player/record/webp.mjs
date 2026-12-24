/** PNG를 WebP로 바꾼다. 브라우저의 인코더를 써서 별도 프로그램이 필요 없다. */
const QUALITY = 0.86;

export async function createEncoder(browser) {
  const page = await (await browser.newContext()).newPage();
  return async (png) => {
    const base64 = await page.evaluate(async ([data, quality]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext('2d').drawImage(image, 0, 0);
      const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      });
    }, [png.toString('base64'), QUALITY]);
    return Buffer.from(base64, 'base64');
  };
}
