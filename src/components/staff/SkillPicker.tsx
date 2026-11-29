/**
 * Toggle chips for mechanic skills.
 *   <SkillPicker value={skills} onChange={setSkills} disabled={saving} />
 */
import { Check } from "lucide-react";
import { SPECIALIZATION_OPTIONS, toggleItem } from "@/components/mechanic/specializations";
import { cn } from "@/lib/utils";

interface SkillPickerProps {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  id?: string;
}

export function SkillPicker({ value, onChange, disabled, id }: SkillPickerProps) {
  // Keep skills saved earlier that are no longer in the standard list.
  const options = [...SPECIALIZATION_OPTIONS, ...value.filter((v) => !(SPECIALIZATION_OPTIONS as readonly string[]).includes(v))];
  return (
    <div id={id} className="flex flex-wrap gap-2" role="group" aria-label="Skills">
      {options.map((skill) => {
        const on = value.includes(skill);
        return (
          <button
            key={skill}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(toggleItem(value, skill))}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
              on
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {on && <Check className="h-3.5 w-3.5" aria-hidden />}
            {skill}
          </button>
        );
      })}
    </div>
  );
}
