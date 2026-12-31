import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "motion/react";
import ImageLightbox from "@/components/common/ImageLightbox";

export default function MessageImage({ src, alt }) {
  const [open, setOpen] = useState(false);
  const [failedSrc, setFailedSrc] = useState(null);

  if (failedSrc === src) {
    return (
      <button type="button" onClick={() => setFailedSrc(null)}
        className="self-end rounded-lg px-2 py-1 text-xs text-destructive underline focus-visible:ring-2 focus-visible:ring-ring">
        {alt}載入失敗，點此重試
      </button>
    );
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={`放大查看${alt}`} onClick={() => setOpen(true)}
        className="w-fit min-w-0 max-w-[min(92%,16rem)] cursor-zoom-in self-end overflow-hidden rounded-xl bg-muted ring-1 ring-border press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)}
          className="block max-h-52 max-w-full object-contain" />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && <ImageLightbox src={src} alt={alt} onClose={() => setOpen(false)} />}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
