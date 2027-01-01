const { editGptImage, generateGptImage } = require("./gptImage");
const { fetchImageSource } = require("./blobStorage");

/**
 * Convert the configured Images v1 response into bytes for deck storage.
 * With `referenceImage` bytes the image is drawn from that reference.
 */
const renderImage = async ({ config, prompt, aspectRatio, quality, referenceImage }) => {
  const { imageUrl } = referenceImage
    ? await editGptImage({ config, imageBase64: referenceImage.toString("base64"), prompt, aspectRatio, quality })
    : await generateGptImage({ config, prompt, aspectRatio, quality });
  return fetchImageSource(imageUrl);
};

module.exports = { renderImage };
