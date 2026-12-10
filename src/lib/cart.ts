import { useEffect, useState } from 'react';

const CART_KEY = 'sparepart_cart';

export interface CartItem {
  product_id: string;
  product_name: string;
  sku: string;
  price: number;
  weight: number;
  quantity: number;
}

export function getCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveCart(cart: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event('cart-updated'));
}

export function addToCart(
  item: Omit<CartItem, 'quantity'>,
  quantity: number = 1
): CartItem[] {
  const cart = getCart();
  const existing = cart.find((i) => i.product_id === item.product_id);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ ...item, quantity });
  }

  saveCart(cart);
  return cart;
}

export function updateQuantity(productId: string, quantity: number): CartItem[] {
  const cart = getCart().map((i) =>
    i.product_id === productId ? { ...i, quantity: Math.max(1, quantity) } : i
  );
  saveCart(cart);
  return cart;
}

export function removeFromCart(productId: string): CartItem[] {
  const cart = getCart().filter((i) => i.product_id !== productId);
  saveCart(cart);
  return cart;
}

export function clearCart(): void {
  localStorage.removeItem(CART_KEY);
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
export function useCart() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setCart(getCart());
    const handler = () => setCart(getCart());
    window.addEventListener('cart-updated', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('cart-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  return cart;
}