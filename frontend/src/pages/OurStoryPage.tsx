import { useState } from "react";
import {
  Heart, Users, Sparkles, BookOpen, ArrowRight, CheckCircle,
  Shield, Eye, TrendingUp, Award, Clock, MessageSquare,
  AlertCircle, ChevronRight
} from "lucide-react";
import { Link } from "react-router-dom";

interface Testimonial {
  name: string;
  role: string;
  quote: string;
}

const testimonials: Testimonial[] = [
  {
    name: "Eleanor Chen, 74",
    role: "Patron",
    quote: "I used to be afraid of the computers. Now I come in three times a week to chat with Penny. She helped me find books about my mother's village in Taiwan—books I didn't even know existed. And she never, ever makes me feel slow."
  },
  {
    name: "Marcus Williams",
    role: "Parent",
    quote: "My son asked for books with Black astronauts. The old catalog gave us nothing. The recommendation tool gave us six titles, including one by a local author I'd never heard of. We've read them all twice."
  },
  {
    name: "Sarah Nguyen",
    role: "Small Business Owner",
    quote: "I used the AI Business Consultant to write a grant application. I got $15,000 for my food truck. The library didn't charge me anything. I still can't quite believe it."
  },
  {
    name: "Jamie Torres",
    role: "Reference Librarian",
    quote: "I was the biggest skeptic on staff. I thought AI would replace us. Instead, it handles the 'where's the bathroom' and 'how do I print' questions so I can actually do reference work. Last month I helped a genealogist trace her family back five generations. That's why I became a librarian."
  }
];

const evaluationCriteria = [
  {
    principle: "Privacy",
    questions: "Does this feature store, log, or transmit patron data? Is the session wiped when the tab closes?",
    icon: Shield
  },
  {
    principle: "Transparency",
    questions: "Can we explain how this works in plain language? Is the 'How This Works' disclosure written?",
    icon: Eye
  },
  {
    principle: "Local Control",
    questions: "Does this run on library-owned hardware? Does data stay on the library network?",
    icon: CheckCircle
  },
  {
    principle: "Equity",
    questions: "Does this feature work for patrons with disabilities? Low bandwidth? Limited tech literacy? Does Sensory Quiet Mode work?",
    icon: Users
  },
  {
    principle: "Bias Audit",
    questions: "Have we tested for demographic bias in outputs? Do recommendations surface diverse voices?",
    icon: AlertCircle
  },
  {
    principle: "Staff Impact",
    questions: "Does this augment staff work or replace it? Have staff been trained and consulted?",
    icon: Heart
  },
  {
    principle: "Patron Benefit",
    questions: "Is the primary beneficiary the patron (not the library's efficiency metrics)?",
    icon: TrendingUp
  },
  {
    principle: "Reversibility",
    questions: "Can we turn this off without losing data or breaking workflows?",
    icon: ArrowRight
  }
];

export default function OurStoryPage() {
  const [expandedTestimonial, setExpandedTestimonial] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-earth-800 via-lsc-brown to-lsc-dark">
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-transparent" />

        <div className="relative container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
              A Small Town That Refused to Wait
            </h1>
            <p className="text-xl md:text-2xl text-lsc-cream/90 leading-relaxed mb-8">
              How Little Schitt Creek built the library of the future without selling out its values (or its patrons)
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <a
                href="#our-approach"
                className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl font-semibold transition-colors"
              >
                Read Our Story
                <ArrowRight className="h-5 w-5" />
              </a>
              <Link
                to="/ai-tools"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur text-white rounded-2xl font-semibold transition-colors"
              >
                Try Our AI Tools
                <Sparkles className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* The Problem Section */}
      <section className="py-16 bg-white dark:bg-earth-850">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
              The Problem We Faced
            </h2>
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-4">
                In 2023, we were a library in crisis—and honestly, we didn't even realize it at first.
              </p>
              <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-6">
                Our patrons were struggling. People would type something into the catalog, get a wall of confusing results, and either leave empty-handed or wait in line to ask staff for help finding things that should've been easy. Our digital resources—all those databases, ebook platforms, and streaming services we pay good money for—lived in seven different places with seven different logins. Seniors felt like technology had left them behind. Parents couldn't find books that reflected their kids without already knowing exactly what to search for.
              </p>
              <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-6">
                Meanwhile, our staff was drowning. Questions that should take 30 seconds were taking 12 minutes. Our reference librarians—the ones who went to school for this—spent more time troubleshooting passwords than doing actual research. Programming? Outreach? Community engagement? There just wasn't time.
              </p>
            </div>

            {/* Statistics */}
            <div className="grid md:grid-cols-3 gap-6 mt-8">
              <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-6 text-center">
                <div className="text-4xl font-bold text-red-600 dark:text-red-400 mb-2">67%</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">of catalog searches ended without a checkout</p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 rounded-2xl p-6 text-center">
                <div className="text-4xl font-bold text-orange-600 dark:text-orange-400 mb-2">12 min</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">average time to resolve a "simple" question</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl p-6 text-center">
                <div className="text-4xl font-bold text-amber-600 dark:text-amber-400 mb-2">23%</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">of cardholders had ever used our digital resources</p>
              </div>
            </div>

            <div className="mt-8 p-6 bg-lsc-cream dark:bg-lsc-brown rounded-2xl">
              <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed">
                We knew AI could help. But we also knew the risks. The big tech solutions wanted to send patron data to the cloud (no thank you). The "free" consumer tools trained on everything you typed (absolutely not). The fancy vendor products cost more than our entire technology budget and came with contracts that made our board nervous.
              </p>
              <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mt-4 font-semibold">
                So we did something a little unexpected for a town this size. We built our own.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What We Built Section */}
      <section id="our-approach" className="py-16 bg-lsc-white dark:bg-earth-800">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
              What We Built (And How We Did It)
            </h2>
            <p className="text-xl text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-8">
              We started with a simple question: <span className="font-semibold italic">What if AI could run entirely on library property, using library values?</span>
            </p>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-6">
              No cloud. No data leaving the building. No training on patron queries. No mysterious black boxes we couldn't explain to a curious 10-year-old (or a skeptical board member).
            </p>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-8">
              It took 18 months, a dedicated server in the back closet, and a lot of conversations with the people who actually use this library. Here's what we learned:
            </p>

            {/* Three pillars */}
            <div className="grid md:grid-cols-3 gap-6 mb-12">
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-2xl p-6">
                <Users className="h-10 w-10 text-blue-600 dark:text-blue-400 mb-4" />
                <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                  We Let the Community Shape It
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Before we wrote a single line of code, we held listening sessions. We brought coffee. We actually listened.
                </p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl p-6">
                <Shield className="h-10 w-10 text-green-600 dark:text-green-400 mb-4" />
                <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                  We Made Privacy Non-Negotiable
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Your session is wiped when you close the tab. We don't log searches. We don't build profiles. Your data never leaves the library network.
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 rounded-2xl p-6">
                <Eye className="h-10 w-10 text-purple-600 dark:text-purple-400 mb-4" />
                <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                  We Showed Our Work
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Every AI feature includes a "How This Works" disclosure. Plain language. No jargon. You can verify everything.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section className="py-16 bg-gradient-to-br from-lsc-orange/10 to-amber-50 dark:from-lsc-orange/5 dark:to-earth-850">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
              What Happened Next (The Good Stuff)
            </h2>

            {/* Impact stats */}
            <div className="grid md:grid-cols-3 gap-6 mb-12">
              <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 text-center shadow-sm">
                <div className="text-4xl font-bold text-lsc-orange mb-2">+34%</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">increase in circulation</p>
              </div>
              <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 text-center shadow-sm">
                <div className="text-4xl font-bold text-lsc-orange mb-2">+89%</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">digital resource usage</p>
              </div>
              <div className="bg-white dark:bg-earth-800 rounded-2xl p-6 text-center shadow-sm">
                <div className="text-4xl font-bold text-lsc-orange mb-2">3 min</div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">average question resolution (down from 12)</p>
              </div>
            </div>

            <p className="text-lg text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-8">
              But honestly, the numbers only tell part of the story. Here's what actually changed:
            </p>

            {/* Testimonials */}
            <div className="space-y-4">
              {testimonials.map((testimonial, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-earth-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-start gap-4">
                    <MessageSquare className="h-8 w-8 text-lsc-orange flex-shrink-0 mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-bold text-lsc-dark dark:text-lsc-cream">{testimonial.name}</p>
                        <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">• {testimonial.role}</span>
                      </div>
                      <p className="text-lsc-dark/80 dark:text-lsc-cream/90 italic leading-relaxed">
                        "{testimonial.quote}"
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Staff Impact */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
              AI Didn't Replace Our Staff. It Let Them Be Librarians Again.
            </h2>
            <p className="text-lg text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-6">
              Let's be absolutely clear about this: <span className="font-semibold">we haven't cut a single position.</span>
            </p>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-6">
              What we did is redirect human energy. Before AI, our staff spent roughly 60% of their time on routine queries—password resets, catalog navigation, "do you have this book," basic tech support. Now that number is closer to 25%.
            </p>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-8">
              The time we got back? It went into the stuff that actually matters:
            </p>

            <div className="grid md:grid-cols-2 gap-4 mb-8">
              {[
                { title: "Programming", desc: "We added 40+ new programs last year, including a coding club, a seed library, and a monthly 'tech help, no judgment' session for seniors." },
                { title: "Outreach", desc: "Staff now visit the senior center, the food bank, and the high school regularly. We bring library services to folks who can't always come to us." },
                { title: "Deep Reference", desc: "Librarians are doing actual research assistance again—genealogy, local history, business research—instead of just pointing at computers." },
                { title: "Collection Development", desc: "More time to read reviews, talk to patrons, and build a collection that reflects the actual community of Little Schitt Creek." }
              ].map((item, i) => (
                <div key={i} className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-5">
                  <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-lsc-orange" />
                    {item.title}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-2xl p-6 border-l-4 border-blue-500">
              <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Prefer a Human?</p>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mb-3">
                Technology is great, but sometimes you just need to talk to a person. Our Reference Librarians are available for 1-on-1 help every Tuesday and Thursday.
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline font-medium text-sm"
              >
                Book a 30-min session
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* AI Evaluation Scorecard */}
      <section className="py-16 bg-lsc-white dark:bg-earth-850">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Our AI Evaluation Scorecard
            </h2>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 leading-relaxed mb-8">
              Before any AI feature goes live, it has to pass this rubric. Every single criterion. No exceptions, no "well, maybe just this once."
            </p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8 text-sm">
              We publish it here so you can hold us accountable—and so other libraries can steal it for their own use. (Please steal it. We'd be honored.)
            </p>

            <div className="space-y-4">
              {evaluationCriteria.map((criteria, i) => {
                const Icon = criteria.icon;
                return (
                  <div key={i} className="bg-white dark:bg-earth-800 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-lsc-orange/10 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Icon className="h-5 w-5 text-lsc-orange" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">{criteria.principle}</h3>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{criteria.questions}</p>
                      </div>
                      <div className="flex-shrink-0">
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-xs font-medium">
                          <CheckCircle className="h-3 w-3" />
                          Must Pass
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 p-6 bg-amber-50 dark:bg-amber-900/20 rounded-2xl border-l-4 border-amber-500">
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                <span className="font-semibold">Librarian's Note:</span> AI can make mistakes ("hallucinations"). We always remind patrons to double-check facts, dates, and names before using AI-generated content. The tools are helpers, not replacements for human judgment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why This Matters */}
      <section className="py-16 bg-gradient-to-br from-earth-800 via-lsc-brown to-lsc-dark">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-white mb-6">
              Why This Matters Beyond Little Schitt Creek
            </h2>
            <div className="text-lsc-cream/90 leading-relaxed space-y-4 text-lg mb-8">
              <p>
                Look, we're a library serving about 12,000 cardholders in a town most people have only heard of because of that TV show. We don't have a big budget or a dedicated tech department. We have a server in a closet and a staff of 8 FTE who learned as we went.
              </p>
              <p className="font-semibold text-xl text-lsc-orange">
                If we can do this, other libraries can too.
              </p>
              <p>
                That's not naive optimism. That's the whole point.
              </p>
              <p>
                AI is going to reshape how communities find and use information. That's happening whether libraries participate or not. The question is: will libraries shape that future, or will we hand it over to companies whose values don't quite align with ours?
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-8 text-left">
              {[
                "Privacy and AI are not mutually exclusive",
                "Local control is possible with modest resources",
                "Community input makes the technology better, not worse",
                "Staff augmentation beats staff replacement",
                "Transparency builds trust"
              ].map((point, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle className="h-6 w-6 text-lsc-orange flex-shrink-0 mt-0.5" />
                  <p className="text-white">{point}</p>
                </div>
              ))}
            </div>

            <p className="text-lsc-cream/90 leading-relaxed text-lg mb-10">
              If you're a library thinking about AI, you don't have to choose between innovation and your values. You can have both. We're living proof—right here in Little Schitt Creek.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                to="/ai-tools"
                className="inline-flex items-center gap-2 px-8 py-4 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl font-semibold transition-colors"
              >
                <Sparkles className="h-5 w-5" />
                Try Our AI Tools
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur text-white rounded-2xl font-semibold transition-colors"
              >
                Get in Touch
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Want to Try It?
            </h3>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-6">
              Our AI tools are free with a library card. Stop by and ask any staff member for a demo—we love showing this stuff off.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl font-semibold transition-colors"
            >
              Get a Library Card
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
