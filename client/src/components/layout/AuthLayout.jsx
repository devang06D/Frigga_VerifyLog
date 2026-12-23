import {
  ShieldCheck,
  Users,
  History,
  ChartNoAxesCombined,
  CheckCircle2
} from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Risk-based verification",
    description:
      "Automatically generate verification policies."
  },
  {
    icon: Users,
    title: "Independent human reviews",
    description:
      "Separate AI contributions from approval decisions."
  },
  {
    icon: History,
    title: "Traceable audit history",
    description:
      "Maintain accountability across development activities."
  },
  {
    icon: ChartNoAxesCombined,
    title: "Engineering insights",
    description:
      "Understand verification coverage and risk distribution."
  }
];

export default function AuthLayout({ children }) {

  return (
    <main className="min-h-screen bg-background lg:grid lg:grid-cols-2">

      {/* Branding panel */}

      <section className="relative hidden overflow-hidden border-r border-border bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between">

        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex items-center gap-3">

          <div className="rounded-xl bg-primary/10 p-3">
            <ShieldCheck
              size={30}
              className="text-primary"
            />
          </div>

          <h1 className="text-2xl font-bold">
            Verify<span className="text-primary">Log</span>
          </h1>

        </div>

        <div className="relative my-12">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs text-primary">

            <CheckCircle2 size={14} />

            AI-assisted development governance

          </div>

          <h2 className="max-w-lg text-4xl font-bold leading-tight xl:text-5xl">

            Build with AI.

            <br />

            <span className="text-primary">
              Verify with confidence.
            </span>

          </h2>

          <p className="mt-5 max-w-lg leading-relaxed text-muted">

            A risk-based verification workspace for
            engineering teams building software with AI.

          </p>

          <div className="mt-10 space-y-6">

            {features.map(feature => (

              <div
                key={feature.title}
                className="flex items-start gap-4"
              >

                <div className="rounded-lg border border-primary/10 bg-primary/10 p-2.5">

                  <feature.icon
                    size={21}
                    className="text-primary"
                  />

                </div>

                <div>

                  <h3 className="text-sm font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-1 text-sm text-muted">
                    {feature.description}
                  </p>

                </div>

              </div>

            ))}

          </div>

        </div>

        <p className="relative text-xs text-muted">

          VerifyLog · AI-assisted. Human-accountable.

        </p>

      </section>

      {/* Authentication form */}

      <section className="flex min-h-screen items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <div className="mb-10 flex items-center gap-3 lg:hidden">

            <ShieldCheck
              size={30}
              className="text-primary"
            />

            <span className="text-2xl font-bold">

              Verify<span className="text-primary">Log</span>

            </span>

          </div>

          {children}

        </div>

      </section>

    </main>
  );
}