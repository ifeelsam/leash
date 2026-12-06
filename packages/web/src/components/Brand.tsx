import Link from "next/link";

export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden>
    <circle cx="22" cy="14" r="5.5" fill="#F2EEE5" />
    <path d="M 22 14 L 22 70 Q 22 82 34 82 L 60 82" stroke="#F2EEE5" strokeWidth="6" strokeLinecap="round" />
    <circle cx="76" cy="82" r="14" stroke="#F2EEE5" strokeWidth="6" />
  </svg>
);

export const Brand = () => (
  <Link href="/" className="flex items-center gap-2.5">
    <Mark />
    <span className="text-[22px] font-semibold tracking-[-0.045em]">leash</span>
  </Link>
);
