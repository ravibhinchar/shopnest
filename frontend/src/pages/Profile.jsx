import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchMyOrders = async () => {
      try {
        const res = await fetch('/api/orders/myorders', {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await res.json();
        if (res.ok) {
          setOrders(Array.isArray(data) ? data : []);
        } else {
          if (res.status === 401) {
             logout();
             navigate('/login');
          }
          setOrders([]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchMyOrders();
  }, [user, navigate, logout]);

  const handleCancelSubmit = async () => {
    if (!cancelReason) return alert("Please select a reason");
    const finalReason = cancelReason === 'Other' ? customReason : cancelReason;
    if (cancelReason === 'Other' && !finalReason) return alert("Please enter a custom reason");

    try {
      const res = await fetch(`/api/orders/${cancelModalOrder._id}/cancel`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
        body: JSON.stringify({ cancelReason: finalReason })
      });
      if (res.ok) {
        const updatedOrder = await res.json();
        setOrders(orders.map(o => o._id === cancelModalOrder._id ? updatedOrder : o));
        setCancelModalOrder(null);
        setCancelReason('');
        setCustomReason('');
        alert("Order cancelled successfully");
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to cancel order');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '30px', background: '#18181b', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', color: '#fafafa' };
  const badgeStyle = { background: 'rgba(249,115,22,0.1)', color: '#f97316', padding: '6px 12px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold', display: 'inline-block' };
  const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
  const modalStyle = { background: '#18181b', padding: '30px', borderRadius: '12px', border: '1px solid #3f3f46', width: '90%', maxWidth: '500px', color: '#fff' };

  if (!user) return null;

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '30px', marginBottom: '30px' }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: '2.2rem', marginBottom: '10px' }}>My Profile</h2>
          <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '5px' }}><strong>Name:</strong> {user.name}</p>
          <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '15px' }}><strong>Email:</strong> {user.email}</p>
          {user.role === 'admin' && <span style={badgeStyle}>Account Type: {user.role.toUpperCase()}</span>}
        </div>
        <button onClick={handleLogout} className="btn" style={{ background: '#ef4444', boxShadow: 'none' }}>Logout</button>
      </div>

      <h3 style={{ color: '#f97316', marginBottom: '20px', fontSize: '1.5rem' }}>Order History</h3>
      {loading ? (
        <p style={{ color: '#a1a1aa' }}>Fetching your orders...</p>
      ) : orders.length === 0 ? (
        <div style={{ background: '#09090b', padding: '30px', borderRadius: '8px', textAlign: 'center', border: '1px solid #27272a' }}>
          <p style={{ color: '#a1a1aa', marginBottom: '15px' }}>You haven't placed any orders yet.</p>
          {user.role !== 'admin' && <Link to="/shop" className="btn">Start Shopping</Link>}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {orders.map(order => (
            <div key={order._id} style={{ background: '#09090b', padding: '20px', borderRadius: '12px', border: '1px solid #27272a', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
              <div>
                <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '5px' }}>Order ID: <span style={{ color: '#fff' }}>{order._id}</span></p>
                <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '5px' }}>Placed On: <span style={{ color: '#fff' }}>{new Date(order.createdAt).toLocaleDateString()}</span></p>
                <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>Total: <strong style={{ color: '#10b981' }}>₹{order.totalAmount.toFixed(2)}</strong></p>
                <div style={{ marginTop: '10px' }}>
                  <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '4px' }}>Items:</p>
                  <ul style={{ paddingLeft: '15px', margin: 0, color: '#fff', fontSize: '0.85rem' }}>
                    {order.items?.map((item, idx) => (
                      <li key={idx}>{item.productId?.name || 'Unknown Product'} (x{item.qty})</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <span style={{ 
                    background: order.status === 'Delivered' ? 'rgba(16,185,129,0.1)' : order.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', 
                    color: order.status === 'Delivered' ? '#10b981' : order.status === 'Cancelled' ? '#ef4444' : '#f59e0b',
                    padding: '6px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.85rem'
                  }}>
                    {order.status}
                  </span>
                  <span style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '6px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.85rem' }}>
                    Payment: {order.paymentStatus || 'Paid'}
                  </span>
                </div>
                
                {order.status === 'Cancelled' && (
                  <div style={{ marginTop: '8px', textAlign: 'right', fontSize: '0.85rem' }}>
                    {order.refundStatus && order.refundStatus !== 'NotRequested' && (
                      <span style={{ display: 'block', marginBottom: '4px', color: order.refundStatus === 'Failed' ? '#ef4444' : '#a1a1aa' }}>
                        Refund Status: <strong style={{ color: order.refundStatus === 'Completed' ? '#10b981' : order.refundStatus === 'Failed' ? '#ef4444' : '#f59e0b' }}>{order.refundStatus}</strong>
                      </span>
                    )}
                    <p style={{ color: '#a1a1aa', margin: '2px 0' }}>Cancelled By: <span style={{ color: '#ef4444' }}>{order.cancelledBy || 'User'}</span></p>
                    <p style={{ color: '#a1a1aa', margin: '2px 0' }}>Reason: <span style={{ color: '#fff' }}>{order.cancelReason || 'N/A'}</span></p>
                  </div>
                )}

                {order.status === 'Pending' && (
                  <button onClick={() => setCancelModalOrder(order)} className="btn" style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '6px 16px', fontSize: '0.9rem', marginTop: '5px' }}>
                    Cancel Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {cancelModalOrder && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3>Cancel Order</h3>
            <p style={{ color: '#a1a1aa', marginBottom: '15px' }}>Why are you cancelling this order?</p>
            
            {['Ordered by mistake', 'Found a better price', 'Delivery is taking too long', 'Changed my mind', 'Other'].map(reason => (
              <label key={reason} style={{ display: 'block', marginBottom: '10px', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  name="userCancelReason" 
                  value={reason}
                  checked={cancelReason === reason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  style={{ marginRight: '10px' }}
                />
                {reason}
              </label>
            ))}
            
            {cancelReason === 'Other' && (
              <input 
                type="text" 
                placeholder="Type your reason..." 
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                style={{ width: '100%', padding: '10px', marginTop: '10px', background: '#27272a', border: '1px solid #3f3f46', color: '#fff', borderRadius: '4px' }}
              />
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
              <button onClick={() => setCancelModalOrder(null)} className="btn" style={{ background: '#3f3f46' }}>Close</button>
              <button onClick={handleCancelSubmit} className="btn" style={{ background: '#ef4444' }}>Confirm Cancel</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Profile;
