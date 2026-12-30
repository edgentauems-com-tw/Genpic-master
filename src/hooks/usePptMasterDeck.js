import { useEffect, useRef, useState } from "react";
import { downloadDeckJobPptx, getDeckJob, getDeckSlidePreview, waitForDeckJob } from "../services/aiService";

export default function usePptMasterDeck({ jobId, tracking, preview = true }) {
  const [snapshot, setSnapshot] = useState(null);
  const [previews, setPreviews] = useState({});
  const [error, setError] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const cache = useRef({});
  const job = snapshot?.jobId === jobId ? snapshot : null;
  const slideKey = preview && job?.slides?.length ? JSON.stringify(job.slides) : "";

  useEffect(() => {
    if (!jobId) return undefined;
    const controller = new AbortController();
    let timer;
    const read = async () => {
      try {
        const next = tracking
          ? await waitForDeckJob({ jobId, signal: controller.signal, pollIntervalMs: 2000, onProgress: (value) => {
            if (!controller.signal.aborted) { setSnapshot(value); setError(null); }
          } })
          : await getDeckJob({ jobId, signal: controller.signal });
        if (controller.signal.aborted) return;
        setSnapshot(next);
        setError(null);
      } catch (failure) {
        if (controller.signal.aborted) return;
        setError(failure.message);
        if (tracking && !failure.jobFailed && failure.status !== 404) timer = setTimeout(read, 2000);
      }
    };
    void read();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [jobId, tracking]);

  useEffect(() => {
    const entries = {};
    cache.current = entries;
    return () => {
      for (const { url, previousUrl } of Object.values(entries)) {
        URL.revokeObjectURL(url);
        if (previousUrl) URL.revokeObjectURL(previousUrl);
      }
    };
  }, [jobId]);

  useEffect(() => {
    if (!jobId || !slideKey) return undefined;
    const controller = new AbortController();
    const entries = cache.current;
    const timers = new Map();
    const load = ({ slideId, slideNumber, revision, title }) => {
      const key = slideId || slideNumber;
      const old = entries[key];
      if (old?.revision === revision) return;
      getDeckSlidePreview({ jobId, slideNumber, signal: controller.signal })
        .then((blob) => {
          if (controller.signal.aborted) return;
          if (old?.previousUrl) URL.revokeObjectURL(old.previousUrl);
          entries[key] = { url: URL.createObjectURL(blob), revision, title, previousUrl: old?.url };
          setPreviews({ jobId, entries: { ...entries } });
          setPreviewError(null);
        })
        .catch((failure) => {
          if (controller.signal.aborted) return;
          setPreviewError({ jobId, message: failure.message });
          timers.set(key, setTimeout(() => load({ slideId, slideNumber, revision, title }), 3000));
        });
    };
    for (const slide of JSON.parse(slideKey)) {
      load(slide);
    }
    return () => {
      controller.abort();
      timers.forEach(clearTimeout);
    };
  }, [jobId, slideKey]);

  const entries = previews.jobId === jobId ? previews.entries : {};
  const slidePreviews = Object.fromEntries((job?.slides || []).flatMap(({ slideNumber, slideId }) => {
    const entry = entries[slideId || slideNumber];
    return entry ? [[slideNumber, entry]] : [];
  }));
  return { job, slidePreviews, error: jobId ? error || (previewError?.jobId === jobId ? previewError.message : null) : null };
}

export const downloadDeck = async ({ jobId, fileName }) => {
  const blob = await downloadDeckJobPptx({ jobId });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || "presentation.pptx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
