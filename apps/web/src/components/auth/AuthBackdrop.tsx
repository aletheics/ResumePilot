/**
 * 登录 / 注册页的背景装饰：浅紫渐变画布上的柔光波浪与左下角城市天际线。
 * 纯装饰层，不拦截交互。
 */
export function AuthBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1536 1024"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="auth-wave-a" x1="80" y1="0" x2="760" y2="540" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.56" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="auth-wave-b" x1="640" y1="340" x2="1520" y2="700" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="1" stopColor="#E4E7FF" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="auth-peach-wave" x1="1120" y1="1010" x2="1536" y2="880" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFC7B6" stopOpacity="0.72" />
            <stop offset="1" stopColor="#FFE4DB" stopOpacity="0.16" />
          </linearGradient>
          <radialGradient id="auth-glow" cx="0.4" cy="0.4" r="0.6">
            <stop stopColor="#FFFFFF" stopOpacity="0.75" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 左上斜向柔光带 */}
        <path
          d="M-120 250C90 128 286 44 500 -30H880C650 86 392 206 150 360C24 440 -90 482 -160 494Z"
          fill="url(#auth-wave-a)"
        />
        {/* 中部向右延伸的淡光带 */}
        <path
          d="M620 392C800 316 1010 328 1210 420C1380 498 1480 560 1640 566V660C1440 650 1270 566 1080 492C890 418 770 408 620 392Z"
          fill="url(#auth-wave-b)"
        />
        {/* 左下淡紫山丘 */}
        <path
          d="M-60 1040V920C120 850 300 878 490 946C640 998 790 1032 1040 1040Z"
          fill="#CDEBE6"
          fillOpacity="0.5"
        />
        <path
          d="M-60 1040V978C170 916 360 942 560 1002C650 1028 730 1038 820 1040Z"
          fill="#FFFFFF"
          fillOpacity="0.36"
        />
        {/* 右下暖色波浪 */}
        <path
          d="M1030 1040C1190 982 1350 940 1620 886V1060H1000Z"
          fill="url(#auth-peach-wave)"
        />
        <path
          d="M1190 1040C1320 992 1450 962 1620 932V1060H1170Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />
        {/* 左侧柔光 */}
        <ellipse cx="320" cy="400" rx="500" ry="340" fill="url(#auth-glow)" opacity="0.5" />
      </svg>

      <AuthSkyline />
    </div>
  );
}

const SKYLINE_WINDOWS: Array<[number, number]> = [
  [292, 126],
  [305, 126],
  [292, 142],
  [305, 142],
  [292, 158],
  [305, 158],
  [292, 174],
  [305, 174],
  [384, 138],
  [396, 138],
  [384, 154],
  [396, 154],
  [384, 170],
  [396, 170],
  [454, 166],
  [470, 166],
  [454, 184],
  [470, 184],
  [454, 202],
  [470, 202],
  [190, 188],
  [204, 188],
  [190, 206],
  [204, 206],
  [358, 206],
  [372, 206],
  [358, 224],
  [372, 224],
];

function AuthSkyline() {
  return (
    <svg
      className="absolute bottom-0 left-0 hidden h-auto w-[58%] max-w-[800px] min-w-[460px] opacity-80 sm:block"
      viewBox="0 0 760 250"
      preserveAspectRatio="xMinYMax meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="auth-city" x1="0" y1="60" x2="0" y2="250" gradientUnits="userSpaceOnUse">
          <stop stopColor="#B7DAD4" stopOpacity="0.58" />
          <stop offset="1" stopColor="#E6E7FC" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id="auth-city-near" x1="0" y1="180" x2="0" y2="250" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A8CFC8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#DEDFFA" stopOpacity="0.22" />
        </linearGradient>
        <filter id="auth-cloud-blur" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
      </defs>

      {/* 云层 */}
      <g fill="#FFFFFF" opacity="0.6" filter="url(#auth-cloud-blur)">
        <ellipse cx="64" cy="150" rx="96" ry="38" />
        <ellipse cx="152" cy="128" rx="70" ry="34" />
        <ellipse cx="676" cy="158" rx="112" ry="42" />
        <ellipse cx="582" cy="172" rx="70" ry="30" />
      </g>

      {/* 远景楼群 */}
      <g fill="url(#auth-city)">
        <rect x="18" y="164" width="56" height="86" rx="3" />
        <rect x="82" y="148" width="36" height="102" rx="3" />
        <rect x="128" y="158" width="42" height="92" rx="3" />
        <path d="M176 250V176L200 154L224 176V250Z" />
        <rect x="232" y="184" width="40" height="66" rx="2" />
        <rect x="286" y="114" width="30" height="136" rx="2" />
        <path d="M301 114L296 54H306L301 114Z" />
        <rect x="326" y="166" width="44" height="84" rx="2" />
        <rect x="378" y="126" width="32" height="124" rx="2" />
        <path d="M394 126V102H396V126Z" />
        <rect x="418" y="152" width="26" height="98" rx="2" />
        <path d="M446 250V166L473 142L500 166V250Z" />
        <rect x="508" y="160" width="28" height="90" rx="2" />
        <rect x="542" y="176" width="46" height="74" rx="2" />
        <rect x="594" y="170" width="34" height="80" rx="2" />
        <rect x="634" y="184" width="44" height="66" rx="2" />
        <rect x="684" y="192" width="54" height="58" rx="2" />
      </g>

      {/* 近景楼群 */}
      <g fill="url(#auth-city-near)">
        <rect x="120" y="204" width="52" height="46" rx="2" />
        <rect x="244" y="210" width="44" height="40" rx="2" />
        <rect x="352" y="194" width="46" height="56" rx="2" />
        <rect x="468" y="202" width="38" height="48" rx="2" />
        <rect x="560" y="206" width="50" height="44" rx="2" />
        <rect x="660" y="210" width="60" height="40" rx="2" />
      </g>

      {/* 窗户点缀 */}
      <g fill="#FFFFFF" opacity="0.46">
        {SKYLINE_WINDOWS.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="5" height="7" rx="1" />
        ))}
      </g>

      {/* 前景雾与山坡 */}
      <path d="M-20 250V206C150 180 322 208 472 240C584 262 690 264 780 250Z" fill="#FFFFFF" fillOpacity="0.4" />
      <path d="M-20 250V226C160 204 362 230 566 250Z" fill="#E7E8FD" fillOpacity="0.62" />
    </svg>
  );
}
