import Image from "next/image";

/** Full-bleed flat editorial illustration for the sign-in and get-started left indigo panel. */
export function LoginIllustration({ className }: { className?: string }) {
  return (
    <div
      className={`relative h-full min-h-[560px] w-full overflow-hidden bg-[#191158] ${className ?? ""}`}
    >
      <Image
        src="/brand/login-illustration.jpg"
        alt="Student working on a laptop at a desk"
        fill
        priority
        sizes="(min-width: 1024px) 44vw, 100vw"
        className="object-cover object-center"
      />
    </div>
  );
}
