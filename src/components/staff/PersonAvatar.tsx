/** Round avatar with initials fallback. `<PersonAvatar name="Jane Doe" url={avatar} />` */
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function initialsOf(name: string | null | undefined) {
  return (
    (name ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function PersonAvatar({ name, url, className }: { name: string | null | undefined; url?: string | null; className?: string }) {
  return (
    <Avatar className={cn("h-10 w-10", className)}>
      <AvatarImage src={url || undefined} alt="" />
      <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">{initialsOf(name)}</AvatarFallback>
    </Avatar>
  );
}
