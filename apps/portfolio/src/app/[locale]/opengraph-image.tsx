import { ImageResponse } from "next/og";

export const alt = "Nishant Kumar - Senior Full Stack Developer";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function OpenGraphImage({ params }: Props) {
  const { locale } = await params;
  const copy = {
    en: ["PORTFOLIO · SOFTWARE ENGINEERING", "Senior Full Stack Developer", "7+ Years of Software Development Experience"],
    hi: ["पोर्टफोलियो · सॉफ्टवेयर इंजीनियरिंग", "सीनियर फुल स्टैक डेवलपर", "सॉफ्टवेयर विकास का 7+ वर्षों का अनुभव"],
    de: ["PORTFOLIO · SOFTWAREENTWICKLUNG", "Senior Full-Stack-Entwickler", "Mehr als 7 Jahre Erfahrung in der Softwareentwicklung"],
    fr: ["PORTFOLIO · GÉNIE LOGICIEL", "Développeur full stack senior", "Plus de 7 ans d’expérience en développement logiciel"],
    es: ["PORTFOLIO · INGENIERÍA DE SOFTWARE", "Desarrollador full stack sénior", "Más de 7 años de experiencia en desarrollo de software"],
  }[locale as "en" | "hi" | "de" | "fr" | "es"] ?? ["PORTFOLIO · SOFTWARE ENGINEERING", "Senior Full Stack Developer", "7+ Years of Software Development Experience"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#09090b",
          color: "white",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            fontSize: 24,
            color: "#a78bfa",
            marginBottom: 25,
          }}
        >
          {copy[0]}
        </div>

        <div
          style={{
            fontSize: 76,
            fontWeight: 700,
            letterSpacing: "-3px",
          }}
        >
          Nishant Kumar
        </div>

        <div
          style={{
            fontSize: 38,
            color: "#a78bfa",
            marginTop: 20,
          }}
        >
          {copy[1]}
        </div>

        <div
          style={{
            fontSize: 25,
            color: "#d4d4d8",
            marginTop: 30,
          }}
        >
          {copy[2]}
        </div>

        <div
          style={{
            display: "flex",
            gap: 16,
            marginTop: 45,
            fontSize: 22,
            color: "#c4b5fd",
          }}
        >
          <span>React.js</span>
          <span>Next.js</span>
          <span>TypeScript</span>
          <span>Node.js</span>
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 35,
            right: 75,
            fontSize: 20,
            color: "#71717a",
          }}
        >
          nishantkumar.dev
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
