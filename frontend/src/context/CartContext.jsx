
import React, {
  createContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("shoppyCart") || "[]");
      return Array.isArray(saved)
        ? saved.filter(
            (item) =>
              item?._id &&
              Number.isInteger(Number(item.quantity)) &&
              Number(item.quantity) >= 1
          )
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("shoppyCart", JSON.stringify(items));
  }, [items]);

  const add = (product, quantity = 1) => {
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));
    if (!product?._id) return;

    setItems((current) => {
      const existing = current.find((item) => item._id === product._id);

      if (existing) {
        return current.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + amount }
            : item
        );
      }

      return [...current, { ...product, quantity: amount }];
    });
  };

  // Quantity can never go below 1.
  const update = (id, quantity) => {
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));

    setItems((current) =>
      current.map((item) =>
        item._id === id ? { ...item, quantity: amount } : item
      )
    );
  };

  // Removing a product is a separate action.
  const remove = (id) => {
    setItems((current) => current.filter((item) => item._id !== id));
  };

  const clear = () => setItems([]);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const total = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.price || 0) * item.quantity,
        0
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{ items, add, update, remove, clear, count, total }}
    >
      {children}
    </CartContext.Provider>
  );
};
