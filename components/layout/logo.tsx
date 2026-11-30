import Image from "next/image";

export default function Logo() {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/logo-dna.png"
        alt="DNA AI Logo"
        width={40}
        height={40}
        className="h-10 w-10 rounded-md object-contain"
      />

      <div>
        <span className="block text-base font-bold tracking-tight text-foreground">
          DNA AI
        </span>
        <span className="block text-xs text-muted-foreground">
          Workspace Platform
        </span>
      </div>
    </div>
  );
}
