import { useCallback } from "react";
import { MOOD_EMOJIS } from "@/lib/constants";

interface MoodSliderProps {
  value: number;
  onChange: (value: number) => void;
  lowLabel?: string;
  highLabel?: string;
  showEmoji?: boolean;
}

export function MoodSlider({
  value,
  onChange,
  lowLabel,
  highLabel,
  showEmoji = true,
}: MoodSliderProps) {
  const handleSelect = useCallback(
    (score: number) => {
      onChange(score);
    },
    [onChange]
  );

  const selectedMood = MOOD_EMOJIS.find((m) => m.score === value);

  return (
    <div className="w-full">
      {/* Selected emoji display */}
      {showEmoji && selectedMood && (
        <div className="flex flex-col items-center mb-4">
          <span className="text-[48px] leading-none">{selectedMood.emoji}</span>
          <span className="text-xl font-bold text-light-text dark:text-dark-text mt-2">
            {value}/10
          </span>
        </div>
      )}

      {/* Score pills */}
      <div className="flex flex-row justify-between px-1">
        {MOOD_EMOJIS.map((mood) => (
          <button
            key={mood.score}
            onClick={() => handleSelect(mood.score)}
            type="button"
            className={`w-[30px] h-[30px] rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              mood.score === value
                ? "bg-brand"
                : mood.score <= value
                ? "bg-brand/30"
                : "bg-light-bg dark:bg-dark-bg"
            }`}
          >
            <span
              className={`text-[13px] font-medium ${
                mood.score === value
                  ? "text-white"
                  : "text-light-text-secondary dark:text-dark-text-secondary"
              }`}
            >
              {mood.score}
            </span>
          </button>
        ))}
      </div>

      {/* Labels */}
      {(lowLabel || highLabel) && (
        <div className="flex flex-row justify-between mt-2 px-1">
          <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
            {lowLabel}
          </span>
          <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
            {highLabel}
          </span>
        </div>
      )}
    </div>
  );
}
