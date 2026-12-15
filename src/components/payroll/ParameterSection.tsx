import { useId, useState } from "react";
import {
  Pencil,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Sun,
  SlidersHorizontal,
} from "lucide-react";
import type { PayrollParamKey, PayrollParams } from "./payrollUtils";

export interface ParameterItem {
  label: string;
  key: PayrollParamKey;
  step: string;
  unit: string;
  max: number;
}

interface ParameterSectionProps {
  title: string;
  description: string;
  type: "earnings" | "deductions";
  items: ParameterItem[];
  params: PayrollParams;
  synced: PayrollParams;
  overridden: Record<string, boolean>;
  loading: boolean;
  disabled: boolean;
  onChange: (key: PayrollParamKey, value: number) => void;
  onOverride: (key: PayrollParamKey) => void;
  onReset: (key: PayrollParamKey) => void;
  onResetAll: (keys: PayrollParamKey[]) => void;
  fieldHelperText?: Record<string, string>;
  fieldMaxLimits?: Record<string, number>;
}

interface ParameterGroup {
  title: string;
  description: string;
  icon: typeof CalendarDays;
  keys: PayrollParamKey[];
}

export default function ParameterSection({
  title,
  description,
  type,
  items,
  params,
  synced,
  overridden,
  loading,
  disabled,
  onChange,
  onOverride,
  onReset,
  onResetAll,
  fieldHelperText,
  fieldMaxLimits,
}: ParameterSectionProps) {
  const isEarnings = type === "earnings";

  const modifiedKeys = items
    .filter(
      (item) => overridden[item.key] && params[item.key] !== synced[item.key],
    )
    .map((item) => item.key);

  const regularWorkKeys: PayrollParamKey[] = [
    "daysWorked",
    "overtimeHours",
    "sundayHours",
    "approvedLeaveHours",
  ];

  const holidayWorkKeys: PayrollParamKey[] = [
    "regularHolidayHours",
    "regularHolidaySundayHours",
    "unworkedRegularHolidayDays",
    "specialNonWorkingHours",
    "specialHolidaySundayHours",
  ];

  const groups: ParameterGroup[] = isEarnings
    ? [
        {
          title: "Regular work",
          description:
            "Ordinary workdays, overtime, Sunday work, and approved leave.",
          icon: CalendarDays,
          keys: regularWorkKeys,
        },
        {
          title: "Holiday work",
          description:
            "Holiday attendance and pay breakdowns. Sunday hours are included in the corresponding holiday totals.",
          icon: Sun,
          keys: holidayWorkKeys,
        },
      ]
    : [
        {
          title: "Deductions and adjustments",
          description: "Attendance deductions and other payroll adjustments.",
          icon: SlidersHorizontal,
          keys: items.map((item) => item.key),
        },
      ];

  const groupedKeys = groups.flatMap((group) => group.keys);

  // Keep any additional fields visible rather than silently omitting them.
  const ungroupedItems = items.filter(
    (item) => !groupedKeys.includes(item.key),
  );

  const renderField = (item: ParameterItem) => {
    const customMax = fieldMaxLimits?.[item.key];
    const effectiveMax = customMax !== undefined ? customMax : item.max;

    return (
      <ParameterField
        key={item.key}
        item={{ ...item, max: effectiveMax }}
        value={params[item.key]}
        syncedValue={synced[item.key]}
        isOverridden={Boolean(overridden[item.key])}
        loading={loading}
        disabled={disabled}
        helperText={fieldHelperText?.[item.key]}
        onChange={(value) => onChange(item.key, value)}
        onOverride={() => onOverride(item.key)}
        onReset={() => onReset(item.key)}
      />
    );
  };

  return (
    <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Main section header */}
      <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {isEarnings ? (
            <TrendingUp size={16} className="text-emerald-600 shrink-0" />
          ) : (
            <TrendingDown size={16} className="text-rose-500 shrink-0" />
          )}

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>

        {modifiedKeys.length > 0 && !disabled && (
          <button
            type="button"
            onClick={() => onResetAll(modifiedKeys)}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:text-amber-950 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600 rounded"
          >
            <RotateCcw size={12} />
            Reset {modifiedKeys.length} edited
          </button>
        )}
      </div>

      <div className="p-4 space-y-6">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const groupItems = items.filter((item) =>
            group.keys.includes(item.key),
          );

          if (groupItems.length === 0) return null;

          return (
            <div key={group.title}>
              {/* Group heading */}
              <div className="flex items-start gap-2 mb-4">
                <div className="mt-0.5 rounded-md bg-slate-100 p-1.5 text-slate-500">
                  <GroupIcon size={14} />
                </div>

                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    {group.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {group.description}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5 pl-0 sm:pl-1">
                {groupItems.map(renderField)}
              </div>
            </div>
          );
        })}

        {/* Additional fields not covered by the predefined groups */}
        {ungroupedItems.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <SlidersHorizontal size={14} className="text-slate-500" />
              <h4 className="text-sm font-bold text-slate-800">Other inputs</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-5">
              {ungroupedItems.map(renderField)}
            </div>
          </div>
        )}

        {/* Editing guidance */}
        {!disabled && (
          <div className="border-t border-slate-100 pt-3 flex items-start gap-2">
            <Pencil size={12} className="text-slate-400 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-500">
              Values are taken from system records by default. Select{" "}
              <span className="font-semibold text-slate-700">Edit</span> to
              manually adjust a value. You can reset an edited value to its
              system-record value.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

interface ParameterFieldProps {
  item: ParameterItem;
  value: number;
  syncedValue: number;
  isOverridden: boolean;
  loading: boolean;
  disabled: boolean;
  helperText?: string;
  onChange: (value: number) => void;
  onOverride: () => void;
  onReset: () => void;
}

function ParameterField({
  item,
  value,
  syncedValue,
  isOverridden,
  loading,
  disabled,
  helperText,
  onChange,
  onOverride,
  onReset,
}: ParameterFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue && !focused) {
    setPrevValue(value);
    setText(String(value));
  }

  const trimmed = text.trim();
  const parsed = trimmed === "" ? NaN : Number(trimmed);

  const error =
    trimmed === ""
      ? "Enter a value (0 if none)"
      : Number.isNaN(parsed)
        ? "Enter a valid number"
        : parsed < 0
          ? "Cannot be negative"
          : parsed > item.max
            ? `Cannot exceed maximum (${item.max})`
            : null;

  const isModified = isOverridden && value !== syncedValue;
  const editable = isOverridden && !disabled;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5 min-h-5 gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-slate-700">
          {item.label}
        </label>

        {!disabled &&
          (isOverridden ? (
            <button
              type="button"
              onClick={onReset}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-amber-600"
            >
              <RotateCcw size={11} />
              {isModified ? "Reset" : "Cancel"}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOverride}
              aria-label={`Edit ${item.label} manually`}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-amber-800 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-amber-600"
            >
              <Pencil size={11} />
              Edit
            </button>
          ))}
      </div>

      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={item.step}
          min={0}
          max={item.max}
          value={text}
          readOnly={!editable}
          aria-invalid={editable && error ? true : undefined}
          aria-describedby={editable && error ? errorId : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onWheel={(event) => event.currentTarget.blur()}
          onChange={(event) => {
            const raw = event.target.value;
            setText(raw);

            const number = raw.trim() === "" ? NaN : Number(raw);

            if (!Number.isNaN(number) && number >= 0 && number <= item.max) {
              onChange(number);
            }
          }}
          className={`w-full h-10 border pl-3 pr-14 rounded-lg font-mono text-sm font-semibold transition-colors ${
            loading ? "animate-pulse" : ""
          } ${
            editable && error
              ? "border-rose-400 bg-rose-50/40 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-200"
              : editable
                ? "border-amber-300 bg-amber-50/30 text-slate-900 focus:outline-none focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/15"
                : "border-slate-200 bg-slate-50/50 text-slate-800 focus:outline-none"
          }`}
        />

        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
          {item.unit}
        </span>
      </div>

      <div className="mt-1 min-h-4 text-xs">
        {editable && error ? (
          <p id={errorId} role="alert" className="text-rose-600 font-medium">
            {error}
          </p>
        ) : isModified ? (
          <p className="text-amber-800">
            <span className="font-semibold">Manually adjusted</span>
            <span className="text-slate-500">
              {" "}
              · System value: {syncedValue} {item.unit}
            </span>
          </p>
        ) : helperText ? (
          <p className="text-amber-800 font-medium">{helperText}</p>
        ) : !isOverridden ? (
          <p className="text-slate-400">From system records</p>
        ) : null}
      </div>
    </div>
  );
}
