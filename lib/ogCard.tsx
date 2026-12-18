import { ImageResponse } from "next/og";
import { PERSONAL_INFO } from "./content/personal";

export const OG_SIZE = {
  width: 1200,
  height: 630,
};

interface OgCardOptions {
  badge: string;
  title: string;
  subtitle: string;
  pathLabel?: string;
}

export function renderPortfolioOgImage({
  badge,
  title,
  subtitle,
  pathLabel = "thelazygeniusxd.com",
}: OgCardOptions) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b0c0e",
          color: "#f2f2f0",
          padding: "56px 64px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Subtle emerald-mint ambient glow */}
        <div
          style={{
            position: "absolute",
            top: "-140px",
            right: "-100px",
            width: "560px",
            height: "560px",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(52, 211, 153, 0.22) 0%, rgba(11, 12, 14, 0) 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-180px",
            left: "-120px",
            width: "480px",
            height: "480px",
            borderRadius: "9999px",
            background: "radial-gradient(circle, rgba(92, 255, 157, 0.1) 0%, rgba(11, 12, 14, 0) 70%)",
            display: "flex",
          }}
        />

        {/* Top row: identity + section pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            zIndex: 1,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "9999px",
                background: "#34d399",
                display: "flex",
              }}
            />
            <div
              style={{
                fontSize: "24px",
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: "#f2f2f0",
                display: "flex",
              }}
            >
              {PERSONAL_INFO.name}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "9999px",
              border: "1px solid rgba(52, 211, 153, 0.4)",
              background: "rgba(52, 211, 153, 0.12)",
              color: "#34d399",
              fontSize: "18px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Center hero block inside subtle card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            padding: "42px 46px",
            borderRadius: "28px",
            border: "1px solid rgba(255, 255, 255, 0.11)",
            background: "rgba(19, 21, 25, 0.88)",
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: title.length > 38 ? "48px" : "58px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#f2f2f0",
              display: "flex",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "25px",
              lineHeight: 1.45,
              color: "#a7adb8",
              display: "flex",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Footer metadata bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: "20px",
              color: "#8e96a3",
              display: "flex",
            }}
          >
            {PERSONAL_INFO.location} · {PERSONAL_INFO.subtitle}
          </div>
          <div
            style={{
              fontSize: "21px",
              fontWeight: 600,
              color: "#34d399",
              display: "flex",
            }}
          >
            {pathLabel}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
