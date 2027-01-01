// Display labels for the enum keys validated by api/_shared/videoStoryboard.js.
export const SHOT_SOURCE_LABELS = Object.freeze({
  generate: "動態生成",
  image: "靜態圖幕",
});

// Keep the execution trace in the session, not a second copy of the draft shots.
export const storyboardTrace = (snapshot, previous) => snapshot ? {
  steps: snapshot.steps,
  step: snapshot.step,
  reasoning: snapshot.reasoning || previous?.reasoning || "",
  shotCount: snapshot.shots?.length ?? 0,
  expectedShots: snapshot.expectedShots,
  searches: snapshot.searches,
} : previous;

// Mirrors the limits in api/_shared/videoStoryboardAgent.js.
const HISTORY_LIMIT = 12;
const HISTORY_TEXT_LIMIT = 2000;

/** What the storyboard agent should remember: the conversation and directly generated videos, oldest first. */
export const agentHistory = (messages, turns) => [
  ...messages.filter((message) => message.kind !== "error"),
  ...turns.map((turn) => ({ role: "user", text: turn.brief, createdAt: turn.createdAt })),
]
  .filter((item) => item.text)
  .sort((a, b) => a.createdAt - b.createdAt)
  .slice(-HISTORY_LIMIT)
  .map(({ role, text }) => ({ role, text: text.slice(0, HISTORY_TEXT_LIMIT) }));

export const TRANSITION_LABELS = Object.freeze({
  cut: "直接切換",
  fade: "淡化轉場（0.5 秒）",
});

export const DEFAULT_SPEECH_VOICES = Object.freeze([
  { id: "zh-TW-HsiaoChenNeural", label: "曉臻（女聲，自然親切）" },
  { id: "zh-TW-YunJheNeural", label: "雲哲（男聲，沉穩清晰）" },
  { id: "zh-TW-HsiaoYuNeural", label: "曉雨（女聲，柔和清晰）" },
]);

// Mirrors api/_shared/videoBgm.js and the render service's BGM_VOLUMES (gain relative to narration).
export const BGM_VOLUMES = Object.freeze([
  { id: "low", label: "輕柔", level: 0.18 },
  { id: "medium", label: "適中", level: 0.3 },
  { id: "high", label: "偏強", level: 0.45 },
]);
export const DEFAULT_BGM_VOLUME = "medium";
export const BGM_DUCK_RATIO = 0.4;
export const MAX_AUDIO_UPLOAD_BYTES = 20 * 1024 * 1024;
export const AUDIO_UPLOAD_ACCEPT = ".mp3,.wav,audio/mpeg,audio/wav";
const AUDIO_MIME_BY_EXTENSION = Object.freeze({ mp3: "audio/mpeg", wav: "audio/wav" });

/** MP3/WAV MIME type from the extension; Windows often reports these files as octet-stream. */
export const inferAudioMimeType = (file) =>
  AUDIO_MIME_BY_EXTENSION[(file?.name || "").split(".").pop().toLowerCase()] || "";

export const bgmVolumeLevel = (volume) =>
  (BGM_VOLUMES.find((item) => item.id === volume) || BGM_VOLUMES[1]).level;

export const bgmLabel = (bgm, tracks = []) => {
  if (!bgm) return "無配樂";
  if (bgm.source === "upload") return bgm.fileName;
  return tracks.find((track) => track.id === bgm.trackId)?.label || bgm.trackId;
};

export const SHOT_SIZE_LABELS = Object.freeze({
  "extreme-wide": "大遠景",
  wide: "遠景",
  medium: "中景",
  "close-up": "特寫",
  "extreme-close-up": "大特寫",
});

export const ANGLE_LABELS = Object.freeze({
  "eye-level": "平視",
  high: "俯角",
  low: "仰角",
  overhead: "正俯拍",
  dutch: "斜角",
});

export const CAMERA_LABELS = Object.freeze({
  static: "固定",
  "slow-push-in": "緩推",
  "pull-out": "拉遠",
  "pan-left": "左搖",
  "pan-right": "右搖",
  "tilt-up": "上仰",
  "tilt-down": "下俯",
  orbit: "環繞",
  tracking: "跟拍",
  handheld: "手持",
});

// Mirrors api/_shared/videoStoryboard.js.
export const MAX_SHOTS = 30;
export const MAX_SHOT_SECONDS = 15;
export const MAX_IMAGE_SHOT_SECONDS = 30;
export const MAX_PROJECT_SECONDS = 120;
export const MAX_NARRATION_LENGTH = 500;
export const MAX_ON_SCREEN_LINES = 4;
export const MAX_ON_SCREEN_LINE_LENGTH = 60;
export const PROMPT_LIMIT = 2500;
export const MAX_SCRIPT_SOURCE = 50000;
export const MAX_SHOT_REFERENCES = 10;
// Mirrors api/_shared/scriptDocument.js.
export const MAX_SCRIPT_DOCUMENT_IMAGES = 40;
const LONG_DURATIONS = [20, 30, 45, 60, 90, 120];

/** Seconds one model request (one segment) can cover. */
export const segmentRange = (model) => ({
  min: model?.capabilities?.minDuration || 1,
  max: Math.min(model?.capabilities?.maxDuration ?? Infinity, model?.maxDurationSeconds || 5),
});

/** Every second up to one segment, then longer multi-segment lengths. */
export const durationChoices = (model) => {
  const { min, max } = segmentRange(model);
  const single = Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => min + index);
  return [...single, ...LONG_DURATIONS.filter((value) => value > max)];
};

export const toOptions = (labels) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const storyboardSeconds = (storyboard) =>
  storyboard ? storyboard.shots.reduce((total, shot) => total + shot.duration, 0) : 0;

export const isScriptShot = (shot) => Boolean(shot?.script);
export const isImageShot = (shot) => shot?.source === "image";
export const shotMaxSeconds = (shot) => (isImageShot(shot) ? MAX_IMAGE_SHOT_SECONDS : MAX_SHOT_SECONDS);

// Mirrors estimateNarrationSeconds and narrationShotSeconds in api/_shared/videoStoryboard.js.
const NARRATION_PAD_SECONDS = 0.5;
const HAN_CHARS_PER_SECOND = 4.4;
const LATIN_WORD_SECONDS = 0.35;
const DIGIT_SECONDS = 0.25;
const WEAK_PAUSE_SECONDS = 0.2;
const STRONG_PAUSE_SECONDS = 0.4;

const countMatches = (text, pattern) => (text.match(pattern) || []).length;

/** Estimated speaking time in seconds (one decimal); 0 when there is nothing to read. */
export const estimateNarrationSeconds = (text) => {
  const body = String(text || "").trim().replace(/[\s\p{P}\p{S}]+$/u, "");
  if (!body) return 0;
  const seconds =
    countMatches(body, /\p{Script=Han}/gu) / HAN_CHARS_PER_SECOND +
    countMatches(body, /[A-Za-z]+/g) * LATIN_WORD_SECONDS +
    countMatches(body, /\d/g) * DIGIT_SECONDS +
    countMatches(body, /[，,、：:]/g) * WEAK_PAUSE_SECONDS +
    countMatches(body, /[。！？!?；;\n]|…+/g) * STRONG_PAUSE_SECONDS;
  return Math.round(seconds * 10) / 10;
};

/** Shortest shot that fits a narration of the given speaking time. */
export const narrationShotSeconds = (speechSeconds) => Math.ceil(speechSeconds + NARRATION_PAD_SECONDS);

/** Speaking time rounded to half a second for display ("7" or "7.5"). */
export const formatSpeechSeconds = (seconds) => String(Math.max(0.5, Math.round(seconds * 2) / 2));

/** Shots the backend will lengthen to fit their narration, by estimate. */
export const narrationExtensions = (storyboard) =>
  (storyboard?.shots || []).flatMap((shot, index) => {
    const speech = estimateNarrationSeconds(shot.narration);
    const needed = speech ? narrationShotSeconds(speech) : 0;
    return needed > shot.duration ? [{ shotId: shot.id, index, title: shot.title || "", from: shot.duration, to: needed }] : [];
  });

export const storyboardHasNarration = (storyboard) =>
  Boolean(storyboard?.shots?.some((shot) => Boolean((shot.narration || "").trim())));

/** Narration or music replace the model's native audio (see hasSoundtrack in api/_shared/videoStoryboard.js). */
export const storyboardHasSoundtrack = (storyboard) =>
  Boolean(storyboard?.global?.bgm) || storyboardHasNarration(storyboard);

/** Each shot's place on the film timeline; narration starts with its shot (see api/_shared/videoRenders.js). */
export const audioTimeline = (shots) => {
  let start = 0;
  return shots.map((shot) => {
    const narration = (shot.narration || "").trim();
    const speech = narration ? Math.min(shot.duration, estimateNarrationSeconds(narration)) : 0;
    const entry = { id: shot.id, start, seconds: shot.duration, narration, speech: speech ? [start, start + speech] : null };
    start += shot.duration;
    return entry;
  });
};

// The render service's sidechain timing (services/video-render-service/app/media.py).
const DUCK_ATTACK_SECONDS = 0.08;
const DUCK_RELEASE_SECONDS = 0.45;

/**
 * Music gain over the film as `[seconds, gain]` breakpoints, where 1 is the
 * chosen volume: fades at both ends and ducks to BGM_DUCK_RATIO under narration.
 */
export const bgmEnvelope = (timeline) => {
  const total = timeline.reduce((sum, entry) => sum + entry.seconds, 0);
  if (!total) return [];
  const fadeIn = Math.min(0.6, total / 3);
  const fadeOut = Math.min(1.5, total / 2);
  const ducks = [];
  timeline.forEach(({ speech }) => {
    if (!speech) return;
    const last = ducks.at(-1);
    if (last && speech[0] <= last[1] + DUCK_RELEASE_SECONDS) last[1] = Math.max(last[1], speech[1]);
    else ducks.push([...speech]);
  });
  const duckAt = (t) => ducks.reduce((gain, [start, end]) => {
    const attackEnd = start + DUCK_ATTACK_SECONDS;
    let value = 1;
    if (t >= start && t < attackEnd) value = 1 - ((t - start) / DUCK_ATTACK_SECONDS) * (1 - BGM_DUCK_RATIO);
    else if (t >= attackEnd && t <= end) value = BGM_DUCK_RATIO;
    else if (t > end && t < end + DUCK_RELEASE_SECONDS) {
      value = BGM_DUCK_RATIO + ((t - end) / DUCK_RELEASE_SECONDS) * (1 - BGM_DUCK_RATIO);
    }
    return Math.min(gain, value);
  }, 1);
  const fadeAt = (t) => Math.min(1, t / fadeIn, (total - t) / fadeOut);
  const times = new Set([0, fadeIn, total - fadeOut, total]);
  ducks.forEach(([start, end]) => {
    [start, start + DUCK_ATTACK_SECONDS, end, end + DUCK_RELEASE_SECONDS].forEach((t) => times.add(t));
  });
  return [...times]
    .filter((t) => t >= 0 && t <= total)
    .sort((a, b) => a - b)
    .map((t) => [t, Math.max(0, fadeAt(t) * duckAt(t))]);
};

export const storyboardNeedsRender = (storyboard, segmentCount) => {
  if (!storyboard) return false;
  if (typeof segmentCount === "number" && segmentCount !== 1) return true;
  if (storyboard.global?.transition === "fade") return true;
  if (storyboard.global?.bgm) return true;
  return Boolean(storyboard.shots?.some(
    (shot) => isImageShot(shot) || Boolean((shot.narration || "").trim()) || Boolean(shot.onScreenText?.length)
  ));
};

export const shotSummary = (shot) => {
  if (isImageShot(shot)) return "靜態圖幕";
  if (isScriptShot(shot)) return "腳本幕";
  return `${SHOT_SIZE_LABELS[shot.shotSize]} · ${ANGLE_LABELS[shot.angle]} · ${CAMERA_LABELS[shot.camera]}`;
};

const newShotId = (shots) => {
  const used = new Set(shots.map((shot) => shot.id));
  let index = shots.length + 1;
  while (used.has(`s${index}`)) index += 1;
  return `s${index}`;
};

export const createShot = (shots) => ({
  id: newShotId(shots),
  source: "generate",
  uploadId: null,
  imageJobId: null,
  title: null,
  script: null,
  scriptOriginal: null,
  references: [],
  startFrameUploadId: null,
  duration: 3,
  shotSize: "medium",
  angle: "eye-level",
  camera: "static",
  action: "",
  environment: "",
  narration: "",
  onScreenText: [],
  characterIds: [],
  cut: false,
});

// Mirrors api/_shared/videoStoryboard.js: only a shot that starts a fresh segment has its own start frame.
export const canHaveStartFrame = (shot, index) => !isImageShot(shot) && (index === 0 || shot.cut);

export const SCRIPT_DOCUMENT_EXTENSIONS = Object.freeze(["docx", "txt", "md"]);
export const SCRIPT_DOCUMENT_ACCEPT = SCRIPT_DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",");
export const SOURCE_DOCUMENT_EXTENSIONS = Object.freeze(["docx", "txt", "md", "pdf"]);
export const SOURCE_DOCUMENT_ACCEPT = SOURCE_DOCUMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",");

export const SEND_MODE_LABELS = Object.freeze({
  single: "單一提示詞",
  multi: "原生多鏡頭",
  merged: "合併成一段帶時間碼的提示詞",
});

// Mirrors api/_shared/videoStoryboard.js: a Kling element is a frontal image plus 1-3 references.
export const MAX_CHARACTERS = 3;
export const MIN_CHARACTER_IMAGES = 2;
export const MAX_CHARACTER_IMAGES = 4;
export const MAX_CHARACTER_IMAGE_BYTES = 10 * 1024 * 1024;

export const newCharacterId = (characters) => {
  const used = new Set(characters.map((character) => character.id));
  let index = characters.length + 1;
  while (used.has(`c${index}`)) index += 1;
  return `c${index}`;
};

const IMAGE_LABEL_REFERENCES = /@(Image[1-9]\d?)(?!\d)/gi;

/** `@ImageN` labels the script shots reference, normalized to `ImageN`. */
export const scriptImageLabels = (storyboard) => {
  const labels = new Set();
  for (const shot of storyboard.shots) {
    for (const match of (shot.script || "").matchAll(IMAGE_LABEL_REFERENCES)) {
      labels.add(`Image${match[1].slice(5)}`);
    }
  }
  return [...labels].sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)));
};

const segmentNumbers = (segments) => segments.map((segment) => segment.index + 1).join("、");

/** How the segment requests use character references, or null when there are none. */
export const characterModeLabel = (segments, family) => {
  if (!segments) return null;
  const withElements = segments.filter((segment) => segment.compiled.characterMode === "elements");
  const asText = segments.filter((segment) => segment.compiled.characterMode === "text");
  if (!withElements.length && !asText.length) return null;
  if (!asText.length) {
    const ids = new Set(
      withElements.flatMap((segment) => segment.compiled.elements.map((element) => element.characterId))
    );
    return `以 ${ids.size} 個角色參考圖送出`;
  }
  if (family?.startsWith("minimax")) return "MiniMax 不使用角色參考圖，角色以文字描述送出";
  if (!withElements.length) return "沒有首影格，不使用角色參考圖，角色以文字描述送出";
  return `第 ${segmentNumbers(asText)} 段沒有首影格，角色以文字描述送出；其餘段使用角色參考圖`;
};

/** How one segment starts, for segment headers and the request preview. */
export const segmentStartLabel = (segment) => {
  if (segment.chained) return "接續上一段最後一格";
  if (segment.index === 0) return segment.mode === "i2v" ? "從首影格開始" : "從文字開始";
  return segment.mode === "i2v" ? "場景轉換，從首影格開始" : "場景轉換，從文字開始";
};

/** Footer summary of how the storyboard is sent. */
export const sendModeLabel = (segments, needsRender = false) => {
  if (!segments) return "檢查中…";
  if (segments.length === 0) return "純靜態圖幕，直接合成影片（不消耗影片額度）";
  if (segments.length === 1) {
    const base = SEND_MODE_LABELS[segments[0].compiled.sendMode];
    return needsRender ? `${base} · 自動合成旁白與字幕` : base;
  }
  return needsRender ? `分 ${segments.length} 段生成，自動合成成片` : `分 ${segments.length} 段生成，依序播放`;
};

/** Segments keyed by their first shot id; empty for a single segment. */
export const segmentStarts = (segments) =>
  new Map(segments && segments.length > 1 ? segments.map((segment) => [segment.shotIds[0], segment]) : []);
