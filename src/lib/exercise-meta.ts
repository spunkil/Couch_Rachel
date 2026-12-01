export const measureLabels = {
  strength: "כוח",
  flexibility: "גמישות",
  cardio: "אירובי",
  skill: "מיומנות",
  bodyweight: "משקל גוף",
} as const;

export type MeasureType = keyof typeof measureLabels;

export const measureHint: Record<MeasureType, string> = {
  strength: "משקל, חזרות, סטים, RPE/RIR",
  flexibility: "זמן החזקה, צד, טווח תנועה",
  cardio: "זמן, מרחק, קצב",
  skill: "חזרות, זמן, רמת סיוע",
  bodyweight: "משקל ותאריך מדידה",
};

export const categories = ["חזה", "גב", "כתפיים", "זרועות", "רגליים", "ישבן", "בטן וליבה", "גוף מלא", "אירובי", "גמישות וניידות"];
