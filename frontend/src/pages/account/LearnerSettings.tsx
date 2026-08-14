import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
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
  const signedInWithGoogle = Boolean(user?.googleId);
  const [showPwd, setShowPwd] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  const changePassword = async () => {
    if (!currentPwd) {
      toast.error("Enter current password");
      return;
    }
    if (newPwd.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error("Passwords don't match");
      return;
    }

    try {
      setChangingPwd(true);
      await api.post("/users/change-password", {
        currentPassword: currentPwd,
        newPassword: newPwd,
      });
      toast.success("Password changed successfully");
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to change password");
    } finally {
      setChangingPwd(false);
    }
  };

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

      <Card className="max-w-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Security</CardTitle>
          <CardDescription>
            {signedInWithGoogle
              ? "This account uses Google Sign-In."
              : "Update your password using your current account password."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {signedInWithGoogle ? (
            <p className="text-sm text-muted-foreground">
              You signed in with Google, so there is no Skylent password to change
              here. To update your password, use your Google account settings.
            </p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <div className="relative">
                  <Input
                    type={showPwd ? "text" : "password"}
                    placeholder="••••••••"
                    value={currentPwd}
                    onChange={(event) => setCurrentPwd(event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((current) => !current)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPwd ? "Hide password" : "Show password"}
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={newPwd}
                  onChange={(event) => setNewPwd(event.target.value)}
                />
                <p className="text-[10px] text-muted-foreground">
                  At least 8 characters.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPwd}
                  onChange={(event) => setConfirmPwd(event.target.value)}
                />
              </div>

              <Button onClick={changePassword} disabled={changingPwd}>
                {changingPwd ? "Updating..." : "Update Password"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
