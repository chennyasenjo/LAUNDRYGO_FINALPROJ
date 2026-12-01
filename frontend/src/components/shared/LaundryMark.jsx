export default function LaundryMark({ size = 32, className = "" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="50" cy="51" r="46.5" fill="#0F172A" opacity="0.08" />
      <circle cx="50" cy="49.5" r="46.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />

      <path
        d="M27 68c-6-7-9-16-7-25 2-9 8-17 17-22"
        fill="none"
        stroke="#168FCF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M34 25c9-7 21-9 32-5 8 3 14 8 18 15"
        fill="none"
        stroke="#43B7ED"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M83 47c2 10-2 21-10 28"
        fill="none"
        stroke="#128FD0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M31 77c5 4 11 6 18 7"
        fill="none"
        stroke="#83D9F7"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <path d="M26 25c0 3-2 4-2 6a2 2 0 1 0 4 0c0-2-2-3-2-6Z" fill="#39AEE5" />
      <path d="M75 26c0 2-1.5 3.5-1.5 5a1.8 1.8 0 1 0 3.6 0c0-1.5-2.1-3-2.1-5Z" fill="#74D3F2" />
      <circle cx="18.5" cy="53" r="1.7" fill="#1C9BD8" />
      <circle cx="81.5" cy="62" r="1.6" fill="#28A8E5" />
      <circle cx="35" cy="18.5" r="1.3" fill="#65CFF2" />
      <circle cx="66" cy="82" r="1.4" fill="#1C9BD8" />

      <rect x="30" y="27" width="40" height="49" rx="6" fill="#16383A" />
      <path d="M35 32h30v8H35z" fill="#1B494C" />
      <path d="M38 36h12" stroke="#8AA5A6" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="59" cy="36" r="1.7" fill="#9FE5F5" />
      <circle cx="64" cy="36" r="1.7" fill="#43B7ED" />

      <circle cx="50" cy="57" r="15" fill="#DDF5FA" stroke="#A8DDE8" strokeWidth="1.5" />
      <circle cx="50" cy="57" r="12" fill="#ECFAFC" />
      <path d="M39 59c4-3 8-3 11 0 4 3 8 4 12 1v7H39Z" fill="#39B6E9" />
      <path d="M39 63c4-2 8-2 11 1 4 3 8 3 12 0v3H39Z" fill="#087FC2" opacity="0.82" />
      <path d="M40 59c3-2 6-2 9 0 4 3 8 4 12 1" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />

      <path d="M59 45l1.5 3.7 3.8 1.4-3.8 1.5-1.5 3.7-1.4-3.7-3.8-1.5 3.8-1.4Z" fill="#FFFFFF" />
      <path d="M67 51l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" fill="#65CFF2" />
    </svg>
  );
}
