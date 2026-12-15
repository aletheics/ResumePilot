/**
 * 登录 / 注册页左侧主视觉：三色丝带 + 环绕轨道 + 英文与中文品牌口号。
 * 仅在大屏（lg 及以上）显示。
 */
export function AuthHeroVisual() {
  return (
    <div className="pointer-events-none flex w-full max-w-[560px] flex-col items-center select-none">
      <div className="relative aspect-[560/380] w-full">
        <svg viewBox="0 0 560 380" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="orbit-stroke" x1="40" y1="300" x2="520" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="0.45" stopColor="#FFD3C6" stopOpacity="0.78" />
              <stop offset="0.72" stopColor="#A6E6DC" stopOpacity="0.68" />
              <stop offset="1" stopColor="#A9C8FF" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="spark-auth" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#FFEDE6" />
              <stop offset="0.55" stopColor="#FFB8A4" />
              <stop offset="1" stopColor="#FF9B93" />
            </linearGradient>
            <radialGradient id="ribbon-glow" cx="0.5" cy="0.5" r="0.5">
              <stop stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="0.55" stopColor="#D3F4EE" stopOpacity="0.36" />
              <stop offset="1" stopColor="#D3F4EE" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 柔光 */}
          <ellipse cx="280" cy="192" rx="252" ry="158" fill="url(#ribbon-glow)" />

          {/* 环绕轨道 */}
          <g transform="rotate(-15 280 204)">
            <ellipse cx="280" cy="204" rx="262" ry="84" fill="none" stroke="url(#orbit-stroke)" strokeWidth="1.6" opacity="0.92" />
            <ellipse cx="280" cy="204" rx="276" ry="95" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.36" />
            <ellipse cx="280" cy="204" rx="262" ry="84" fill="none" stroke="#C9C4F7" strokeOpacity="0.22" strokeWidth="6" />
          </g>

          {/* 星芒 */}
          <path
            d="M470 26C474 48 484 58 506 62C484 66 474 76 470 98C466 76 456 66 434 62C456 58 466 48 470 26Z"
            fill="url(#spark-auth)"
          />
          <circle cx="446" cy="92" r="2.2" fill="#FFFFFF" opacity="0.9" />
        </svg>

        {/* 透明丝带标识（由 icon.png 去除白底派生），叠在轨道与柔光之上 */}
        <img
          src="/auth/ribbon-mark.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 w-[84%] max-w-none -translate-x-1/2 -translate-y-1/2"
        />
      </div>

      <div className="mt-8 w-full max-w-[500px]">
        <p className="text-left text-[clamp(23px,2.2vw,33px)] leading-tight font-light tracking-[0.03em] whitespace-nowrap text-auth-ink/85">
          Make Your Next Move Matter.
        </p>
        <p className="mt-5 flex items-center gap-5 text-[15px] tracking-[0.06em] text-auth-ink">
          <span className="h-px w-16 bg-auth-ink/25" aria-hidden="true" />
          去更大的世界发光吧。
        </p>
      </div>
    </div>
  );
}
