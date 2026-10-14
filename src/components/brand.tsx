import logo from "@/assets/ceciz-logo.png";

export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <img
      src={logo}
      alt="CECIZ GO"
      width={1920}
      height={1040}
      className={`${compact ? "h-12 sm:h-14 w-32 sm:w-36 object-contain object-center" : "h-24 sm:h-28 w-auto max-w-[220px] object-contain object-center"} drop-shadow-2xs transition-transform duration-200 hover:scale-[1.02] ${className}`}
    />
  );
}

export default Brand;
