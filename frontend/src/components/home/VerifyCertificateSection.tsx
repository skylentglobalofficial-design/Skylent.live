import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function VerifyCertificateSection() {
  const [id, setId] = useState("");
  const navigate = useNavigate();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = id.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="py-20 bg-muted/40">
      <div className="container mx-auto px-6">
        <div className="max-w-3xl mx-auto bg-card border border-border rounded-3xl p-8 md:p-10 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-1.5">
                Verify a Skylent certificate
              </h2>
              <p className="text-sm text-muted-foreground">
                Employers and reviewers can confirm a certificate is authentic in seconds.
                Enter the certificate ID printed on the credential.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="Enter certificate ID"
              aria-label="Certificate ID"
              className="h-12"
            />
            <Button type="submit" size="lg" className="gap-1.5 sm:w-auto w-full">
              Verify <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
