const { parse } = require("partial-json");
const { createJobProgress } = require("./jobProgress");

const PREVIEW_TEXT = 160;

const lastKey = (value) => {
  const keys = value && typeof value === "object" ? Object.keys(value) : [];
  return keys[keys.length - 1];
};

/**
 * The shots of a partial agent reply that are complete. The last parsed shot
 * may still be streaming, unless a later key shows the list was closed.
 */
const finishedShots = (text, titles) => {
  let data;
  try {
    data = parse(text);
  } catch {
    // The reply has not produced a parsable prefix yet.
    return [];
  }
  const shots = data?.storyboard?.shots;
  if (!Array.isArray(shots)) return [];
  const closed = lastKey(data) !== "storyboard" || lastKey(data.storyboard) !== "shots";
  return (closed ? shots : shots.slice(0, -1)).map((shot, index) => ({
    title: (typeof shot?.title === "string" && shot.title) || titles[index] || null,
    duration: Number.isInteger(shot?.duration) ? shot.duration : null,
    text: String(shot?.script || shot?.action || "").slice(0, PREVIEW_TEXT),
  }));
};

/**
 * Job progress that also follows the streamed storyboard: the first text moves
 * the job from thinking to writing, and each write lists the shots the model
 * has finished so far.
 */
const createStoryboardProgress = ({ save }) => {
  let text = "";
  let titles = [];
  let expectedShots = null;
  const progress = createJobProgress({
    name: "video-storyboard-jobs",
    save,
    details: () => ({ shots: finishedShots(text, titles), expectedShots }),
  });
  return {
    ...progress,
    expectShots({ count = null, sceneTitles = [] }) {
      expectedShots = count;
      titles = sceneTitles;
      progress.changed();
    },
    text(delta) {
      const started = Boolean(text);
      text += delta;
      if (started) progress.changed();
      else progress.advance("writing");
    },
    restart() {
      text = "";
      progress.restart();
      progress.advance("thinking");
    },
  };
};

module.exports = { createStoryboardProgress, finishedShots };
