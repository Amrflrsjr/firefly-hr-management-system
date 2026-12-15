export type PayPeriodType = "15th" | "30th";

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  dailySalary: number;
  dailyAllowance: number;
  hasGovernmentDeductions?: boolean;
  deductionType?: string;
  isAdmin?: boolean;
}

export interface PayrollParams {
  daysWorked: number;
  approvedLeaveHours: number;
  overtimeHours: number;

  sundayHours: number;

  regularHolidayHours: number;
  regularHolidaySundayHours: number;

  specialNonWorkingHours: number;
  specialHolidaySundayHours: number;

  unworkedRegularHolidayDays: number;

  lateHours: number;
  undertimeHours: number;
  absentDays: number;
  cashAdvanceDeduction: number;
}

export type PayrollParamKey = keyof PayrollParams;

export const EMPTY_PARAMS: PayrollParams = {
  daysWorked: 0,
  approvedLeaveHours: 0,
  overtimeHours: 0,

  sundayHours: 0,

  regularHolidayHours: 0,
  regularHolidaySundayHours: 0,

  specialNonWorkingHours: 0,
  specialHolidaySundayHours: 0,

  unworkedRegularHolidayDays: 0,

  lateHours: 0,
  undertimeHours: 0,
  absentDays: 0,
  cashAdvanceDeduction: 0,
};

export function normalizeParams(data: unknown): PayrollParams {
  const src = (data ?? {}) as Record<string, unknown>;
  const out = { ...EMPTY_PARAMS };

  (Object.keys(out) as PayrollParamKey[]).forEach((key) => {
    if (key === "cashAdvanceDeduction") {
      out[key] = 0;
    } else {
      out[key] = Number(src[key]) || 0;
    }
  });

  return out;
}

export const AMOUNT_KEYS = [
  "dailySalary",
  "basicPay",
  "overtimePay",
  "sundayPay",
  "regularHolidayPay",
  "specialHolidayPay",
  "leavePay",
  "grossEarnings",
  "lateDeduction",
  "undertimeDeduction",
  "absentDeduction",
  "cashAdvanceDeduction",
  "sssDeduction",
  "philHealthDeduction",
  "pagIbigDeduction",
  "governmentContributions",
  "totalDeductions",
  "netReceivable",
] as const;

export type PayrollAmounts = Record<(typeof AMOUNT_KEYS)[number], number>;

export interface PaySlipHistoryItem extends PayrollAmounts {
  id: number;
  payPeriod: string;
  payPeriodEnd: string;
}

export function pickAmounts(src: Partial<PayrollAmounts>): PayrollAmounts {
  const out = {} as PayrollAmounts;
  AMOUNT_KEYS.forEach((k) => {
    out[k] = src[k] ?? 0;
  });
  return out;
}

export const PERIOD_LABEL: Record<PayPeriodType, string> = {
  "15th": "15th Pay Period",
  "30th": "End of Month",
};

const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

/** Actual calendar range of a cutoff for the month containing `ref`. */
export function getPeriodRange(type: PayPeriodType, ref = new Date()) {
  const y = ref.getFullYear();
  const m = ref.getMonth();

  if (type === "15th") {
    const prev = new Date(y, m - 1, 1);
    // Calculate the 2nd-to-last day of the previous month
    const lastDayPrevMonth = daysInMonth(prev.getFullYear(), prev.getMonth());
    const startDay = lastDayPrevMonth - 1;

    return {
      start: new Date(prev.getFullYear(), prev.getMonth(), startDay),
      end: new Date(y, m, 13),
    };
  }

  // Calculate the 2nd-to-last day of the current month
  const lastDayOfMonth = daysInMonth(y, m);
  const endDay = lastDayOfMonth - 2;

  return { start: new Date(y, m, 14), end: new Date(y, m, endDay) };
}

export function formatPeriodRange(type: PayPeriodType, ref = new Date()) {
  const { start, end } = getPeriodRange(type, ref);
  const f = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
  });
  return `${f.format(start)} – ${f.format(end)}, ${end.getFullYear()}`;
}

export function findCurrentRecord<
  T extends { payPeriod: string; payPeriodEnd: string },
>(items: T[], type: PayPeriodType): T | undefined {
  const month = new Date().getMonth();
  return items.find((p) => {
    const label = p.payPeriod?.toLowerCase() ?? "";
    const matches =
      label.includes(type) ||
      (type === "30th" && label.includes("end of month"));
    return matches && new Date(p.payPeriodEnd).getMonth() === month;
  });
}

export const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function estimatePayroll(
  emp: Employee,
  p: PayrollParams,
  payPeriodType: PayPeriodType = "15th",
) {
  const dailyAllowance = emp.dailyAllowance || 0;
  const actualDailyRate = (emp.dailySalary || 0) + dailyAllowance;

  const basicPay = actualDailyRate * p.daysWorked;

  const overtimePay = (p.overtimeHours / 8.0) * actualDailyRate * 1.25;

  const sundayPay = (p.sundayHours / 8.0) * actualDailyRate * 1.3;

  const regularWeekdayHolidayHours = Math.max(
    0,
    p.regularHolidayHours - p.regularHolidaySundayHours,
  );

  const regularHolidayPay =
    (regularWeekdayHolidayHours / 8.0) * actualDailyRate * 2.0 +
    (p.regularHolidaySundayHours / 8.0) * actualDailyRate * 2.6 +
    p.unworkedRegularHolidayDays * actualDailyRate;

  const specialWeekdayHolidayHours = Math.max(
    0,
    p.specialNonWorkingHours - p.specialHolidaySundayHours,
  );

  const specialHolidayPay =
    (specialWeekdayHolidayHours / 8.0) * actualDailyRate * 1.3 +
    (p.specialHolidaySundayHours / 8.0) * actualDailyRate * 1.69;

  const leavePay = (p.approvedLeaveHours / 8.0) * actualDailyRate;

  const gross =
    basicPay +
    overtimePay +
    sundayPay +
    regularHolidayPay +
    specialHolidayPay +
    leavePay;

  const lateDeduction = (p.lateHours / 8.0) * actualDailyRate;
  const undertimeDeduction = (p.undertimeHours / 8.0) * actualDailyRate;

  // Preserve the existing absence deduction behavior.
  const absentDeduction = 0;

  let sss = 0;
  let philHealth = 0;
  let pagIbig = 0;

  if (emp.hasGovernmentDeductions) {
    const monthlySss = 720.0;
    const monthlyPhilHealth = 360.0;
    const monthlyPagIbig = 100.0;

    if (emp.deductionType === "Per Pay Period") {
      sss = monthlySss / 2.0;
      philHealth = monthlyPhilHealth / 2.0;
      pagIbig = monthlyPagIbig / 2.0;
    } else if (emp.deductionType === "Every 15th Pay Period") {
      if (payPeriodType === "15th") {
        sss = monthlySss;
        philHealth = monthlyPhilHealth;
        pagIbig = monthlyPagIbig;
      }
    } else if (payPeriodType !== "15th") {
      sss = monthlySss;
      philHealth = monthlyPhilHealth;
      pagIbig = monthlyPagIbig;
    }
  }

  const govt = sss + philHealth + pagIbig;

  const deductions =
    lateDeduction +
    undertimeDeduction +
    absentDeduction +
    p.cashAdvanceDeduction +
    govt;

  const rawNet = gross - deductions;

  return {
    basicPay: round2(basicPay),
    overtimePay: round2(overtimePay),
    sundayPay: round2(sundayPay),
    regularHolidayPay: round2(regularHolidayPay),
    specialHolidayPay: round2(specialHolidayPay),
    leavePay: round2(leavePay),

    lateDeduction: round2(lateDeduction),
    undertimeDeduction: round2(undertimeDeduction),
    absentDeduction: round2(absentDeduction),
    cashAdvance: round2(p.cashAdvanceDeduction),

    govt: round2(govt),
    sss: round2(sss),
    philHealth: round2(philHealth),
    pagIbig: round2(pagIbig),

    gross: round2(gross),
    deductions: round2(deductions),
    net: Math.max(0, round2(rawNet)),
    isNegative: rawNet < 0,
  };
}

export const HIGH_OVERTIME_HOURS = 30;
