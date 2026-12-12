import { useEffect, useState } from 'react';

const getCartKey = (userId?: string) => {
  const uid = userId ?? (typeof window !== 'undefined' ? localStorage.getItem('sparepart_active_user') : null);
  return uid ? `sparepart_cart_${uid}` : 'sparepart_cart_guest';
};

export interface CartItem {
  product_id: string;
  product_name: string;
  sku: string;
  price: number;
  weight: number;
  quantity: number;
}

export function getCart(userId?: string): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(getCartKey(userId)) || '[]');
  } catch {
    return [];
  }
}

function saveCart(cart: CartItem[], userId?: string) {
  localStorage.setItem(getCartKey(userId), JSON.stringify(cart));
  window.dispatchEvent(new Event('cart-updated'));
}

export function addToCart(
  item: Omit<CartItem, 'quantity'>,
  quantity: number = 1,
  userId?: string
): CartItem[] {
  const cart = getCart(userId);
  const existing = cart.find((i) => i.product_id === item.product_id);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ ...item, quantity });
  }

  saveCart(cart, userId);
  return cart;
}

export function updateQuantity(productId: string, quantity: number, userId?: string): CartItem[] {
  const cart = getCart(userId).map((i) =>
    i.product_id === productId ? { ...i, quantity: Math.max(1, quantity) } : i
  );
  saveCart(cart);
  return cart;
}

export function removeFromCart(productId: string, userId?: string): CartItem[] {
  const cart = getCart(userId).filter((i) => i.product_id !== productId);
  saveCart(cart);
  return cart;
}

export function clearCart(userId?: string): void {
  if (userId) {
    localStorage.removeItem(getCartKey(userId));
  } else {
    localStorage.removeItem(getCartKey());
  }
  window.dispatchEvent(new Event('cart-updated'));
}

export function cartTotals(cart: CartItem[]) {
  return {
    subtotal: cart.reduce((s, i) => s + i.price * i.quantity, 0),
    totalWeight: cart.reduce((s, i) => s + i.weight * i.quantity, 0),
    itemCount: cart.reduce((s, i) => s + i.quantity, 0),
  };
}

// Hook: auto-sync dengan localStorage
export function useCart(userId?: string) {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setCart(getCart(userId));
    const handler = () => setCart(getCart(userId));
    window.addEventListener('cart-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('cart-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  return cart;
}