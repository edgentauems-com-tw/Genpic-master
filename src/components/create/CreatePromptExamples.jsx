import { useId } from "react";
import { ArrowRight } from "@/components/icons/lucideControls";

const examples = [
  {
    name: "山線慢旅",
    colors: ["#ece2ce", "#f29c69", "#a296b5", "#596889", "#253b61"],
    image: ["主視覺", "做一張「山線慢旅」的旅行海報，以靛藍山稜和一輪旭日為主角。"],
    video: ["開場片", "規劃「山線慢旅」的開場片：鏡頭從靛藍山稜緩緩拉遠，最後停在日出。"],
  },
  {
    name: "茶山散步",
    colors: ["#e2e7c9", "#f1ca73", "#a5b581", "#698d72", "#234f4b"],
    image: ["資訊圖", "做一張茶山散步資訊圖，整理半日行程、步道特色與交通方式。"],
    video: ["形象短片", "拍一段茶山散步形象短片，鏡頭沿茶田上升，帶出山間薄霧。"],
  },
  {
    name: "島嶼來信",
    colors: ["#f6ded7", "#fb9a87", "#bc97ae", "#786992", "#3f3d60"],
    image: ["活動卡", "設計一張「島嶼來信」展覽活動卡，用柔和的珊瑚色與留白呈現展覽日期。"],
    video: ["活動預告", "做一支「島嶼來信」活動預告，從海面切到手寫明信片。"],
  },
];

function Landscape({ colors, frame }) {
  const skyId = useId();
  const [sky, sun, far, middle, near] = colors;
  return (
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="aspect-video max-h-28 w-full" aria-hidden="true">
      <defs>
        <linearGradient id={skyId} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={far} />
        </linearGradient>
      </defs>
      <path fill={`url(#${skyId})`} d="M0 0h640v360H0z" />
      <circle cx={465 - frame * 54} cy={119 - frame * 13} r={48 + frame * 9} fill={sun} />
      <path fill={far} d="m0 222 79-55 40 22 61-52 46 31 77-77 57 47 35-13 79 62 49-35 117 72v136H0z" />
      <path fill={middle} d="m0 222 112 37 72-39 51 6 48-48 104 74 63-4 64-26 126 59v79H0z" />
      <path fill={near} d="m0 209 70 43 56 22 62-13 55 48 45 1 111-43 48 1 68-32 125 44v80H0z" />
      <path d="M0 339c84-16 123 12 193-14s121-6 160-17 63-33 123-30 92 17 164 9" fill="none" stroke={sky} strokeWidth="1.5" opacity=".57" />
      <path d="M0 350c84-16 131 11 201-15s121-6 160-17 63-33 123-30 92 17 164 9" fill="none" stroke={sky} opacity=".31" />
    </svg>
  );
}

export default function CreatePromptExamples({ mode, disabled, onSuggest }) {
  return (
    <section aria-label="提示詞範例">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <h2 className="font-semibold">提示詞範例</h2>
        {disabled && <span>清空輸入框後可套用</span>}
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {examples.map((example, index) => {
          const [kind, prompt] = example[mode];
          return (
            <li key={example.name} className="min-w-0">
              <button type="button" data-prompt-suggestion disabled={disabled} title={prompt} onClick={() => onSuggest(prompt)}
                className="block w-full touch-manipulation overflow-hidden rounded-xl border border-border bg-card text-left press-feedback enabled:hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70">
                <Landscape colors={example.colors} frame={mode === "video" ? index : 0} />
                <span className="flex min-h-10 items-center justify-between gap-1 px-2 text-xs font-medium lg:px-3 lg:text-sm">
                  <span className="truncate">{example.name}<span className="sr-only lg:not-sr-only">・{kind}</span></span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
