import React, { useState, useContext } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { clearCart } from '../redux/cartSlice';

const Checkout = () => {
  const { user } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: '', street: '', city: '', postalCode: '', country: ''
  });
  const [isSuccess, setIsSuccess] = useState(false);

  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const handlePayment = async () => {
    try {
      const orderRes = await fetch('/api/payment/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalPrice })
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        return alert("Payment failed to initialize");
      }

      const keyRes = await fetch('/api/payment/key');
      const { key } = await keyRes.json();

      const options = {
        key,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'ShopNest',
        description: 'Test Transaction',
        order_id: orderData.id,
        handler: async function (response) {
          try {
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response)
            });
            if (verifyRes.ok) {
              const saveOrderRes = await fetch('/api/orders', {
                method: 'POST',
                headers: { 
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${user.token}`
                },
                body: JSON.stringify({
                  items: cartItems,
                  totalAmount: totalPrice,
                  address,
                  paymentId: response.razorpay_payment_id
                })
              });

              if (saveOrderRes.ok) {
                dispatch(clearCart());
                localStorage.removeItem('cartItems');
                setIsSuccess(true);
                setTimeout(() => {
                  navigate('/profile');
                }, 2000);
              } else {
                const errData = await saveOrderRes.json();
                alert(`Order saving failed: ${errData.message || 'Unknown server error'}`);
              }
            } else {
              const errData = await verifyRes.json();
              alert(`Payment verification failed: ${errData.message || 'Invalid Signature'}`);
            }
          } catch (handlerErr) {
            console.error("Handler Error:", handlerErr);
            alert("A network error occurred while finalizing your payment. Please contact support.");
          }
        },
        prefill: {
          name: address.fullName,
          email: user?.email,
          contact: '9999999999'
        },
        theme: {
          color: '#f97316'
        }
      };
      
      const rzp1 = new window.Razorpay(options);
      rzp1.open();
    } catch (error) {
      console.error(error);
    }
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      alert("Please login first");
      navigate('/login');
      return;
    }
    handlePayment();
  };

  if (isSuccess) {
    return (
      <div className="checkout-container" style={{ textAlign: 'center', padding: '50px', background: '#18181b', borderRadius: '12px', marginTop: '40px', color: '#fff' }}>
        <h2 style={{ color: '#10b981', fontSize: '2rem', marginBottom: '20px' }}>Payment Successful!</h2>
        <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '10px' }}>Your order has been placed successfully.</p>
        <p style={{ color: '#a1a1aa' }}>Redirecting to your profile...</p>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-content">
        <form onSubmit={handleSubmit} className="shipping-form">
          <h3>Shipping Address</h3>
          <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
          <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
          <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
          <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({...address, postalCode: e.target.value})} />
          <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
          <div className="checkout-summary">
            <h4>Total to Pay: ₹{totalPrice.toFixed(2)}</h4>
            <button type="submit" className="btn">Pay Now</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
