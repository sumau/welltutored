// A Tutor has up to three teaching points, all optional. Each is either left
// blank or complete: a title of at least 2 characters and a body of at least
// 10. Only complete points are public ("How <name> teaches").
export type TeachingPoint = { title: string; body: string };

export const MAX_TEACHING_POINTS = 3;

export function isCompleteTeachingPoint(point: TeachingPoint) {
  return point.title.trim().length >= 2 && point.body.trim().length >= 10;
}

export function isBlankTeachingPoint(point: TeachingPoint) {
  return !point.title.trim() && !point.body.trim();
}

export function completeTeachingPoints(points: readonly TeachingPoint[]) {
  return points.filter(isCompleteTeachingPoint);
}
