import React, { useState } from "react";
import * as M from "motion/react-m";
import {
  Check,
  Copy,
  Download,
  Eye,
  Featured,
  Lock,
  Pencil,
  Photo,
  Share,
  Trash,
  Users,
  ZoomIn,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { OVERLAY_EXIT } from "@/lib/motionTokens";

const formatTimestamp = (value) => {
  if (!value?.seconds) return "";
  return new Intl.DateTimeFormat("zh-TW", {
    month: "short",
    day: "numeric",
  }).format(new Date(value.seconds * 1000));
};

export default function StyleCard({
  style,
  onApply,
  onDelete,
  onPublish,
  onUnpublish,
  onCopy,
  onEdit,
  feedback,
  selectedTags,
  onToggleTag,
  isSelectionMode,
  isSelected,
  onToggleSelect,
  onPreview,
}) {
  const [imgError, setImgError] = useState(false);
  const hasPreview = style.previewUrl && !imgError;
  const isShared = style.visibility === "shared";
  // Prefer display name; fall back to email only if name looks like an email itself
  const isEmailLike = (s) => typeof s === "string" && s.includes("@");
  const authorText =
    (style.authorName && !isEmailLike(style.authorName))
      ? style.authorName
      : style.authorEmail || style.authorName || "未知共享人";
  const primaryTag = style.tags?.[0];
  const dateText = formatTimestamp(style.publishedAt || style.updatedAt || style.createdAt);
  const canCopy = Boolean(onCopy);
  const canPublish = Boolean(onPublish);
  const canUnpublish = Boolean(onUnpublish);
  const canEdit = Boolean(onEdit);
  const hasShareAction = canCopy || canPublish || canUnpublish;
  const secondaryActionCount = [canEdit, hasShareAction, Boolean(onDelete)].filter(Boolean).length;
  const secondaryActionColumns =
    secondaryActionCount === 1
      ? "grid-cols-1"
      : secondaryActionCount === 2
        ? "grid-cols-2"
        : "grid-cols-3";

  const handleSelectionClick = () => {
    if (isSelectionMode) {
      onToggleSelect(style.id);
    }
  };

  const handleSelectionKeyDown = (e) => {
    if (!isSelectionMode) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleSelect(style.id);
    }
  };

  return (
    <M.div
      exit={{ opacity: 0, scale: 0.97, transition: OVERLAY_EXIT }}
      tabIndex={isSelectionMode ? 0 : undefined}
      aria-pressed={isSelectionMode ? isSelected : undefined}
      aria-label={isSelectionMode ? `選取風格 ${style.name}` : undefined}
      onClick={handleSelectionClick}
      onKeyDown={handleSelectionKeyDown}
      className={cn(
        "rounded-xl border bg-card text-card-foreground shadow-sm",
        "group relative flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-(--motion-hover) ease-emphasized focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isSelected
          ? "border-primary ring-2 ring-primary/20 shadow-md"
          : "hover:border-primary/30 hover:shadow-lg",
        isSelectionMode && "cursor-pointer",
      )}
    >
      {feedback && (
        <div
          role="status"
          className="pointer-events-none absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-zinc-900/92 px-2.5 py-1 text-xs font-medium text-white shadow-lg animate-in fade-in zoom-in-95 duration-(--motion-exit) ease-emphasized motion-reduce:animate-none dark:bg-zinc-100 dark:text-zinc-950"
        >
          <Check className="icon-xs" aria-hidden="true" />
          {feedback.label}
        </div>
      )}
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        {hasPreview ? (
          onPreview && !isSelectionMode ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onPreview(style);
              }}
              className="group/preview relative block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              aria-label={`放大查看風格圖片 ${style.name}`}
            >
              <img
                src={style.previewUrl}
                alt={style.name}
                width={480}
                height={270}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 group-hover/preview:scale-[1.02] motion-reduce:transform-none"
                onError={() => setImgError(true)}
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-[background-color,opacity] duration-200 group-hover/preview:bg-black/35 group-hover/preview:opacity-100 group-focus-visible/preview:bg-black/35 group-focus-visible/preview:opacity-100 motion-reduce:transition-none">
                <ZoomIn className="icon-lg drop-shadow" aria-hidden="true" />
              </span>
            </button>
          ) : (
            <img
              src={style.previewUrl}
              alt={style.name}
              width={480}
              height={270}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
              onError={() => setImgError(true)}
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="text-center">
              <Photo className="mx-auto mb-2 icon-display text-muted-foreground/30" aria-hidden="true" />
              <span className="text-xs text-muted-foreground/60">無預覽</span>
            </div>
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {primaryTag && (
            <Badge variant="secondary" className="bg-white/90 text-xs text-zinc-900 shadow-sm backdrop-blur-md dark:bg-zinc-950/78 dark:text-zinc-100">
              #{primaryTag}
            </Badge>
          )}
          <Badge
            variant="outline"
            className={cn(
              "border-white/50 bg-white/88 text-xs shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/78",
              isShared ? "text-primary dark:text-sky-300" : "text-zinc-700 dark:text-zinc-200",
            )}
          >
            {isShared ? (
              <Users className="mr-1 icon-xs" aria-hidden="true" />
            ) : (
              <Lock className="mr-1 icon-xs" aria-hidden="true" />
            )}
            {isShared ? "已共享" : "私人"}
          </Badge>
          {style.isCurated && (
            <Badge className="bg-primary text-xs text-primary-foreground shadow-sm">
              <Featured className="mr-1 icon-xs" aria-hidden="true" />
              精選
            </Badge>
          )}
        </div>

        {isSelectionMode && (
          <div
            className={`absolute inset-0 flex items-start justify-end p-2 transition-colors ${isSelected ? "bg-primary/20" : "bg-black/0 hover:bg-black/5"
              }`}
          >
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors ${isSelected
                ? "border-primary bg-primary"
                : "border-muted-foreground/40 bg-card/90"
                }`}
            >
              {isSelected && <div className="h-2.5 w-2.5 rounded-full bg-primary-foreground" />}
            </div>
          </div>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col gap-2.5 p-3">
        <div className="space-y-1.5">
          <h4 className="line-clamp-1 text-sm font-semibold leading-snug text-foreground">
            {style.name}
          </h4>
          {style.description && (
            <p className="line-clamp-1 text-xs leading-relaxed text-muted-foreground">
              {style.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {isShared && (
            <span className="min-w-0 truncate">
              共享人：{authorText}
            </span>
          )}
          {dateText && <span>{dateText}</span>}
          {(style.usageCount > 0 || style.copyCount > 0) && (
            <span className="inline-flex items-center gap-1">
              <Eye className="icon-xs" aria-hidden="true" />
              {style.usageCount || 0}
              <Copy className="ml-1 icon-xs" aria-hidden="true" />
              {style.copyCount || 0}
            </span>
          )}
        </div>

        {style.tags && style.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1">
            {style.tags.slice(0, 4).map((tag, i) => {
              const isActive = selectedTags?.includes(tag);
              return (
                <Button
                  type="button"
                  key={`${tag}-${i}`}
                  variant={isActive ? "default" : "outline"}
                  size="xs"
                  disabled={isSelectionMode}
                  aria-pressed={isActive}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTag?.(tag);
                  }}
                  className="rounded-full"
                >
                  #{tag}
                </Button>
              );
            })}
            {style.tags.length > 4 && (
              <span className="px-1 py-0.5 text-xs text-muted-foreground/70">
                +{style.tags.length - 4}
              </span>
            )}
          </div>
        )}
      </CardContent>

      {!isSelectionMode && (
        <CardFooter className="flex flex-col gap-2 px-3 pb-3 pt-0">
          <Separator className="mb-1" />
          <Button
            type="button"
            size="sm"
            onClick={() => onApply(style)}
            className="min-h-10 w-full gap-2 rounded-lg"
          >
            {feedback?.action === "apply" ? (
              <Check className="icon-sm" aria-hidden="true" />
            ) : (
              <Download className="icon-sm" aria-hidden="true" />
            )}
            {feedback?.action === "apply" ? "已套用" : "套用風格"}
          </Button>
          {(canCopy || canPublish || canUnpublish || canEdit || onDelete) && (
            <div className={`grid w-full ${secondaryActionColumns} gap-1.5`}>
              {canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(style)}
                  className="min-w-0 min-h-10 gap-1 px-1.5 text-[11px]"
                  title={`編輯風格 ${style.name}`}
                >
                  <Pencil className="icon-sm" aria-hidden="true" />
                  <span className="min-w-0 truncate">編輯</span>
                </Button>
              )}
              {canCopy ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onCopy(style.id)}
                  className="min-w-0 min-h-10 gap-1 px-1.5 text-[11px]"
                  title={`複製風格 ${style.name}`}
                >
                  {feedback?.action === "copy" ? (
                    <Check className="icon-sm text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="icon-sm" aria-hidden="true" />
                  )}
                  <span className="min-w-0 truncate">{feedback?.action === "copy" ? "已複製" : "複製"}</span>
                </Button>
              ) : canPublish ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onPublish(style.id)}
                  className="min-w-0 min-h-10 gap-1 px-1.5 text-[11px]"
                  title={`共享風格 ${style.name}`}
                >
                  {feedback?.action === "publish" ? (
                    <Check className="icon-sm text-success" aria-hidden="true" />
                  ) : (
                    <Share className="icon-sm" aria-hidden="true" />
                  )}
                  <span className="min-w-0 truncate">{feedback?.action === "publish" ? "已共享" : "共享"}</span>
                </Button>
              ) : canUnpublish ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onUnpublish(style.id)}
                  className="min-w-0 min-h-10 gap-1 px-1.5 text-[11px]"
                  title={`取消共享風格 ${style.name}`}
                >
                  {feedback?.action === "unpublish" ? (
                    <Check className="icon-sm text-success" aria-hidden="true" />
                  ) : (
                    <Lock className="icon-sm" aria-hidden="true" />
                  )}
                  <span className="min-w-0 truncate">{feedback?.action === "unpublish" ? "已取消" : "取消共享"}</span>
                </Button>
              ) : null}
              {onDelete && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={(e) => onDelete(style.id, e)}
                  className="min-w-0 min-h-10 gap-1 px-1.5 text-[11px]"
                  title={`刪除風格 ${style.name}`}
                >
                  <Trash className="icon-sm" aria-hidden="true" />
                  <span className="min-w-0 truncate">刪除</span>
                </Button>
              )}
            </div>
          )}
        </CardFooter>
      )}
    </M.div>
  );
}
