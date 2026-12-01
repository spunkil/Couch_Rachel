export const reasonLabels = {
  pain: "כאב",
  equipment_busy: "ציוד תפוס",
  difficulty: "קושי",
  no_time: "חוסר זמן",
  fatigue: "עייפות",
  coach_decision: "החלטת מאמנת",
  other: "אחר",
} as const;
export type Reason = keyof typeof reasonLabels;

export const exerciseStatusLabels: Record<string, string> = {
  pending: "ממתין",
  as_planned: "בוצע",
  partial: "חלקי",
  modified: "בשינוי",
  substituted: "הוחלף",
  skipped: "דולג",
};

export const sessionStatusLabels: Record<string, string> = {
  in_progress: "בביצוע",
  completed: "הושלם",
  partial: "חלקי",
};

export const fmtDate = (d: string | null) => (d ? d.split("T")[0].split("-").reverse().join("/") : "תאריך גמיש");
