import React, { createContext, useState, useContext } from 'react';

const CartContext = createContext({});

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);

  // Add medicine item to cart
  const addToCart = (medicine, quantity = 1) => {
    setCartItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.medicineId === medicine._id);
      
      // Stock protection checks
      const newQty = existingItem ? existingItem.quantity + quantity : quantity;
      if (newQty > medicine.stockQuantity) {
        throw new Error(
          `Cannot add item. Maximum available stock is ${medicine.stockQuantity}. You already have ${existingItem ? existingItem.quantity : 0} in cart.`
        );
      }

      if (existingItem) {
        return prevItems.map((item) =>
          item.medicineId === medicine._id
            ? { ...item, quantity: newQty, totalPrice: Number((medicine.price * newQty).toFixed(2)) }
            : item
        );
      } else {
        return [
          ...prevItems,
          {
            medicineId: medicine._id,
            name: medicine.name,
            price: medicine.price,
            quantity,
            unit: medicine.unit,
            totalPrice: Number((medicine.price * quantity).toFixed(2)),
          },
        ];
      }
    });
  };

  // Remove single medicine item
  const removeFromCart = (medicineId) => {
    setCartItems((prevItems) => prevItems.filter((item) => item.medicineId !== medicineId));
  };

  // Modify quantities inside cart
  const updateQuantity = (medicineId, newQty, stockQuantity) => {
    if (newQty <= 0) {
      removeFromCart(medicineId);
      return;
    }

    if (newQty > stockQuantity) {
      throw new Error(`Requested quantity exceeds available stock of ${stockQuantity}.`);
    }

    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.medicineId === medicineId
          ? { ...item, quantity: newQty, totalPrice: Number((item.price * newQty).toFixed(2)) }
          : item
      )
    );
  };

  // Clear shopping cart
  const clearCart = () => {
    setCartItems([]);
  };

  // Calculated totals
  const cartTotal = Number(
    cartItems.reduce((acc, item) => acc + item.totalPrice, 0).toFixed(2)
  );

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        totalItemsCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
