import { Link } from "react-router-dom";
import { ArrowRight } from "@/components/icons/lucideControls";
import CreatePromptExamples from "@/components/create/CreatePromptExamples";
import CreateStartShell from "@/components/create/CreateStartShell";

const RECENT_LIMIT = 9;

const captionOf = (item) => item.userScript?.trim() || item.fullPrompt?.trim() || "未命名作品";

/**
 * Empty chat state: a centered composer (passed as `children`) above the
 * user's recent images; picking one attaches it so the next message edits it.
 */
export default function ChatStartView({
  children, historyItems, historyLoading, historyError, onContinue, layout, tools, mobileActions, hasDraft, onSuggest, activity,
}) {
  const recent = historyItems.filter((item) => !item.videoProjectId && item.imageUrl).slice(0, RECENT_LIMIT);

  const explore = recent.length ? (
    <section aria-label="我的近期作品">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-xs font-semibold text-muted-foreground">我的近期作品</h2>
        <Link
          to="/library?section=images"
          className="shrink-0 rounded-sm text-xs text-muted-foreground transition-colors duration-(--motion-hover) ease-emphasized hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          在素材中心查看全部
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {recent.map((item) => {
          const caption = captionOf(item);
          return (
            <li key={item.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onContinue(item)}
                aria-label={`接續修改：${caption}`}
                className="block w-full overflow-hidden rounded-xl border border-border bg-card text-left press-feedback hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img src={item.imageUrl} alt="" loading="lazy" decoding="async"
                  className="block aspect-video w-full bg-muted object-cover" />
                <span className="flex min-h-10 items-center justify-between gap-1 px-2.5 text-[13px] font-medium">
                  <span className="truncate" title={caption}>{caption}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ) : <CreatePromptExamples mode="image" disabled={hasDraft} onSuggest={onSuggest} />;

  return (
    <CreateStartShell layout={layout} tools={tools} mobileActions={mobileActions} activity={activity}
      explore={explore} historyLoading={historyLoading} historyError={historyError}>
      {children}
    </CreateStartShell>
  );
}
