import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** shadcn/ui class combiner. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** A shallow copy of o without key k. */
export function omit<T extends object, K extends keyof T>(o: T, k: K): Omit<T, K> {
  return Object.fromEntries(Object.entries(o).filter(([key]) => key !== k)) as Omit<T, K>;
}
