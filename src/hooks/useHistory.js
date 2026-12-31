import { useCallback, useEffect, useRef, useState } from "react";
import { requireImageJobId } from "../lib/imageJob";

import {
  addHistoryItem,
  addVideoHistoryItem,
  deleteHistoryItem as removeHistoryItem,
  listHistory,
} from "../services/storageService";

const compressImage = (dataUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const maxWidth = 800;
      let { width, height } = img;

      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.6);
      resolve(compressedDataUrl);
    };
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });

export default function useHistory({ user, view }) {
  const [historyItems, setHistoryItems] = useState([]);
  const [load, setLoad] = useState({ user, view, loading: true, error: "" });
  const request = useRef(0);

  if (load.user !== user || load.view !== view) {
    setLoad({ user, view, loading: true, error: "" });
    if (load.user !== user) setHistoryItems([]);
  }

  const refreshHistory = useCallback(({ background = false } = {}) => {
    if (!user) return;
    const id = ++request.current;
    return listHistory().then(
      (items) => {
        if (id !== request.current) return;
        setHistoryItems(items);
        setLoad((current) => ({ ...current, loading: false, error: "" }));
      },
      (error) => {
        if (id === request.current) {
          setLoad((current) => ({ ...current, loading: false, error: error.message || "無法更新素材清單" }));
        }
        if (!background) throw error;
      }
    );
  }, [user]);

  useEffect(() => {
    if (!user || !view) return;
    void refreshHistory({ background: true });
    return () => {
      request.current += 1;
    };
  }, [user, view, refreshHistory]);

  const saveHistoryItem = useCallback(
    async ({ jobId, imageUrl, userScript, stylePrompt, fullPrompt, styleId, source }) => {
      requireImageJobId(jobId);
      if (!user) return;
      const compressedUrl = await compressImage(imageUrl);

      await addHistoryItem({
        jobId,
        imageUrl: compressedUrl,
        userScript,
        stylePrompt,
        fullPrompt,
        styleId,
        source,
      });

      await refreshHistory();
    },
    [user, refreshHistory]
  );

  const saveVideoHistoryItem = useCallback(
    async ({ videoProjectId, userScript, fullPrompt }) => {
      if (!user) return;
      await addVideoHistoryItem({ videoProjectId, userScript, fullPrompt });
      await refreshHistory();
    },
    [user, refreshHistory]
  );

  const deleteHistory = useCallback(
    async (itemId) => {
      if (!user) return;
      // Optimistic: remove immediately, restore on failure
      let removedItem;
      setHistoryItems((prev) => {
        removedItem = prev.find((item) => item.id === itemId);
        return prev.filter((item) => item.id !== itemId);
      });
      try {
        await removeHistoryItem(itemId);
      } catch (err) {
        if (removedItem) {
          setHistoryItems((prev) =>
            prev.some((item) => item.id === itemId) ? prev : [removedItem, ...prev]
          );
        }
        throw err;
      }
    },
    [user]
  );

  const deleteHistoryItems = useCallback(
    async (itemIds) => {
      if (!user || !itemIds?.length) return;
      const uniqueIds = Array.from(new Set(itemIds));
      const idSet = new Set(uniqueIds);
      // Optimistic: remove all targeted items immediately
      let removedItems;
      setHistoryItems((prev) => {
        removedItems = prev.filter((item) => idSet.has(item.id));
        return prev.filter((item) => !idSet.has(item.id));
      });
      const results = await Promise.allSettled(uniqueIds.map((id) => removeHistoryItem(id)));
      const failedIds = new Set(
        results
          .map((result, i) => (result.status === "rejected" ? uniqueIds[i] : null))
          .filter(Boolean)
      );
      if (failedIds.size > 0) {
        // Restore only the items that failed to delete
        const failedItems = (removedItems || []).filter((item) => failedIds.has(item.id));
        setHistoryItems((prev) => [...failedItems, ...prev]);
        throw new Error(`${failedIds.size} 筆紀錄刪除失敗`);
      }
    },
    [user]
  );

  return {
    historyItems,
    historyLoading: load.loading,
    historyError: load.error,
    refreshHistory,
    saveHistoryItem,
    saveVideoHistoryItem,
    deleteHistoryItem: deleteHistory,
    deleteHistoryItems,
  };
}
