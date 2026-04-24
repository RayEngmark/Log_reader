import type { SVGProps } from "react";

const base: SVGProps<SVGSVGElement> = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const FolderIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M1.5 4.5v7a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H7.5l-2-1.5h-3a1 1 0 0 0-1 1Z" />
  </svg>
);

export const FolderOpenIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M1.5 4.5a1 1 0 0 1 1-1h3l2 1.5h6a1 1 0 0 1 1 1V7H2.5l-1 5.5Z" />
    <path d="M1.5 12.5 2.5 7h12l-1 5.5a1 1 0 0 1-1 1h-11Z" />
  </svg>
);

export const FileIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M3.5 1.5h6l3 3v10a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5v-12a.5.5 0 0 1 .5-.5Z" />
    <path d="M9.5 1.5v3h3" />
  </svg>
);

export const SearchIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3.5 3.5" />
  </svg>
);

export const FilterIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M2 3.5h12l-4.5 5.5v4l-3 1.5v-5.5L2 3.5Z" />
  </svg>
);

export const LayersIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M8 2 1.5 5.5 8 9l6.5-3.5L8 2Z" />
    <path d="M1.5 10.5 8 14l6.5-3.5" />
  </svg>
);

export const WrapIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M2 4h12M2 8h9a2 2 0 0 1 0 4H9m0 0 1.5-1.5M9 12l1.5 1.5M2 12h4" />
  </svg>
);

export const SunIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" />
  </svg>
);

export const MoonIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a.5.5 0 0 0-.8-.4A6 6 0 1 0 13.4 10.3a.5.5 0 0 0-.4-.8Z" />
  </svg>
);

export const CloseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" />
  </svg>
);

export const ChevronRightIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);

export const ChevronDownIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="m3.5 6 4.5 4.5L12.5 6" />
  </svg>
);

export const PlusIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M8 3v10M3 8h10" />
  </svg>
);

export const CaseIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <text x="8" y="11" textAnchor="middle" fontSize="10" fontFamily="var(--font-ui)" fill="currentColor" stroke="none">Aa</text>
  </svg>
);

export const RegexIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <text x="8" y="11" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="currentColor" stroke="none">.*</text>
  </svg>
);

export const WordIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <text x="8" y="11" textAnchor="middle" fontSize="9" fontFamily="var(--font-ui)" fill="currentColor" stroke="none">ab</text>
    <path d="M2 13h12" />
  </svg>
);

export const ArrowUpIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
  </svg>
);

export const ArrowDownIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" />
  </svg>
);
