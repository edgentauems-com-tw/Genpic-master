import { useState } from "react";
import { Button } from "@/components/ui/button";
import usePptMasterDeck, { downloadDeck } from "@/hooks/usePptMasterDeck";
import DeckSlideStack from "./DeckSlideStack";

export default function DeckSidebar({ versions, versionId, current, page, onSelect, busy, restore, regenerate }) {
  const [history, setHistory] = useState(null);
  const [downloadError, setDownloadError] = useState(null);
  const historicalVersion = history?.from === versionId ? versions.find(({ id }) => id === history.id) : null;
  const historical = usePptMasterDeck({ jobId: historicalVersion?.id });
  const version = historicalVersion || versions.find(({ id }) => id === versionId);
  const { job, slidePreviews, error } = historicalVersion ? historical : current;

  const download = async (target) => {
    setDownloadError(null);
    try {
      await downloadDeck({ jobId: target.id, fileName: `${target.deck_title || "presentation"}.pptx` });
    } catch (failure) {
      setDownloadError(failure.message);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words text-sm font-medium">{version?.deck_title || "投影片"}{historicalVersion && " · 舊版"}</p>
        <div className="flex flex-wrap gap-1">
          {historicalVersion && <Button variant="ghost" size="sm" onClick={() => setHistory(null)}>回到目前版本</Button>}
          {version && <Button variant="outline" size="sm" onClick={() => download(version)}>下載 PPTX</Button>}
        </div>
      </div>
      {(error || downloadError) && <p role="alert" className="text-sm text-destructive">{downloadError || error}</p>}
      <details className="max-h-[30dvh] shrink-0 overflow-y-auto rounded-lg border border-border p-2">
        <summary className="cursor-pointer text-sm font-medium">簡報版本</summary>
        <ul className="space-y-2 py-2">
          {versions.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-center gap-1 text-xs">
              <div className="min-w-20 flex-1">
                <p className="truncate">{item.deck_title} · {index === 0 ? "最新" : "舊版"}{item.id === versionId && " · 目前"}</p>
                {item.template_name && item.kind !== "restyle" && <p className="truncate text-muted-foreground">範本：{item.template_name}</p>}
                <p className="truncate text-muted-foreground">{item.summary || (item.kind === "edit" ? "頁面編修" : "依大綱生成")}</p>
              </div>
              {item.id !== version?.id && <Button variant="ghost" size="xs"
                aria-label={`下載 ${item.deck_title} 的 PPTX`} onClick={() => download(item)}>下載 PPTX</Button>}
              {item.id !== versionId && <>
                <Button variant="ghost" size="xs" onClick={() => setHistory({ id: item.id, from: versionId })}>預覽</Button>
                <Button variant="outline" size="xs" disabled={busy} onClick={() => restore(item.id)}>還原</Button>
              </>}
            </li>
          ))}
        </ul>
        <Button variant="outline" size="sm" disabled={busy} onClick={regenerate}>整份重做</Button>
      </details>
      {job ? (
        <DeckSlideStack key={version.id} slides={job.slides} previews={slidePreviews}
          selectedPage={historicalVersion ? undefined : page}
          onSelect={historicalVersion ? undefined : onSelect} />
      ) : !error && <p role="status" className="text-sm text-muted-foreground">正在讀取投影片…</p>}
    </div>
  );
}
