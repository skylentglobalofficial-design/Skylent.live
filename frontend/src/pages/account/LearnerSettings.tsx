import { useAuth } from "@/hooks/AuthProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LearnerSettings() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Your account profile on Skylent LMS
        </p>
      </div>

      <Card className="max-w-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Profile</CardTitle>
          <CardDescription>
            Contact support if you need to change your email.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={user?.name || ""} readOnly />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input value={user?.email || ""} readOnly />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
