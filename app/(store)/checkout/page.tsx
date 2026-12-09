import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--muted)]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-4 sm:px-6 sm:pb-14 sm:pt-6 lg:px-8">
        <header className="mb-6 sm:mb-8">
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--primary)]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke keranjang
          </Link>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Gifting Checkout</h1>
        </header>

        <CheckoutForm />
      </main>

      <Footer />
    </div>
  );
}
