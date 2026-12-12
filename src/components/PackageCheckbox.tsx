import { Check } from "lucide-react";
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox";

interface PackageCheckboxProps {
  checked: boolean;
  live: boolean;
  onChange: () => void;
}

export function PackageCheckbox({
  checked,
  live,
  onChange,
}: PackageCheckboxProps) {
  if (live) {
    return (
      <Checkbox
        size="sm"
        shape="circle"
        color="#007AFF"
        label=""
        checked={checked}
        onChange={onChange}
      />
    );
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      className={`flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-full transition-colors outline-none ${
        checked
          ? "bg-[#007AFF] text-white shadow-[0_1px_3px_rgba(0,122,255,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.35)]"
          : "border border-black/15 bg-black/[0.05] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] dark:border-white/20 dark:bg-white/[0.1]"
      }`}
    >
      {checked && <Check size={11} strokeWidth={3} />}
    </button>
  );
}
