import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelDeckProposal, createDeckChat, createDeckJob, deleteDeckChat, getCurrentDeckChat,
  restoreDeckVersion, sendDeckChatMessage,
} from "../services/aiService";
import { uploadFile } from "../services/storageService";

export const isDeckWorkActive = (item) => item?.status === "queued" || item?.status === "processing";
const fileKey = (file) => file ? [file.name, file.size, file.lastModified] : null;

export default function useDeckChat({ enabled, poll }) {
  const [chat, setChat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null);
  const [error, setError] = useState(null);
  const lifetime = useRef(null);
  const readSequence = useRef(0);
  const busy = useRef(false);
  const request = useRef(null);
  const uploaded = useRef(new WeakMap());
  const current = useRef(null);
  const fetchCurrent = useCallback(async (signal) => {
    const sequence = ++readSequence.current;
    const { chat: value } = await getCurrentDeckChat({ signal });
    if (!signal.aborted && sequence === readSequence.current) {
      current.current = value;
      setChat(value);
    }
    return value;
  }, []);
  const pending = (chat?.turns || []).some(isDeckWorkActive) || (chat?.jobs || []).some(isDeckWorkActive);

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!enabled && !pending) return;
    const controller = new AbortController();
    let timer;
    const tick = async () => {
      try {
        if (!busy.current) {
          await fetchCurrent(controller.signal);
          if (!busy.current && !controller.signal.aborted) setError((current) => current?.poll ? null : current);
        }
      } catch (failure) {
        if (!busy.current && !controller.signal.aborted) setError({ message: failure.message, poll: true });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          if (poll || pending) timer = setTimeout(tick, pending ? 1800 : 6000);
        }
      }
    };
    void tick();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [enabled, fetchCurrent, pending, poll]);

  const run = async (label, input, perform) => {
    if (busy.current) return false;
    busy.current = true;
    readSequence.current += 1;
    setAction(label);
    setError(null);
    const { signal } = lifetime.current;
    const identity = current.current;
    const key = JSON.stringify([label, identity?.id, identity?.revision, input]);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    try {
      await perform(identity, request.current.id, signal);
      if (signal.aborted) return false;
      request.current = null;
      try { await fetchCurrent(signal); } catch (failure) {
        if (!signal.aborted) setError({ message: failure.message, poll: true });
      }
      return true;
    } catch (failure) {
      if (signal.aborted) return false;
      setError({ message: failure.message });
      if (failure.status === 409) {
        try { await fetchCurrent(signal); } catch (refreshError) {
          if (!signal.aborted) setError({ message: refreshError.message, poll: true });
        }
      }
      return false;
    } finally {
      busy.current = false;
      if (!signal.aborted) setAction(null);
    }
  };

  const upload = async (file) => {
    if (uploaded.current.has(file)) return uploaded.current.get(file);
    const { uploadId } = await uploadFile(file, "document");
    if (!uploadId) throw new Error("文件上傳未完成，請稍後重試");
    uploaded.current.set(file, uploadId);
    return uploadId;
  };
  const send = ({ file, template, ...message }) => run(
    "send", { ...message, file: fileKey(file), template: fileKey(template) },
    async (state, requestId, signal) => {
      const chatId = state?.id || (await createDeckChat({ signal })).id;
      signal.throwIfAborted();
      const sourceUploadId = file ? await upload(file) : undefined;
      signal.throwIfAborted();
      const templateUploadId = template ? await upload(template) : undefined;
      signal.throwIfAborted();
      try {
        await sendDeckChatMessage({
          ...message, chatId, revision: state?.revision ?? 0, requestId,
          sourceUploadId, ...(template && { templateUploadId }), signal,
        });
      } catch (error) {
        if (error.status === 404) uploaded.current = new WeakMap();
        throw error;
      }
      uploaded.current = new WeakMap();
    },
  );

  const confirm = () => run("confirm", null, (state, requestId, signal) => createDeckJob({
    chatId: state.id, proposalId: state.proposal.id, baseVersionId: state.proposal.baseVersionId,
    revision: state.revision, requestId, signal,
  }));
  const cancel = () => run("cancel", null, (state, _id, signal) => cancelDeckProposal({
    chatId: state.id, revision: state.revision, proposalId: state.proposal.id, signal,
  }));
  const restore = (versionId) => run("restore", versionId, (state, _id, signal) => restoreDeckVersion({
    chatId: state.id, revision: state.revision, versionId, signal,
  }));
  const startOver = () => run("new", null, (state, _id, signal) => createDeckChat({
    replaces: state?.id, signal,
  }));
  const clear = () => run("clear", null, (state, _id, signal) => deleteDeckChat({ chatId: state.id, signal }));
  return { chat, loading, pending, action, error: error?.message, send, confirm, cancel, restore, startOver, clear };
}
