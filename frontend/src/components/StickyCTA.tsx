import { useState, useEffect } from "react";
import { ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router";

interface StickyCTAProps {
  onEnroll?: () => void;
  enrolled?: boolean;
}

const StickyCTA = ({ onEnroll, enrolled }: StickyCTAProps) => {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = () => setVisible(window.scrollY > 600);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  if (enrolled || dismissed || !visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur border-t border-border shadow-lg px-4 py-3 animate-in slide-in-from-bottom-4">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          Questions about this programme?
        </p>
        <div className="flex items-center gap-3">
          {onEnroll ? (
            <Button variant="default" size="sm" onClick={onEnroll} className="gap-1">
              Continue <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button asChild variant="default" size="sm" className="gap-1">
              <Link to="/contact">Contact <ArrowRight className="w-4 h-4" /></Link>
            </Button>
          )}
          <button
            onClick={() => setDismissed(true)}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default StickyCTA;
