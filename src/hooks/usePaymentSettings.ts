import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface PaymentSettings {
  upiId: string;
  upiName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  accountHolder: string;
  customQrUrl: string; // optional uploaded QR image URL
  note: string;
}

const SETTINGS_DOC = 'config/paymentSettings';

const defaultSettings: PaymentSettings = {
  upiId: '',
  upiName: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  accountHolder: '',
  customQrUrl: '',
  note: '',
};

export const usePaymentSettings = () => {
  const [settings, setSettings] = useState<PaymentSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const snap = await getDoc(doc(db, 'config', 'paymentSettings'));
      if (snap.exists()) setSettings(snap.data() as PaymentSettings);
    } catch (e) {
      console.error('Error fetching payment settings:', e);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (data: PaymentSettings) => {
    await setDoc(doc(db, 'config', 'paymentSettings'), data);
    setSettings(data);
  };

  useEffect(() => { fetchSettings(); }, []);

  return { settings, loading, saveSettings, refetch: fetchSettings };
};
