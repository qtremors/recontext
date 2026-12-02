import Image from "next/image";

export const LOGO_SRC = "/recontext.svg";

export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return <Image src={LOGO_SRC} alt="" width={size} height={size} className={className} priority unoptimized />;
}
