type CasaVerLogoProps = {
  className?: string;
};

export function CasaVerLogo({ className = "h-10 w-14" }: CasaVerLogoProps) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Contorno externo do olho */}
      <path
        d="M8 42C22 18 41 8 60 8C79 8 98 18 112 42C98 66 79 76 60 76C41 76 22 66 8 42Z"
        stroke="#CDBC99"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Círculo interno */}
      <circle cx="60" cy="42" r="28" stroke="#CDBC99" strokeWidth="4.5" />
      {/* Ramo botânico */}
      <path
        d="M60 66V30"
        stroke="#325E3C"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M60 55C50 54 44 47 43 39C51 39 58 45 60 55Z"
        fill="#325E3C"
      />
      <path
        d="M60 44C51 42 46 35 46 27C53 28 59 34 60 44Z"
        fill="#325E3C"
      />
      <path
        d="M60 50C70 49 76 42 77 34C69 34 62 40 60 50Z"
        fill="#325E3C"
      />
      <path
        d="M60 35C64 26 71 21 78 21C77 29 70 35 60 35Z"
        fill="#325E3C"
      />
    </svg>
  );
}
