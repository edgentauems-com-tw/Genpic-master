import { VideoCard } from "@/components/library/VideoGallery";
import CreatePromptExamples from "@/components/create/CreatePromptExamples";
import CreateStartShell from "@/components/create/CreateStartShell";

export default function VideoStartView({ layout, recentVideos, historyLoading, historyError, onOpen, children, hasDraft, onSuggest, activity }) {
  const explore = recentVideos.length ? (
    <div>
      <h2 className="mb-2 text-xs font-semibold text-muted-foreground">最近影片</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {recentVideos.slice(0, 3).map((item) => (
          <li key={item.id} className="min-w-0">
            <VideoCard compact item={item} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </div>
  ) : <CreatePromptExamples mode="video" disabled={hasDraft} onSuggest={onSuggest} />;

  return (
    <CreateStartShell layout={layout} activity={activity} explore={explore} historyLoading={historyLoading} historyError={historyError}>
      {children}
    </CreateStartShell>
  );
}
