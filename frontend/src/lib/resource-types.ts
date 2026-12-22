import {
  BookOpenText,
  ClipboardCheck,
  FileText,
  PenLine,
  type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/client";

export const resourceTypeMeta: Record<
  ResourceType,
  { label: ResourceType; Icon: LucideIcon }
> = {
  "Study note": { label: "Study note", Icon: BookOpenText },
  Guide: { label: "Guide", Icon: FileText },
  Essay: { label: "Essay", Icon: PenLine },
  "Revision notes": { label: "Revision notes", Icon: ClipboardCheck },
};

export function getResourceTypeMeta(type: string) {
  return (
    resourceTypeMeta[type as ResourceType] ?? resourceTypeMeta["Study note"]
  );
}