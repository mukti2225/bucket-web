"use client";

import { useEffect, useState } from "react";
import { Check, Clock, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { settingsService } from "@/services/settings.service";

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState("Florétta Florist & Gifting");
  const [cutoffTime, setCutoffTime] = useState("15:00");
  const [deliveryFee, setDeliveryFee] = useState("30000");
  const [announcement, setAnnouncement] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await settingsService.getSettings();
      if (active && res.success && res.data) {
        setStoreName(res.data.storeName);
        setCutoffTime(res.data.cutoffTime);
        setDeliveryFee(String(res.data.deliveryFee));
        setAnnouncement(res.data.announcement);
      }
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await settingsService.updateSettings({
      storeName,
      cutoffTime,
      deliveryFee: Number(deliveryFee) || 0,
      announcement,
    });
    setIsSaving(false);

    if (res.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#24211F]">
          Pengaturan Toko &amp; Operasional
        </h1>
        <p className="text-xs text-[#766F69] mt-0.5">
          Atur jam operasional pesanan same-day, ongkos kirim standar, dan pengumuman banner website.
        </p>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-xs text-[#766F69]">
          Memuat pengaturan dari database...
        </Card>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {saved && (
            <div className="flex items-center gap-2 rounded-xl bg-[#3F7D5A]/10 border border-[#3F7D5A]/20 p-3 text-xs text-[#3F7D5A]">
              <Check className="h-4 w-4" />
              <span>Pengaturan operasional berhasil disimpan ke database.</span>
            </div>
          )}

          <Card className="border border-[#E8E1DC]">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#315C4C]" />
                <span>Jam Operasional &amp; Batas Pengiriman (Cut-off Time)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Nama Toko / Brand"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                />
                <Input
                  label="Batas Jam Pemesanan Hari yang Sama (Same-Day Cut-off)"
                  type="time"
                  value={cutoffTime}
                  onChange={(e) => setCutoffTime(e.target.value)}
                  helperText="Pesanan lewat jam ini otomatis dialihkan ke slot pengiriman besok pagi."
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[#E8E1DC]">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#315C4C]" />
                <span>Ongkos Kirim &amp; Banner Pengumuman</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Tarif Flat Ongkos Kirim Kurir Florist (Rp)"
                type="number"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
              />
              <Input
                label="Teks Banner Pengumuman Atas Website"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="lg" isLoading={isSaving}>
              Simpan Pengaturan
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
