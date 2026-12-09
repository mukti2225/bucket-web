import { create } from "zustand";
import { RecipientInfo, DeliverySchedule, GiftMessage } from "@/types";
import { CartLineItem } from "@/store/cart.store";

interface CheckoutDraftState {
  step: 1 | 2 | 3 | 4;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  recipient: RecipientInfo;
  delivery: DeliverySchedule;
  messageCard: GiftMessage;
  paymentMethod: string;
  checkoutItems: CartLineItem[];
  orderNotes?: string;
  setStep: (step: 1 | 2 | 3 | 4) => void;
  updateSender: (sender: { name: string; phone: string; email: string }) => void;
  updateRecipient: (recipient: Partial<RecipientInfo>) => void;
  updateDelivery: (delivery: Partial<DeliverySchedule>) => void;
  updateMessageCard: (messageCard: Partial<GiftMessage>) => void;
  setPaymentMethod: (method: string) => void;
  setCheckoutItems: (items: CartLineItem[]) => void;
  resetCheckout: () => void;
}

const EMPTY_RECIPIENT: RecipientInfo = {
  name: "",
  phone: "",
  relationship: "",
  address: "",
  city: "",
  postalCode: "",
  deliveryNotes: "",
};

const EMPTY_DELIVERY: DeliverySchedule = {
  date: "",
  timeSlot: "13.00 - 16.00",
};

const EMPTY_MESSAGE: GiftMessage = {
  to: "",
  from: "",
  content: "",
};

export const useCheckoutStore = create<CheckoutDraftState>((set) => ({
  step: 1,
  senderName: "",
  senderPhone: "",
  senderEmail: "",
  recipient: EMPTY_RECIPIENT,
  delivery: EMPTY_DELIVERY,
  messageCard: EMPTY_MESSAGE,
  paymentMethod: "qris",
  checkoutItems: [],
  orderNotes: "",
  setStep: (step) => set({ step }),
  updateSender: (sender) =>
    set({
      senderName: sender.name,
      senderPhone: sender.phone,
      senderEmail: sender.email,
    }),
  updateRecipient: (recipient) =>
    set((state) => ({
      recipient: { ...state.recipient, ...recipient },
    })),
  updateDelivery: (delivery) =>
    set((state) => ({
      delivery: { ...state.delivery, ...delivery },
    })),
  updateMessageCard: (messageCard) =>
    set((state) => ({
      messageCard: { ...state.messageCard, ...messageCard },
    })),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setCheckoutItems: (checkoutItems) => set({ checkoutItems }),
  resetCheckout: () =>
    set({
      step: 1,
      recipient: EMPTY_RECIPIENT,
      delivery: EMPTY_DELIVERY,
      messageCard: EMPTY_MESSAGE,
      paymentMethod: "qris",
      checkoutItems: [],
    }),
}));
