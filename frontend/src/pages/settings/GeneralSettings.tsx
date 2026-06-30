import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Branding = {
  portalName?: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  supportEmail?: string;
  supportPhone?: string;
};

export default function GeneralSettings() {
  const { user } = useAuth();
  const organizationId = (user as any)?.organizationId;
  const [branding, setBranding] = useState<Branding>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!organizationId) return;

    const fetchOrganization = async () => {
      try {
        const { data } = await api.get(`/organizations/${organizationId}`);
        setBranding(data.branding || {});
      } catch (error) {
        console.log(error);
        toast.error("Failed to load organization settings");
      }
    };

    fetchOrganization();
  }, [organizationId]);

  const save = async () => {
    if (!organizationId) {
      toast.error("No organization is attached to this user");
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.put(`/organizations/${organizationId}/branding`, branding);
      setBranding(data);
      toast.success("Settings saved");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  const setField = (key: keyof Branding, value: string) => {
    setBranding((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">School Settings</h1>
        <p className="text-muted-foreground">
          Configure tenant branding shown across this college portal.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Branding</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <SettingsInput
            label="Portal Name"
            value={branding.portalName || ""}
            onChange={(value) => setField("portalName", value)}
          />
          <SettingsInput
            label="Logo URL"
            value={branding.logoUrl || ""}
            onChange={(value) => setField("logoUrl", value)}
          />
          <SettingsInput
            label="Favicon URL"
            value={branding.faviconUrl || ""}
            onChange={(value) => setField("faviconUrl", value)}
          />
          <SettingsInput
            label="Support Email"
            value={branding.supportEmail || ""}
            onChange={(value) => setField("supportEmail", value)}
          />
          <SettingsInput
            label="Support Phone"
            value={branding.supportPhone || ""}
            onChange={(value) => setField("supportPhone", value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <SettingsInput
              label="Primary Color"
              value={branding.primaryColor || ""}
              onChange={(value) => setField("primaryColor", value)}
            />
            <SettingsInput
              label="Secondary Color"
              value={branding.secondaryColor || ""}
              onChange={(value) => setField("secondaryColor", value)}
            />
          </div>
          <div className="md:col-span-2">
            <Button onClick={save} disabled={loading}>
              {loading ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
