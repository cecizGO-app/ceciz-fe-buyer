import logo from "@/assets/ceciz-logo.png";

export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <img
      src={logo}
      alt="CECIZ GO"
      width={1920}
      height={1040}
      className={`${compact ? "h-14 w-28 sm:h-16 sm:w-32 object-contain object-left" : "h-24 sm:h-28 w-full max-w-[220px] object-contain object-left"} drop-shadow-2xs transition-transform duration-200 hover:scale-[1.02] ${className}`}
    />
  );
}

export default Brand;
