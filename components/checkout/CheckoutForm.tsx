"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowRight, Building2, Check, CreditCard, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/context/CartContext";
import { useCheckoutStore } from "@/store/checkout.store";
import { useAuthStore } from "@/store/auth.store";
import { orderService } from "@/services/order.service";
import { settingsService } from "@/services/settings.service";
import { addressService } from "@/services/address.service";
import { recipientService } from "@/services/recipient.service";
import { Address, Recipient } from "@/types";
import { formatCurrency } from "@/utils/currency";

const STEPS = [
  { id: 1, label: "Penerima" },
  { id: 2, label: "Pengiriman" },
  { id: 3, label: "Pembayaran" },
] as const;

type CheckoutStep = (typeof STEPS)[number]["id"];

const DELIVERY_SLOTS = ["08.00 - 12.00", "13.00 - 16.00", "16.00 - 20.00"];

const PAYMENT_METHODS = [
  { id: "qris", name: "QRIS", description: "GoPay, OVO, ShopeePay, dan DANA", icon: QrCode },
  { id: "bca", name: "BCA Virtual Account", icon: Building2 },
  { id: "mandiri", name: "Mandiri Livin’ Virtual Account", icon: Building2 },
  { id: "cc", name: "Kartu Kredit / Debit Online", description: "Visa dan Mastercard", icon: CreditCard },
];

const textareaClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base focus-visible:outline-2 focus-visible:outline-[var(--primary)]";

export default function CheckoutForm() {
  const router = useRouter();
  const { items, totalAmount, clearCart } = useCart();
  const { user } = useAuthStore();
  const { updateRecipient, updateDelivery, updateMessageCard, setPaymentMethod, resetCheckout } = useCheckoutStore();
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(1);
  const [isProcessing, startPaymentTransition] = useTransition();
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deliverySlot, setDeliverySlot] = useState("13.00 - 16.00");
  const [giftMessage, setGiftMessage] = useState("");
  const [selectedPayment, setSelectedPayment] = useState("qris");
  const [shippingFee, setShippingFee] = useState(30000);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [savedRecipients, setSavedRecipients] = useState<Recipient[]>([]);
  const [showSavedPicker, setShowSavedPicker] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [settingsRes, addrRes, recRes] = await Promise.all([
        settingsService.getSettings(),
        user ? addressService.getAddresses() : Promise.resolve({ success: false, data: [] as Address[] }),
        user ? recipientService.getRecipients() : Promise.resolve({ success: false, data: [] as Recipient[] }),
      ]);
      if (!active) return;
      if (settingsRes.success && settingsRes.data) {
        setShippingFee(settingsRes.data.deliveryFee);
      }
      if (addrRes.success && Array.isArray(addrRes.data)) {
        setSavedAddresses(addrRes.data);
        const def = addrRes.data.find((a) => a.isDefault) || addrRes.data[0];
        if (def) {
          setRecipientName((prev) => prev || def.recipientName);
          setRecipientPhone((prev) => prev || def.phone);
          setRecipientAddress((prev) => prev || `${def.addressLine}, ${def.city}`);
        }
      }
      if (recRes.success && Array.isArray(recRes.data)) {
        setSavedRecipients(recRes.data);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const subtotal = totalAmount;
  const grandTotal = subtotal + (items.length > 0 ? shippingFee : 0);
  const summaryItems = items;

  function validateStep(step: CheckoutStep): string | null {
    if (step === 1) {
      if (!recipientName.trim() || !recipientPhone.trim() || !recipientAddress.trim()) {
        return "Silakan lengkapi nama, nomor HP, dan alamat penerima terlebih dahulu.";
      }
    }
    if (step === 2) {
      if (!deliveryDate.trim() || !deliverySlot.trim()) {
        return "Silakan pilih tanggal dan slot waktu pengiriman terlebih dahulu.";
      }
    }
    return null;
  }

  function goToStep(targetStep: CheckoutStep) {
    setFormError(null);
    if (targetStep > currentStep) {
      for (let s = 1; s < targetStep; s += 1) {
        const err = validateStep(s as CheckoutStep);
        if (err) {
          setFormError(err);
          setCurrentStep(s as CheckoutStep);
          return;
        }
      }
    }
    setCurrentStep(targetStep);
    requestAnimationFrame(() => {
      stepHeading.current?.focus();
    });
  }

  async function handleNext() {
    setFormError(null);
    const err = validateStep(currentStep);
    if (err) {
      setFormError(err);
      return;
    }

    if (currentStep !== 3) {
      goToStep((currentStep + 1) as CheckoutStep);
      return;
    }

    if (items.length === 0) {
      setFormError("Keranjang Anda masih kosong. Silakan pilih produk terlebih dahulu.");
      return;
    }

    if (!user) {
      router.push("/login?redirect=/checkout");
      return;
    }

    setIsCreatingOrder(true);
    const trimmedName = recipientName.trim();
    const trimmedPhone = recipientPhone.trim();
    const trimmedAddress = recipientAddress.trim();
    const trimmedMessage = giftMessage.trim();

    updateRecipient({ name: trimmedName, phone: trimmedPhone, address: trimmedAddress });
    updateDelivery({ date: deliveryDate, timeSlot: deliverySlot });
    updateMessageCard({ content: trimmedMessage });
    setPaymentMethod(selectedPayment);

    const res = await orderService.createOrder({
      customerName: user.name || user.email,
      customerEmail: user.email,
      customerPhone: user.phone || trimmedPhone || "-",
      recipient: {
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        city: "Jakarta",
      },
      delivery: {
        date: deliveryDate,
        timeSlot: deliverySlot,
      },
      messageCard: trimmedMessage
        ? {
            to: trimmedName,
            from: user.name || "",
            content: trimmedMessage,
          }
        : undefined,
      items,
      subtotal,
      deliveryFee: shippingFee,
      total: grandTotal,
    });

    if (!res.success || !res.data) {
      setIsCreatingOrder(false);
      setFormError(res.error?.message || "Gagal membuat pesanan. Silakan coba lagi.");
      return;
    }

    await clearCart();
    resetCheckout();
    setIsCreatingOrder(false);
    const createdOrderNumber = res.data.orderNumber;
    startPaymentTransition(() =>
      router.push(`/checkout/payment?orderNumber=${encodeURIComponent(createdOrderNumber)}`)
    );
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,23rem)] lg:gap-8">
      <Card className="min-w-0 overflow-hidden">
        <nav aria-label="Langkah checkout" className="border-b border-[var(--border)] px-4 py-4 sm:px-6">
          <ol className="grid grid-cols-3 gap-1 sm:gap-3">
            {STEPS.map(({ id, label }) => (
              <li key={id} className="min-w-0">
                <div
                  aria-current={currentStep === id ? "step" : undefined}
                  className={`flex min-h-11 w-full flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-xs font-medium select-none sm:flex-row sm:gap-2 sm:text-sm ${
                    currentStep === id
                      ? "bg-[var(--sage-light)] text-[var(--primary)]"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                      id <= currentStep
                        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {id < currentStep ? <Check className="size-3.5" /> : id}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="checkout-step" className="min-w-0 p-4 sm:p-6 lg:p-8">
          {formError && (
            <div className="mb-4 rounded-xl border border-[#B84A4A]/20 bg-[#B84A4A]/10 p-3 text-xs text-[#B84A4A]">
              {formError}
            </div>
          )}
          <h2 id="checkout-step" ref={stepHeading} tabIndex={-1} className="mb-5 scroll-mt-28 rounded text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--primary)]">
            {currentStep === 1 && "Informasi Penerima"}
            {currentStep === 2 && "Jadwal Pengiriman"}
            {currentStep === 3 && "Metode Pembayaran"}
          </h2>

          {currentStep === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(savedAddresses.length > 0 || savedRecipients.length > 0) && (
                <div className="sm:col-span-2 space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowSavedPicker((v) => !v)}
                  >
                    {showSavedPicker ? "Tutup Daftar Tersimpan" : "Pilih dari Alamat / Penerima Tersimpan"}
                  </Button>

                  {showSavedPicker && (
                    <div className="grid gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-3 sm:grid-cols-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={`addr-${addr.id}`}
                          type="button"
                          onClick={() => {
                            setRecipientName(addr.recipientName);
                            setRecipientPhone(addr.phone);
                            setRecipientAddress(`${addr.addressLine}, ${addr.city}`);
                            setShowSavedPicker(false);
                          }}
                          className="cursor-pointer rounded-lg border border-[var(--border)] bg-white p-2.5 text-left text-xs hover:border-[var(--primary)] transition"
                        >
                          <p className="font-semibold text-[#24211F]">
                            {addr.label} — {addr.recipientName}
                          </p>
                          <p className="text-[11px] text-[#766F69] truncate">
                            {addr.addressLine}, {addr.city}
                          </p>
                        </button>
                      ))}
                      {savedRecipients.map((rec) => (
                        <button
                          key={`rec-${rec.id}`}
                          type="button"
                          onClick={() => {
                            setRecipientName(rec.name);
                            setRecipientPhone(rec.phone);
                            setRecipientAddress(`${rec.address}, ${rec.city}`);
                            setShowSavedPicker(false);
                          }}
                          className="cursor-pointer rounded-lg border border-[var(--border)] bg-white p-2.5 text-left text-xs hover:border-[var(--primary)] transition"
                        >
                          <p className="font-semibold text-[#24211F]">
                            {rec.name} ({rec.relationship || "Penerima"})
                          </p>
                          <p className="text-[11px] text-[#766F69] truncate">
                            {rec.address}, {rec.city}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <Input
                id="recipient-name"
                label="Nama Penerima"
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                placeholder="Contoh: Cantika Budi Santosa"
                className="text-base"
              />
              <Input
                id="recipient-phone"
                label="Nomor Telepon (WhatsApp)"
                type="tel"
                value={recipientPhone}
                onChange={(event) => setRecipientPhone(event.target.value)}
                placeholder="08xxxxxxxxxx"
                className="text-base"
              />
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="recipient-address" className="block text-xs font-semibold">Alamat Lengkap</label>
                <textarea
                  id="recipient-address"
                  rows={3}
                  value={recipientAddress}
                  onChange={(event) => setRecipientAddress(event.target.value)}
                  placeholder="Contoh: Jl. Melati No. 10, Jakarta Selatan"
                  className={textareaClass}
                />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-5">
              <div className="w-full sm:max-w-64">
                <Input
                  id="delivery-date"
                  label="Tanggal Pengiriman"
                  type="date"
                  value={deliveryDate}
                  onChange={(event) => setDeliveryDate(event.target.value)}
                  className="min-w-0 text-base"
                />
              </div>

              <fieldset className="min-w-0">
                <legend className="mb-2 text-sm font-semibold">Waktu Pengiriman</legend>
                <div className="grid gap-2 min-[380px]:grid-cols-3">
                  {DELIVERY_SLOTS.map((slot) => (
                    <label
                      key={slot}
                      className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] px-2 py-2 text-xs leading-tight has-checked:border-[var(--primary)] has-checked:bg-[var(--sage-light)] has-checked:font-semibold sm:gap-2 sm:text-sm"
                    >
                      <input
                        type="radio"
                        name="delivery-slot"
                        value={slot}
                        checked={deliverySlot === slot}
                        onChange={() => setDeliverySlot(slot)}
                        className="size-4 shrink-0 accent-[var(--primary)]"
                      />
                      {slot}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <label htmlFor="gift-message" className="block text-sm font-semibold">Pesan untuk Penerima</label>
                <textarea
                  id="gift-message"
                  aria-describedby="gift-message-length"
                  rows={3}
                  maxLength={200}
                  value={giftMessage}
                  onChange={(event) => setGiftMessage(event.target.value)}
                  placeholder="Tulis pesan yang ingin disertakan bersama bunga..."
                  className={textareaClass}
                />
                <p id="gift-message-length" className="text-right text-xs text-[var(--muted-foreground)]">{giftMessage.length}/200 karakter</p>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <fieldset aria-labelledby="checkout-step" className="min-w-0 space-y-2">
              {PAYMENT_METHODS.map(({ id, name, description, icon: Icon }) => (
                <label
                  key={id}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] p-3 hover:border-[var(--sage)] has-checked:border-[var(--primary)] has-checked:bg-[var(--sage-light)]"
                >
                  <Icon className="size-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{name}</span>
                    {description && <span className="mt-0.5 block text-xs text-[var(--muted-foreground)]">{description}</span>}
                  </span>
                  <input
                    type="radio"
                    name="payment-method"
                    value={id}
                    checked={selectedPayment === id}
                    onChange={() => setSelectedPayment(id)}
                    className="size-4 shrink-0 accent-[var(--primary)]"
                  />
                </label>
              ))}
            </fieldset>
          )}
        </section>
      </Card>

      <aside aria-labelledby="checkout-summary" className="min-w-0">
        <Card className="p-4 sm:p-6">
          <h2 id="checkout-summary" className="mb-4 text-2xl font-semibold">Ringkasan Pesanan</h2>

          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {summaryItems.map((item) => {
              const addonsTotal = item.addons.reduce((sum, addon) => sum + addon.price, 0);
              const lineTotal = (item.variantPrice + addonsTotal) * item.quantity;

              return (
                <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-3 text-sm min-[380px]:grid-cols-[auto_minmax(0,1fr)_auto]">
                  <div className="relative row-span-2 size-12 overflow-hidden rounded-lg bg-[var(--muted)]">
                    <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                  </div>
                  <div className="min-w-0 wrap-break-word">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{item.quantity} × {item.variantName}</p>
                    {item.addons.map((addon) => (
                      <p key={addon.id} className="mt-1 text-xs text-[var(--muted-foreground)]">+ {addon.name}</p>
                    ))}
                  </div>
                  <p className="whitespace-nowrap font-medium">{formatCurrency(lineTotal)}</p>
                </li>
              );
            })}
          </ul>

          <dl className="space-y-2 py-4 text-sm">
            <div className="flex justify-between gap-3 text-[var(--muted-foreground)]">
              <dt>Subtotal</dt>
              <dd className="whitespace-nowrap">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-[var(--muted-foreground)]">
              <dt>Ongkos Kirim</dt>
              <dd className="whitespace-nowrap">{formatCurrency(shippingFee)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-[var(--border)] pt-3 text-base font-semibold">
              <dt>Total Pembayaran</dt>
              <dd className="whitespace-nowrap text-[var(--primary)]">{formatCurrency(grandTotal)}</dd>
            </div>
          </dl>

          <Button type="button" onClick={handleNext} isLoading={isProcessing || isCreatingOrder} className="w-full">
            {isProcessing || isCreatingOrder ? "Membuat pesanan…" : (
              <>
                {currentStep === 1 && "Lanjut ke Pengiriman"}
                {currentStep === 2 && "Lanjut ke Pembayaran"}
                {currentStep === 3 && "Bayar Sekarang"}
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </>
            )}
          </Button>

          {currentStep > 1 && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => goToStep(currentStep === 2 ? 1 : 2)}
              disabled={isProcessing}
              className="mt-2 w-full"
            >
              Kembali ke Langkah Sebelumnya
            </Button>
          )}
        </Card>
      </aside>
    </div>
  );
}
