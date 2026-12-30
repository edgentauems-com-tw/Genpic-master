import React, { useId, useRef, useState } from "react";
import { ChevronDown, Upload } from "@/components/icons/lucideControls";
import { AudioLines, Music } from "@/components/icons/lucideContent";
import { Check, Loader2 } from "@/components/icons/lucideStatus";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAudioPreview } from "@/hooks/useAudioPreview";
import { getBgmTrack, getUploadAudio, getVoicePreview } from "@/services/aiService";
import { uploadFile } from "@/services/storageService";
import {
  AUDIO_UPLOAD_ACCEPT,
  BGM_VOLUMES,
  DEFAULT_BGM_VOLUME,
  DEFAULT_SPEECH_VOICES,
  MAX_AUDIO_UPLOAD_BYTES,
  bgmLabel,
  bgmVolumeLevel,
  inferAudioMimeType,
} from "@/lib/videoStoryboard";
import { cn } from "@/lib/utils";
import AudioPlayButton from "./AudioPlayButton";
import AudioTimeline from "./AudioTimeline";

const chipClass =
  "inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border px-3 text-xs press-feedback hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const rowClass =
  "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left press-feedback hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** "曉臻（女聲，自然親切）" → ["曉臻", "女聲，自然親切"]. */
const splitVoiceLabel = (label) => {
  const match = /^(.+?)（(.+)）$/.exec(label);
  return match ? [match[1], match[2]] : [label, ""];
};

const voiceClip = (voiceId) => ({ id: `voice:${voiceId}`, load: () => getVoicePreview({ voiceId }) });
const trackClip = ({ id, version }) => ({ id: `bgm:${id}:${version}`, load: () => getBgmTrack({ trackId: id, version }) });
const uploadClip = (uploadId, file = null) => ({
  id: `upload:${uploadId}`,
  load: () => (file ? Promise.resolve(file) : getUploadAudio({ uploadId })),
});

const bgmClip = (bgm, uploads, tracks) => {
  if (!bgm) return null;
  if (bgm.source === "preset") {
    const track = tracks.find((item) => item.id === bgm.trackId);
    return track ? trackClip(track) : null;
  }
  return uploadClip(bgm.uploadId, uploads.find((item) => item.uploadId === bgm.uploadId)?.file);
};

const isSameBgm = (bgm, candidate) =>
  Boolean(bgm && candidate) && bgm.source === candidate.source &&
  (bgm.source === "preset" ? bgm.trackId === candidate.trackId : bgm.uploadId === candidate.uploadId);

function OptionRow({ selected, onSelect, preview, children }) {
  return (
    <li className="flex items-center gap-1">
      {preview}
      <button type="button" className={rowClass} onClick={onSelect} aria-pressed={selected}>
        <span className="min-w-0 flex-1">{children}</span>
        <Check className={cn("size-3.5 shrink-0 text-primary", !selected && "invisible")} aria-hidden="true" />
      </button>
    </li>
  );
}

function VolumeControl({ volume, onChange }) {
  const index = Math.max(0, BGM_VOLUMES.findIndex((item) => item.id === volume));
  return (
    <div role="group" aria-label="配樂音量" className="relative grid h-8 w-full max-w-60 grid-cols-3 rounded-full bg-muted p-0.5 text-xs">
      <span
        className="absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-background shadow-sm transition-transform duration-(--motion-enter) ease-emphasized"
        style={{ transform: `translateX(${index * 100}%)` }}
        aria-hidden="true"
      />
      {BGM_VOLUMES.map((item) => (
        <button
          key={item.id}
          type="button"
          className={cn(
            "relative rounded-full transition-colors duration-(--motion-enter) ease-emphasized focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            item.id === volume ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          onClick={() => onChange(item.id)}
          aria-pressed={item.id === volume}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Narration voice and background music for the whole film, with previews of
 * each voice and track and a mix demo that ducks the music the way the render does.
 */
export default function AudioCard({
  global,
  speech = null,
  bgmTracks = [],
  recommendedTrackId = null,
  hasNarration,
  shots,
  onChange,
  onJump,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [openList, setOpenList] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef(null);
  const id = useId();
  const preview = useAudioPreview();

  const voices = speech?.voices?.length ? speech.voices : DEFAULT_SPEECH_VOICES;
  const voiceId = global.voice || speech?.defaultVoice || voices[0].id;
  const [voiceName] = splitVoiceLabel(voices.find((voice) => voice.id === voiceId)?.label || voiceId);
  const speechReady = Boolean(speech?.configured);
  const bgm = global.bgm || null;
  const level = bgm ? bgmVolumeLevel(bgm.volume) : null;
  const trackName = bgmLabel(bgm, bgmTracks);
  const summary = [hasNarration ? voiceName : "無旁白", trackName].join(" · ");
  const mixVoice = hasNarration && speechReady ? voiceClip(voiceId) : null;
  const mixMusic = bgmClip(bgm, uploads, bgmTracks);
  const uploadOptions = bgm?.source === "upload" && !uploads.some((item) => item.uploadId === bgm.uploadId)
    ? [...uploads, { uploadId: bgm.uploadId, fileName: bgm.fileName, file: null }]
    : uploads;

  const setList = (list) => (isOpen) => {
    setOpenList(isOpen ? list : null);
    // Previews belong to the list that started them; closing it ends them.
    if (!isOpen && preview.active && preview.active !== "mix") preview.stop();
  };
  const chooseBgm = (next) => {
    onChange({ bgm: next && { ...next, volume: bgm?.volume || DEFAULT_BGM_VOLUME } });
  };
  const play = (key, clips) => () => void preview.toggle(key, clips);

  const upload = async (file) => {
    setUploadError("");
    if (!inferAudioMimeType(file)) {
      setUploadError("配樂僅支援 MP3 或 WAV 檔");
      return;
    }
    if (file.size > MAX_AUDIO_UPLOAD_BYTES) {
      setUploadError("配樂檔案不能超過 20 MB");
      return;
    }
    setUploading(true);
    try {
      const { uploadId } = await uploadFile(file, "audio");
      setUploads((items) => [...items, { uploadId, fileName: file.name, file }]);
      chooseBgm({ source: "upload", uploadId, fileName: file.name });
    } catch (error) {
      setUploadError(error?.message || "配樂上傳失敗");
    } finally {
      setUploading(false);
    }
  };

  const trackList = (
    <div className="max-h-80 overflow-y-auto p-1.5 custom-scrollbar">
      <ul className="space-y-0.5" aria-label="背景配樂">
        <OptionRow selected={!bgm} onSelect={() => chooseBgm(null)}>
          <span className="block text-xs font-medium">無配樂</span>
        </OptionRow>
        {bgmTracks.map((track) => {
          const key = `bgm:${track.id}`;
          return (
            <OptionRow
              key={track.id}
              selected={isSameBgm(bgm, { source: "preset", trackId: track.id })}
              onSelect={() => chooseBgm({ source: "preset", trackId: track.id })}
              preview={(
                <AudioPlayButton
                  label={track.label}
                  status={preview.status(key)}
                  seconds={preview.seconds}
                  onClick={play(key, { music: trackClip(track) })}
                />
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-medium">
                {track.label}
                {track.id === recommendedTrackId && (
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    AI 推薦
                  </span>
                )}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">{track.mood} · {track.scenes}</span>
            </OptionRow>
          );
        })}
        {uploadOptions.map((item) => {
          const key = `upload:${item.uploadId}`;
          return (
            <OptionRow
              key={item.uploadId}
              selected={isSameBgm(bgm, { source: "upload", uploadId: item.uploadId })}
              onSelect={() => chooseBgm({ source: "upload", uploadId: item.uploadId, fileName: item.fileName })}
              preview={(
                <AudioPlayButton
                  label={item.fileName}
                  status={preview.status(key)}
                  seconds={preview.seconds}
                  onClick={play(key, { music: uploadClip(item.uploadId, item.file) })}
                />
              )}
            >
              <span className="block truncate text-xs font-medium">{item.fileName}</span>
              <span className="block text-[11px] text-muted-foreground">自訂上傳</span>
            </OptionRow>
          );
        })}
      </ul>
      <button
        type="button"
        className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-xs text-muted-foreground press-feedback hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        onClick={() => fileInput.current?.click()}
        disabled={uploading}
      >
        {uploading
          ? <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          : <Upload className="size-3.5" aria-hidden="true" />}
        {uploading ? "上傳中…" : "上傳 MP3 / WAV（20 MB 內）"}
      </button>
      {uploadError && <p role="alert" className="px-1 pt-1.5 text-[11px] text-destructive">{uploadError}</p>}
    </div>
  );

  const error = preview.error?.message;

  return (
    <section className="storyboard-enter shrink-0 rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={`${id}-body`}
        >
          <AudioLines className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          聲音
          <span className="min-w-0 flex-1 truncate text-xs font-normal text-muted-foreground">{summary}</span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--motion-enter) ease-emphasized",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <AudioPlayButton
            label="混音"
            status={preview.status("mix")}
            seconds={preview.seconds}
            disabled={!mixVoice && !mixMusic}
            onClick={play("mix", { music: mixMusic, voice: mixVoice, level })}
          />
          <span className="hidden sm:inline" aria-hidden="true">試聽混音</span>
        </span>
      </div>
      {error && <p role="alert" className="px-3 pb-2 text-[11px] text-destructive">{error}</p>}
      <div
        id={`${id}-body`}
        className={cn(
          "grid transition-[grid-template-rows] duration-(--motion-enter) ease-emphasized",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-2 px-3 pb-3 text-xs">
            <span className="text-muted-foreground">旁白人聲</span>
            <div className="min-w-0 space-y-1">
              <Popover open={openList === "voice"} onOpenChange={setList("voice")}>
                <PopoverTrigger asChild>
                  <button type="button" className={cn(chipClass, !hasNarration && "text-muted-foreground")} aria-label={`旁白人聲：${voiceName}`}>
                    <span className="truncate">{voiceName}</span>
                    <ChevronDown className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-72 p-1.5">
                  <ul className="space-y-0.5" aria-label="旁白人聲">
                    {voices.map((voice) => {
                      const [name, description] = splitVoiceLabel(voice.label);
                      const key = `voice:${voice.id}`;
                      return (
                        <OptionRow
                          key={voice.id}
                          selected={voice.id === voiceId}
                          onSelect={() => onChange({ voice: voice.id })}
                          preview={(
                            <AudioPlayButton
                              label={name}
                              status={preview.status(key)}
                              seconds={preview.seconds}
                              disabled={!speechReady}
                              onClick={play(key, { voice: voiceClip(voice.id) })}
                            />
                          )}
                        >
                          <span className="block text-xs font-medium">{name}</span>
                          {description && <span className="block truncate text-[11px] text-muted-foreground">{description}</span>}
                        </OptionRow>
                      );
                    })}
                  </ul>
                </PopoverContent>
              </Popover>
              {!hasNarration && <p className="text-[11px] leading-snug text-muted-foreground">目前尚無旁白，配樂將以穩定音量播放。</p>}
              {speech != null && !speechReady && (
                <p className={cn("text-[11px] leading-snug", hasNarration ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
                  管理員尚未設定 Azure AI Speech；無法試聽人聲，含旁白的分鏡也需先完成語音設定才能合成。
                </p>
              )}
            </div>
            <span className="text-muted-foreground">背景配樂</span>
            <Popover open={openList === "bgm"} onOpenChange={setList("bgm")}>
              <PopoverTrigger asChild>
                {bgm ? (
                  <button type="button" className={cn(chipClass, "justify-self-start")} aria-label={`背景配樂：${trackName}`}>
                    <Music className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{trackName}</span>
                    <ChevronDown className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className={cn(chipClass, "justify-self-start border-dashed text-muted-foreground")}>
                    <Music className="size-3 shrink-0" aria-hidden="true" />加入配樂
                  </button>
                )}
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0">{trackList}</PopoverContent>
            </Popover>
            {bgm && (
              <>
                <span className="text-muted-foreground">配樂音量</span>
                <VolumeControl volume={bgm.volume} onChange={(volume) => onChange({ bgm: { ...bgm, volume } })} />
              </>
            )}
          </div>
          <div className="px-3 pb-3">
            <AudioTimeline shots={shots} level={level} onJump={onJump} />
          </div>
          <input
            ref={fileInput}
            type="file"
            accept={AUDIO_UPLOAD_ACCEPT}
            className="hidden"
            onChange={(event) => {
              const [file] = event.target.files;
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </div>
      </div>
    </section>
  );
}
