interface DynamicLogoProps {
  dark?: boolean;
}

export default function DynamicLogo({ dark = false }: DynamicLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`font-semibold text-lg sm:text-xl tracking-tight ${
          dark ? "text-slate-900" : "text-white"
        }`}
      >
        Skylent Education
      </span>
    </div>
  );
}
