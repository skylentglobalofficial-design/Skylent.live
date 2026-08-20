interface DynamicLogoProps {
  dark?: boolean;
}

export default function DynamicLogo({ dark = false }: DynamicLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/favicon.png"
        alt=""
        className="h-8 w-8 shrink-0 rounded-md object-contain"
      />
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
