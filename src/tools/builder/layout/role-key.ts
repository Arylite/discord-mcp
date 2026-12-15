/** How a layout names a role when comparing: case-insensitive, with a leading "@" ignored ("@everyone" kept). */
export function roleKey(name: string): string {
  return name.replace(/^@(?!everyone$)/i, "").toLowerCase();
}
