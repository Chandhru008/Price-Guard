import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const ProductContext = createContext();

export const ProductProvider = ({ children }) => {
  const [trackedProducts, setTrackedProducts] = useState([]);
  const { token, user } = useAuth();

  const fetchTracked = async () => {
    if (!token) return;
    try {
      const res = await axios.get('/api/tracking/list', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setTrackedProducts(res.data.tracked);
    } catch (err) {
      console.error('Failed to fetch tracked products', err);
    }
  };

  useEffect(() => {
    fetchTracked();
  }, [token]);

  const addTracked = async (productData) => {
    if (!token) return;
    try {
      await axios.post('/api/tracking/add', productData, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchTracked();
    } catch (err) {
      console.error('Failed to track product', err);
    }
  };

  const removeTracked = async (id) => {
    if (!token) return;
    try {
      await axios.delete(`/api/tracking/remove/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchTracked();
    } catch (err) {
      console.error('Failed to remove product', err);
    }
  };

  return (
    <ProductContext.Provider value={{ trackedProducts, addTracked, removeTracked, refreshTracked: fetchTracked }}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => useContext(ProductContext);
