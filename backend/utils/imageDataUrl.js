const MAX_IMAGE_SIZE = 1024 * 1024;
const imageSignatures = {
  'image/jpeg': (data) => data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
  'image/png': (data) => data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (data) => data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP',
};

const parseImageDataUrl = (dataUrl) => {
  const match = typeof dataUrl === 'string'
    ? dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/)
    : null;

  if (!match) {
    throw new Error('Image must be a JPG, PNG, or WebP file.');
  }

  const [, contentType, encodedData] = match;
  const data = Buffer.from(encodedData, 'base64');

  if (data.toString('base64') !== encodedData || data.length > MAX_IMAGE_SIZE) {
    throw new Error('Image must be no larger than 1 MB.');
  }

  if (!imageSignatures[contentType](data)) {
    throw new Error('The selected file is not a valid image.');
  }

  return { contentType, data };
};

module.exports = { parseImageDataUrl };
