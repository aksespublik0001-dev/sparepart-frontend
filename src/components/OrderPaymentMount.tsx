'use client';

import { useParams } from 'next/navigation';
import PaymentPanel from '@/components/PaymentPanel';

export default function OrderPaymentMount() {
  const { id } = useParams();
  if (!id) return null;
  return <PaymentPanel orderId={String(id)} />;
}