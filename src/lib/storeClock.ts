export function getStoreYear(date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date));
}
