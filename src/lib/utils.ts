import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { TechStack } from "../../worker/types"
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export function formatTechStack(stack: TechStack): string {
  return `Frontend: ${stack.frontend.framework} (${stack.frontend.language}) using ${stack.frontend.styling}
Backend: ${stack.backend.runtime} (${stack.backend.framework})
Database: ${stack.database.type} (${stack.database.orm})
Infrastructure: ${stack.infrastructure.provider} (${stack.infrastructure.type})`;
}