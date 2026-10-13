import logo from "@/assets/ceciz-logo.png";

export function Brand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <img
      src={logo}
      alt="CECIZ GO"
      width={1920}
      height={1040}
      className={`${compact ? "h-11 w-20 object-contain" : "h-20 w-40 object-contain"} ${className}`}
    />
  );
}

export default Brand;
