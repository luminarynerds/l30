import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GraduationCap, BookOpen, Award, Users, Shield, BarChart3, Rocket } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl">LibLearn</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-24 px-4">
        <div className="container mx-auto text-center max-w-3xl">
          <h1 className="text-5xl font-bold tracking-tight mb-6">
            AI-Ready Training for Every Library Worker
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            LibLearn gives library systems a complete training and certification platform for AI, digital services,
            and compliance—so every staff member can serve patrons with confidence.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/signup">
              <Button size="lg">Get Started for Your Library</Button>
            </Link>
            <Link href="/courses">
              <Button size="lg" variant="outline">
                Explore the AI Literacy Curriculum
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Built for Libraries */}
      <section className="py-16 px-4 bg-muted/50">
        <div className="container mx-auto max-w-5xl text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">Library-Native Training</p>
          <h2 className="text-3xl font-bold mb-4">Training Designed Around Library Work</h2>
          <p className="text-muted-foreground max-w-3xl mx-auto">
            Generic LMS platforms don&apos;t understand desk shifts, patron questions, or board reporting.
            LibLearn is built specifically for public, academic, and consortia libraries—with examples, policies,
            and workflows pulled from real library environments.
          </p>
          <div className="grid md:grid-cols-3 gap-8 mt-10">
            <div className="p-6 text-left bg-background rounded-xl shadow-sm">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <BookOpen className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Library-native content</h3>
              <p className="text-muted-foreground">
                Scenarios about reference, programming, discovery, and community engagement—not corporate hypotheticals.
              </p>
            </div>
            <div className="p-6 text-left bg-background rounded-xl shadow-sm">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Patron-focused skills</h3>
              <p className="text-muted-foreground">
                Help staff handle AI questions, misinformation, and digital safety at the desk with confidence.
              </p>
            </div>
            <div className="p-6 text-left bg-background rounded-xl shadow-sm">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Branch & system views</h3>
              <p className="text-muted-foreground">
                See how training is landing across locations and teams so directors can report to boards and funders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Literacy Path */}
      <section className="py-16 px-4">
        <div className="container mx-auto grid gap-10 md:grid-cols-2 items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">AI Literacy</p>
            <h2 className="text-3xl font-bold mb-4">A Standard AI Literacy Path for Your Entire System</h2>
            <p className="text-muted-foreground mb-6">
              Move beyond ad-hoc webinars. LibLearn&apos;s structured AI Literacy path walks staff from basics to responsible,
              policy-aligned use—plus how to support patrons using AI tools.
            </p>
            <ul className="space-y-4 text-muted-foreground">
              <li>• Step-by-step modules, quizzes, and reflections tailored for library roles.</li>
              <li>• Connect each lesson to your local AI, privacy, and conduct policies.</li>
              <li>• Issue verifiable certificates for HR files, boards, and funders.</li>
            </ul>
          </div>
          <div className="bg-muted/70 rounded-2xl p-8 shadow-sm">
            <h3 className="text-xl font-semibold mb-4">Sample Modules</h3>
            <div className="space-y-4">
              {[
                { title: "AI Basics for Library Staff", detail: "Understand core concepts, risks, and opportunities." },
                { title: "Helping Patrons with AI", detail: "Scripts and guidelines for front-line desk interactions." },
                { title: "Policies & Ethical Use", detail: "Tie your staff to local AI usage, privacy, and conduct policies." },
              ].map((module) => (
                <div key={module.title} className="rounded-xl bg-background p-4 shadow">
                  <p className="font-medium">{module.title}</p>
                  <p className="text-sm text-muted-foreground">{module.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Reporting */}
      <section className="py-16 px-4 bg-muted/50">
        <div className="container mx-auto grid gap-10 md:grid-cols-2 items-center">
          <div className="bg-background rounded-2xl p-8 shadow-sm">
            <h3 className="text-xl font-semibold mb-4">Director Dashboard</h3>
            <p className="text-muted-foreground mb-6">
              Track completion by branch, role, or path. Export clean CSVs for boards, funders, and governance.
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span>System-wide completion</span>
                <strong>82%</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>AI Literacy overdue</span>
                <strong>12 staff</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Compliance alerts sent</span>
                <strong>5 branches</strong>
              </div>
            </div>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">Reporting</p>
            <h2 className="text-3xl font-bold mb-4">Show Boards and Funders Real Progress</h2>
            <p className="text-muted-foreground mb-6">
              Directors and training coordinators get clear dashboards and exportable reports—so you can answer
              &ldquo;Who is trained?&rdquo; and &ldquo;Where are the risks?&rdquo; in seconds.
            </p>
            <ul className="space-y-4 text-muted-foreground">
              <li>• At-a-glance dashboards with branch, role, and learning-path filters.</li>
              <li>• Exports built for board packets, grant reports, and compliance reviews.</li>
              <li>• Automatic nudges when teams fall behind on critical training.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Rollout */}
      <section className="py-16 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <p className="text-sm uppercase tracking-[0.2em] text-primary mb-3">Rollout</p>
          <h2 className="text-3xl font-bold mb-4">From Pilot to System-Wide in Weeks</h2>
          <p className="text-muted-foreground mb-10">
            Start with one branch or department, then expand to your whole system as you refine your training plan.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 bg-muted/30 rounded-xl">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Simple onboarding</h3>
              <p className="text-muted-foreground">Import staff, assign default paths, and invite by email or SSO.</p>
            </div>
            <div className="p-6 bg-muted/30 rounded-xl">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Team & role templates</h3>
              <p className="text-muted-foreground">Prebuilt sets for frontline staff, supervisors, and administrators.</p>
            </div>
            <div className="p-6 bg-muted/30 rounded-xl">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Rocket className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Flexible plans</h3>
              <p className="text-muted-foreground">Pricing that fits single libraries, systems, and consortia rollouts.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="py-16 px-4 bg-muted/50">
        <div className="container mx-auto text-center max-w-4xl">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-3xl font-bold mb-4">Safe, Accessible, and Built for Public Institutions</h2>
          <p className="text-muted-foreground mb-8">
            LibLearn is designed for the realities of public and academic libraries: robust accessibility, privacy-first data practices,
            and a focus on safe, ethical use of AI in public spaces.
          </p>
          <div className="grid md:grid-cols-3 gap-6 text-left">
            <div className="bg-background rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold mb-2">Accessibility-first</h3>
              <p className="text-muted-foreground text-sm">Screen-reader friendly course designs and tested WCAG pathways.</p>
            </div>
            <div className="bg-background rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold mb-2">Privacy by default</h3>
              <p className="text-muted-foreground text-sm">Patron privacy and data minimization are built into every workflow.</p>
            </div>
            <div className="bg-background rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold mb-2">Ethical AI guidance</h3>
              <p className="text-muted-foreground text-sm">Clear guardrails for staff as they adopt and support AI tools.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} LibLearn. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
