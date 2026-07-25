import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export interface FaqItem {
  q: string;
  a: string;
}

const defaultFaqs: FaqItem[] = [
  {
    q: "Who are Skylent programs for?",
    a: "Learners who want a structured, project-based approach to build practical skills at their own pace.",
  },
  {
    q: "How are the programs structured?",
    a: "Each program is organised into modules and lessons, with quizzes and assignments to practise what you learn.",
  },
  {
    q: "Do I get a certificate?",
    a: "On completion of the requirements, you receive a certificate with a unique ID that anyone can verify from our website.",
  },
  {
    q: "Can I learn at my own pace?",
    a: "Most programs are self-paced. Some programmes include scheduled reviews — details are listed on the programme page.",
  },
  {
    q: "How can I speak to the team before enrolling?",
    a: "Use the Contact page and the admissions team will get in touch.",
  },
];

interface Props {
  faqs?: FaqItem[];
}

export default function FaqSection({ faqs = defaultFaqs }: Props) {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-6 max-w-3xl">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-3">
            Frequently asked questions
          </h2>
          <p className="text-muted-foreground">
            Common questions about Skylent programmes.
          </p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {faqs.map((item, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="text-left font-heading font-semibold text-foreground hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-relaxed">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
