import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Loader2, CreditCard, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { usePaymentSettings } from "@/hooks/usePaymentSettings";

const AdminPaymentSettings = () => {
  const navigate = useNavigate();
  const { settings, loading, saveSettings } = usePaymentSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setForm(settings); }, [settings]);

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image file"); return; }
    if (file.size > 200 * 1024) { toast.error("Image must be under 200KB"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setForm(f => ({ ...f, customQrUrl: reader.result as string }));
      toast.success("QR image ready! Click Save Settings to apply.");
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.onerror = () => { toast.error("Failed to read image"); setUploading(false); };
    reader.readAsDataURL(file);
  };

  const handleRemoveQr = () => setForm(f => ({ ...f, customQrUrl: "" }));

  const set = (key: string, val: string) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      toast.success("Payment settings saved!");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/admin/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <div className="flex items-center gap-3 mb-6">
          <CreditCard className="w-7 h-7 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Payment Settings</h1>
            <p className="text-muted-foreground">Set UPI ID, bank details and QR shown to students during payment</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* UPI Section */}
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-lg">UPI Details</h2>
            <div className="space-y-2">
              <Label>UPI ID</Label>
              <Input placeholder="e.g. name@okaxis" value={form.upiId} onChange={e => set('upiId', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Display Name (shown on UPI app)</Label>
              <Input placeholder="e.g. Mess Management" value={form.upiName} onChange={e => set('upiName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>QR Code Image <span className="text-muted-foreground text-xs">(optional)</span></Label>
              {form.customQrUrl ? (
                <div className="flex items-start gap-3">
                  <img src={form.customQrUrl} alt="QR Preview" className="w-40 h-40 object-contain border rounded-lg" />
                  <Button type="button" variant="outline" size="sm" onClick={handleRemoveQr}>
                    <X className="w-4 h-4 mr-1" /> Remove
                  </Button>
                </div>
              ) : (
                <>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleQrUpload} />
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    {uploading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4 mr-2" />Upload QR Image</>}
                  </Button>
                </>
              )}
            </div>
          </Card>

          {/* Bank Section */}
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-lg">Bank Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Account Holder Name</Label>
                <Input placeholder="Full name" value={form.accountHolder} onChange={e => set('accountHolder', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Bank Name</Label>
                <Input placeholder="e.g. SBI, HDFC" value={form.bankName} onChange={e => set('bankName', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Account Number</Label>
                <Input placeholder="Account number" value={form.accountNumber} onChange={e => set('accountNumber', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>IFSC Code</Label>
                <Input placeholder="e.g. SBIN0001234" value={form.ifscCode} onChange={e => set('ifscCode', e.target.value)} />
              </div>
            </div>
          </Card>

          {/* Note */}
          <Card className="p-6 space-y-2">
            <Label>Payment Note / Instructions for students</Label>
            <Textarea
              placeholder="e.g. Please pay before 5th of every month. Contact admin for any issues."
              value={form.note}
              onChange={e => set('note', e.target.value)}
              rows={3}
            />
          </Card>

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Settings</>}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AdminPaymentSettings;
