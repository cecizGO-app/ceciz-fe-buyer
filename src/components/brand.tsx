import logo from "@/assets/ceciz-logo.png";

export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <img
      src={logo}
      alt="CECIZ GO"
      width={1920}
      height={1040}
      className={`${compact ? "h-14 w-28 object-contain" : "h-24 w-48 sm:h-[100px] sm:w-52 object-contain"} drop-shadow-2xs transition-transform duration-200 hover:scale-[1.02] ${className}`}
    />
  );
}

export default Brand;
