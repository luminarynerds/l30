import { Metadata } from "next";
import { SandboxBody } from "./sandbox-body";

export const metadata: Metadata = {
  title: "Sandbox | LibLearn",
  description: "Experiment with AI and code in a gentle, step‑by‑step way.",
};

export default function SandboxPage() {
  return <SandboxBody />;
}
