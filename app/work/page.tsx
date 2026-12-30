import type { Metadata } from "next";
import WorkShowcase from "./WorkShowcase";

export const metadata: Metadata = {
  title: "Our Work | The Creative Explorer",
  description:
    "Explore The Creative Explorer's work across brand design, technology, media, creative experiences and business projects.",
};

export default function WorkPage() {
  return <WorkShowcase />;
}
