import { Award, BookOpen, Code2, Search } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Choose a program",
    description: "Review the published curriculum, duration and fee before you enrol.",
  },
  {
    icon: BookOpen,
    title: "Follow the curriculum",
    description: "Move through the modules and lessons in a clear learning workspace.",
  },
  {
    icon: Code2,
    title: "Complete the work",
    description: "Submit the assignments, labs and assessments actually included in the course.",
  },
  {
    icon: Award,
    title: "Meet completion rules",
    description: "Eligible learners receive a certificate that can be verified publicly.",
  },
];

export default function LearningProcess() {
  return (
    <section id="how-learning-works" className="scroll-mt-20 bg-muted/35 py-20 md:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">How learning works</p>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            One clear path from program to completion.
          </h2>
          <p className="mt-4 leading-7 text-muted-foreground">
            The platform shows what is included, what remains and what must be completed.
          </p>
        </div>

        <div className="relative grid border-y border-border lg:grid-cols-4">
          <div className="pointer-events-none absolute left-0 right-0 top-[55px] hidden h-px bg-border lg:block" />
          {steps.map((step, index) => (
            <article
              key={step.title}
              className="relative border-b border-border py-8 last:border-b-0 lg:border-b-0 lg:border-r lg:px-7 lg:last:border-r-0"
            >
              <div className="relative z-10 mb-8 flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-background">
                <step.icon className="h-5 w-5 text-primary" />
              </div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Step {index + 1}
              </p>
              <h3 className="font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
