/** Rear view with a live registration plate. All lettering is illustrative. */
export function PlatePreview({ value, loading }: { value: string; loading: boolean }) {
  return (
    <svg viewBox="0 0 520 304" aria-hidden="true" className="mx-auto w-full max-w-[510px]">
      <defs>
        <linearGradient id="paint" x2="0" y2="1">
          <stop stopColor="#83baff"/><stop offset=".1" stopColor="#2763a4"/>
          <stop offset=".45" stopColor="#0c3058"/><stop offset=".49" stopColor="#6da9f1"/>
          <stop offset=".55" stopColor="#215b9a"/><stop offset=".83" stopColor="#103763"/>
          <stop offset="1" stopColor="#071d35"/>
        </linearGradient>
        <linearGradient id="glass" x2=".3" y2="1">
          <stop stopColor="#06172c"/><stop offset="1" stopColor="#274769"/>
        </linearGradient>
        <radialGradient id="shadow">
          <stop stopColor="#132f57" stopOpacity=".6"/><stop offset="1" stopColor="#224779" stopOpacity="0"/>
        </radialGradient>
        <g id="rear-side">
          <rect x="84" y="193" width="49" height="76" rx="10" fill="#0a1829"/>
          <path d="M100 128 58 119Q45 116 51 98Q74 89 86 107L91 116H105" fill="url(#paint)" stroke="#0e3156" strokeWidth="2"/>
        </g>
        <g id="rear-light">
          <path d="M86 137 191 150 207 173 103 163Q90 162 86 137" fill="#081627"/>
          <path d="M91 141 187 153 199 167 104 157Z" fill="#be203a"/>
          <path d="m96 145 88 11 6 6-84-9Z" fill="#ff785f"/>
          <path d="m99 146 84 11" stroke="#ffcfaa" strokeWidth="2"/>
          <path d="m99 168 20 34 67 7" fill="none" stroke="#75b3fd" strokeOpacity=".55"/>
          <path d="M92 223 135 231 128 236 94 230Z" fill="#e7464c"/>
          <path d="m111 244 38 3 10 7h-44Z" fill="#142538" stroke="#95adbf" strokeWidth="2"/>
        </g>
      </defs>
      <ellipse cx="260" cy="269" rx="259" ry="27" fill="url(#shadow)"/>
      <use href="#rear-side"/><use href="#rear-side" transform="translate(520 0) scale(-1 1)"/>
      <path d="M260 20 247 32H270Z" fill="#214467"/>
      <path d="M260 31Q161 30 144 43L101 116Q80 122 77 157L74 211Q77 240 97 249L146 258H374L423 249Q443 240 446 211L443 157Q440 122 419 116L376 43Q359 30 260 31Z" fill="url(#paint)" stroke="#183f69" strokeWidth="2"/>
      <path d="M151 48Q260 33 369 48L406 119Q260 129 114 119Z" fill="url(#glass)" stroke="#091f38" strokeWidth="5"/>
      <path d="M153 49Q214 41 285 44L204 120 118 117Z" fill="#a3d6ff" opacity=".13"/>
      <path d="M151 48Q260 35 369 48" stroke="#6b96c4" fill="none" strokeWidth="3"/>
      <path d="M215 50H305" stroke="#cb3b46" strokeWidth="4" strokeLinecap="round"/>
      <path d="M97 130Q260 143 423 130L415 138Q260 158 105 138Z" fill="#102945"/>
      <path d="M78 204Q260 246 442 204L434 233 412 248 370 258H150L108 248 86 233Z" fill="#091c34"/>
      <path d="M84 206Q260 239 436 206" fill="none" stroke="#6397d6" strokeWidth="3"/>
      <use href="#rear-light"/><use href="#rear-light" transform="translate(520 0) scale(-1 1)"/>
      <text x="260" y="161" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="5" fill="#cee6ff">VELOZ</text>
      <rect x="178" y="171" width="164" height="41" rx="6" fill="#07192e"/>
      <rect x="182" y="175" width="156" height="33" rx="3" fill="white"/>
      <path d="M183 176H201V207H183Z" fill="#1754bc"/>
      <circle cx="192" cy="186" r="4" fill="none" stroke="white" strokeDasharray="1 1"/>
      <text x="192" y="201" textAnchor="middle" fontSize="7" fill="white">IND</text>
      <text x="269" y="198" textAnchor="middle" fontFamily="monospace" fontSize={value.length > 10 ? 16 : 19} fontWeight="bold" fill="#0b1c30">
        {value.slice(0, 12) || 'MH12AB1234'}
      </text>
      {loading && <rect x="175" y="168" width="170" height="47" rx="8" fill="none" stroke="#67e8f9" strokeWidth="4" className="motion-safe:animate-pulse" />}
    </svg>
  );
}
