const JSZip = require("jszip");
const { DeckChatError } = require("./deckChatPlan");
const { contrastRatio, MIN_CONTRAST_RATIO } = require("./deckDesign");
const { resolveOwnedDocumentUpload } = require("./documentUploads");
const { inferMimeType } = require("./documentParser");
const { downloadUploadBuffer } = require("./uploadStorage");
const { downloadGeneratedBlob, uploadGeneratedBlob } = require("./blobStorage");
const pptMaster = require("./pptMasterClient");

const resolveTemplateUpload = async (input) => {
  const upload = await resolveOwnedDocumentUpload(input);
  if (!upload) throw new DeckChatError("找不到可用的簡報範本，請重新上傳", "upload_not_found", 404);
  if (!/\.(pptx|potx)$/i.test(upload.original_file_name) || upload.content_type !== inferMimeType(upload.original_file_name)) {
    throw new DeckChatError("請使用 PPTX 或 POTX 簡報範本");
  }
  return upload;
};

const withTemplate = (snapshot, template) => {
  if (!template) return { ...snapshot, template: null };
  const withoutCatalog = ({ styleId: _style, layoutId: _layout, ...settings } = {}) => settings;
  return {
    ...snapshot, template,
    settings: withoutCatalog(snapshot.settings),
    lockedSettings: withoutCatalog(snapshot.lockedSettings),
  };
};

const templatePalette = (colors, background) => {
  const { lt1, lt2, dk1, dk2, accent1 } = colors;
  const dark = contrastRatio(lt1, background) > contrastRatio(dk1, background);
  const ink = dark ? lt1 : dk1;
  if (contrastRatio(ink, background) < MIN_CONTRAST_RATIO) throw new DeckChatError("範本的文字與底色對比不足");
  const surfaceColor = dark ? dk2 : lt2;
  const surface = surfaceColor && contrastRatio(ink, surfaceColor) >= MIN_CONTRAST_RATIO ? surfaceColor : background;
  const muted = dark ? lt2 : dk2;
  return {
    palette: {
      background, surface, ink,
      muted: muted && contrastRatio(muted, background) >= 3 && contrastRatio(muted, surface) >= 3 ? muted : ink,
      accent: accent1, accentSoft: surface,
    },
    chartPalette: [accent1, colors.accent2, colors.accent3, colors.accent4, colors.accent5].filter(Boolean),
  };
};

const prepareDeckTemplate = async ({ job, base, deckId }) => {
  const { template } = job.snapshot;
  const cached = base?.snapshot.template?.uploadId === template.uploadId && base.assets?.["template:pptx"];
  const buffer = cached ? await downloadGeneratedBlob({ blobName: cached })
    : await downloadUploadBuffer(await resolveTemplateUpload({
      uploadId: template.uploadId, tenantId: job.tenant_id, userId: job.user_id,
    }));
  try {
    const { colors, backgrounds } = await pptMaster.setDeckTemplate({ deckId, buffer, saved: Boolean(cached) });
    return Object.fromEntries(Object.entries(backgrounds).map(([role, background]) =>
      [role, templatePalette(colors, background)]));
  } catch (error) {
    if (error.status === 422 || error.status === 413) throw new DeckChatError(error.message);
    throw error;
  }
};

// The editable SVG stays in its original design system across version changes.
const templateColors = (source, themes) => Object.fromEntries(Object.entries(themes).map(([role, target]) => {
  const colors = {};
  const map = (from, to) => { if (from && to) colors[from.slice(1)] = to.slice(1); };
  source.chartPalette.forEach((color, i) => map(color, target.chartPalette[i]));
  for (const key of ["accentSoft", "surface", "muted", "accent", "ink", "background"]) {
    map(source.palette[key], target.palette[key]);
  }
  return [role, colors];
}));

const unpackTemplateExport = async ({ buffer, count, assetPrefix, staged, assets }) => {
  const zip = await JSZip.loadAsync(buffer);
  const save = async (key, file, contentType) => {
    const blobName = `decks/${assetPrefix}/${file}`;
    const bytes = await zip.file(file).async("nodebuffer");
    staged.add(blobName);
    await uploadGeneratedBlob({ blobName, buffer: bytes, contentType });
    assets[key] = blobName;
  };
  await save("template:pptx", "template.pptx", pptMaster.PPTX_CONTENT_TYPE);
  for (let i = 1; i <= count; i += 1) await save(`preview:${i}`, `preview-${i}.jpg`, "image/jpeg");
  return zip.file("presentation.pptx").async("nodebuffer");
};

module.exports = { resolveTemplateUpload, withTemplate, prepareDeckTemplate, templateColors, unpackTemplateExport };
