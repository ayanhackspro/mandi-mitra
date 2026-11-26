import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "मंडी मित्र — Mandi Mitra",
    short_name: "मंडी मित्र",
    description:
      "मालवा के किसानों के लिए भाड़ा घटाकर आज के सबसे बेहतर मंडी भाव की सूची और अनुमान पर्ची।",
    start_url: "/",
    display: "standalone",
    background_color: "#EDF0E8",
    theme_color: "#123D2E",
    lang: "hi",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
