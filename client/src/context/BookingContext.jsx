import React, { createContext, useContext, useState } from 'react';

const BookingContext = createContext(null);

export const BookingProvider = ({ children }) => {
  const [selectedShow, setSelectedShow] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [seatTierPrices, setSeatTierPrices] = useState({
    vip: 450,
    premium: 280,
    classic: 190,
  });

  const toggleSeat = (seat) => {
    if (seat.isBooked) return;

    setSelectedSeats((prev) => {
      const exists = prev.find((s) => s.seatCode === seat.seatCode);
      if (exists) {
        return prev.filter((s) => s.seatCode !== seat.seatCode);
      } else {
        if (prev.length >= 10) {
          alert('Maximum 10 seats can be booked in a single transaction.');
          return prev;
        }
        return [...prev, seat];
      }
    });
  };

  const clearSeats = () => {
    setSelectedSeats([]);
  };

  const calculateSubtotal = () => {
    return selectedSeats.reduce((sum, s) => sum + (s.price || 200), 0);
  };

  const calculateConvenienceFee = () => {
    if (selectedSeats.length === 0) return 0;
    return parseFloat((35.40 + selectedSeats.length * 5.0).toFixed(2));
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateConvenienceFee();
  };

  return (
    <BookingContext.Provider
      value={{
        selectedShow,
        setSelectedShow,
        selectedSeats,
        setSelectedSeats,
        seatTierPrices,
        setSeatTierPrices,
        toggleSeat,
        clearSeats,
        calculateSubtotal,
        calculateConvenienceFee,
        calculateTotal,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
};
