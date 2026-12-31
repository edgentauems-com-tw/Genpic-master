import { IMAGE_QUALITY_LABELS } from "@/config";
import { IMAGE_PURPOSE_OPTIONS } from "@/lib/imagePurposes";
import { LANGUAGE_OPTIONS } from "@/lib/imageTextLanguage";
import { cn } from "@/lib/utils";
import { ChevronDown, SlidersHorizontal } from "@/components/icons/lucideControls";
import { InputGroupButton } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMPOSER_SETTING } from "@/components/create/createComposerStyles";

const ASPECT_RATIO_OPTIONS = [
  { id: "16:9", label: "16:9" },
  { id: "4:3", label: "4:3" },
  { id: "1:1", label: "1:1" },
  { id: "9:16", label: "9:16" },
];

const TRIGGER_CLASS = cn(COMPOSER_SETTING,
  "w-auto shrink-0 focus-visible:ring-offset-0 @max-md:px-2 @max-md:[&>svg]:hidden [&>svg]:size-3.5");

function SettingSelect({ label, compact, showLabel = false, value, onChange, options, disabled }) {
  return (
    <Select value={value ?? undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label={label} className={compact ? "h-11 gap-2 rounded-xl border-0 shadow-none hover:bg-muted lg:h-10" : TRIGGER_CLASS}>
        {(compact || showLabel) && <span className="mr-auto font-normal text-muted-foreground">{label}</span>}
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function ChatSettingsBar({ compact, settings, quality, supportedQualities, onChange, disabled }) {
  const controls = (
    <>
      <SettingSelect
        label="比例"
        compact={compact}
        value={settings.aspectRatio}
        onChange={(aspectRatio) => onChange({ aspectRatio })}
        options={ASPECT_RATIO_OPTIONS}
        disabled={disabled}
      />
      <SettingSelect
        label="圖中文字"
        compact={compact}
        value={settings.imageLanguage}
        onChange={(imageLanguage) => onChange({ imageLanguage })}
        options={LANGUAGE_OPTIONS.map((option) => ({ id: option.id, label: option.shortLabel }))}
        disabled={disabled}
      />
      <SettingSelect
        label="用途"
        compact={compact}
        value={settings.purpose}
        onChange={(purpose) => onChange({ purpose })}
        options={IMAGE_PURPOSE_OPTIONS}
        disabled={disabled}
      />
      {supportedQualities.length > 0 && (
        <SettingSelect
          label="品質"
          compact={compact}
          showLabel
          value={quality}
          onChange={(nextQuality) => onChange({ quality: nextQuality })}
          options={supportedQualities.map((id) => ({ id, label: IMAGE_QUALITY_LABELS[id] || id }))}
          disabled={disabled}
        />
      )}
    </>
  );
  if (!compact) return controls;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <InputGroupButton size="sm" disabled={disabled} aria-label="圖片設定"
          className="size-11 shrink-0 gap-1 rounded-full text-muted-foreground hover:text-foreground @sm:w-auto lg:h-9">
          <SlidersHorizontal className="size-4 @sm:hidden" aria-hidden="true" />
          <span className="hidden @sm:inline">{settings.aspectRatio}</span>
          <ChevronDown className="hidden size-3.5 @sm:block" aria-hidden="true" />
        </InputGroupButton>
      </PopoverTrigger>
      <PopoverContent aria-label="圖片設定" side="top" align="end" sideOffset={12} collisionPadding={12}
        className="max-h-(--radix-popover-content-available-height) w-64 overflow-y-auto rounded-2xl p-1.5 shadow-lg">
        {controls}
      </PopoverContent>
    </Popover>
  );
}
