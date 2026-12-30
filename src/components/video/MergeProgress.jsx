import useElapsedSeconds from "@/hooks/useElapsedSeconds";
import { formatElapsedSeconds } from "@/utils/generationProgress";

const phaseLabel = (phase, segmentCount) => {
  if (phase === "queued") return "排隊等候合成";
  if (phase === "retrying") return "合成服務忙碌，稍後自動重試";
  if (phase === "processing") {
    return segmentCount > 1
      ? `正在合成 ${segmentCount} 段影片（含旁白、字幕與轉場）`
      : "正在合成影片（含靜態圖幕、旁白與字幕）";
  }
  return "正在準備合成";
};

/** The render's server-reported phase and a clock anchored to when it was queued. */
export default function MergeProgress({ phase, startedAt, segmentCount }) {
  const elapsed = useElapsedSeconds(startedAt);
  return (
    <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-muted-foreground">
      <span role="status" className="shimmer">{phaseLabel(phase, segmentCount)}</span>
      {startedAt && <span className="tabular-nums" aria-hidden="true">・{formatElapsedSeconds(elapsed)}</span>}
      <span className="block">完成後會存入素材中心。</span>
    </p>
  );
}
