import type { FraktionKey } from "@/lib/types";

interface Props {
  photoUrl?: string | null;
  name: string;
  party: FraktionKey;
  size?: number;
  className?: string;
}

function initialsOf(name: string): string {
  return name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function MdbAvatar({
  photoUrl,
  name,
  party,
  size = 48,
  className,
}: Props) {
  const ring = `var(--color-${party})`;
  const style = {
    width: size,
    height: size,
    boxShadow: `0 0 0 2px ${ring}`,
  } as React.CSSProperties;

  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        loading="lazy"
        style={style}
        className={`rounded-full object-cover bg-[color:var(--color-paper-2)] ${className ?? ""}`.trim()}
      />
    );
  }

  return (
    <span
      aria-label={name}
      style={style}
      className={`rounded-full bg-[color:var(--color-paper-2)] flex items-center justify-center serif font-medium text-[color:var(--color-ink)] ${className ?? ""}`.trim()}
    >
      <span style={{ fontSize: size * 0.36 }}>{initialsOf(name)}</span>
    </span>
  );
}

export default MdbAvatar;
