import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const AdminOrders = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);

  // Modals state
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [detailsModalOrder, setDetailsModalOrder] = useState(null);

  const fetchOrders = async () => {
    const res = await fetch('/api/orders', {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    const data = await res.json();
    setOrders(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const handleDeliver = async (id) => {
    if (!window.confirm("Mark this order as Delivered?")) return;
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ status: 'Delivered' })
    });
    if (res.ok) {
      setOrders(orders.map(order => order._id === id ? { ...order, status: 'Delivered' } : order));
    } else {
      alert("Failed to update status");
    }
  };

  const handleCancelSubmit = async () => {
    if (!cancelReason) return alert("Please select a reason");
    const finalReason = cancelReason === 'Other' ? customReason : cancelReason;
    if (cancelReason === 'Other' && !finalReason) return alert("Please enter a custom reason");

    const res = await fetch(`/api/orders/${cancelModalOrder._id}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ cancelReason: finalReason })
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders(orders.map(order => order._id === cancelModalOrder._id ? updated : order));
      setCancelModalOrder(null);
      setCancelReason('');
      setCustomReason('');
    } else {
      const err = await res.json();
      alert(err.message || "Cancel failed");
    }
  };

  const handleRetryRefund = async (id) => {
    if (!window.confirm("Retry refund for this order?")) return;
    const res = await fetch(`/api/orders/${id}/refund/retry`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders(orders.map(order => order._id === id ? updated : order));
      alert("Refund retry initiated");
    } else {
      alert("Refund retry failed");
    }
  };

  return (
    <div style={containerStyle}>
      <h2 style={{ color: '#f97316', marginBottom: '20px' }}>Manage Orders</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={tableStyle}>
          <thead>
            <tr style={rowStyle}>
              <th style={thStyle}>ORDER ID</th>
              <th style={thStyle}>USER</th>
              <th style={thStyle}>STATUS</th>
              <th style={thStyle}>PAYMENT / REFUND</th>
              <th style={thStyle}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(order => (
              <tr key={order._id} style={rowStyle}>
                <td style={tdStyle}>{order._id.substring(0, 8)}...</td>
                <td style={tdStyle}>{order.userId?.name || 'Deleted User'}</td>
                <td style={tdStyle}>
                  <span style={{ 
                    background: order.status === 'Delivered' ? 'rgba(16,185,129,0.1)' : order.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', 
                    color: order.status === 'Delivered' ? '#10b981' : order.status === 'Cancelled' ? '#ef4444' : '#f59e0b',
                    padding: '6px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.85rem'
                  }}>
                    {order.status}
                  </span>
                </td>
                <td style={tdStyle}>
                  <div style={{ fontSize: '0.85rem' }}>
                    <span style={{ color: '#3b82f6' }}>{order.paymentStatus || 'Paid'}</span>
                    {order.status === 'Cancelled' && order.refundStatus && order.refundStatus !== 'NotRequested' && (
                      <span style={{ display: 'block', marginTop: '4px', color: order.refundStatus === 'Completed' ? '#10b981' : order.refundStatus === 'Failed' ? '#ef4444' : '#f59e0b' }}>
                        Refund: {order.refundStatus}
                      </span>
                    )}
                  </div>
                </td>
                <td style={tdStyle}>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button onClick={() => setDetailsModalOrder(order)} className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#3f3f46', boxShadow: 'none', border: 'none' }}>View</button>
                    
                    {order.status === 'Pending' && (
                      <>
                        <button onClick={() => handleDeliver(order._id)} className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#10b981', boxShadow: 'none', border: 'none' }}>Deliver</button>
                        <button onClick={() => setCancelModalOrder(order)} className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem', background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', boxShadow: 'none' }}>Cancel</button>
                      </>
                    )}
                    
                    {order.status === 'Cancelled' && order.refundStatus === 'Failed' && (
                      <button onClick={() => handleRetryRefund(order._id)} className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#eab308', color: '#fff', boxShadow: 'none', border: 'none' }}>Retry Refund</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3>Cancel Order</h3>
            <p style={{ color: '#a1a1aa', marginBottom: '15px' }}>Reason for cancelling order {cancelModalOrder._id.substring(0,8)}:</p>
            
            {['Out of Stock', 'Damaged Product', 'Duplicate Order', 'Payment Issue', 'Other'].map(reason => (
              <label key={reason} style={{ display: 'block', marginBottom: '10px', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  name="adminCancelReason" 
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
                placeholder="Type custom reason..." 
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

      {/* Order Details Modal */}
      {detailsModalOrder && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3>Order Details</h3>
            <div style={{ marginTop: '15px', color: '#a1a1aa', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <p><strong>Order ID:</strong> {detailsModalOrder._id}</p>
              <p><strong>Customer:</strong> {detailsModalOrder.userId?.name} ({detailsModalOrder.address?.email || 'No email'})</p>
              <p><strong>Status:</strong> <span style={{ color: '#fff' }}>{detailsModalOrder.status}</span></p>
              <p><strong>Total Amount:</strong> ₹{detailsModalOrder.totalAmount?.toFixed(2)}</p>
              <p style={{ marginTop: '5px' }}><strong>Items:</strong></p>
              <ul style={{ paddingLeft: '20px', margin: 0 }}>
                {detailsModalOrder.items?.map((item, idx) => (
                  <li key={idx}>{item.productId?.name || 'Unknown Product'} (x{item.qty})</li>
                ))}
              </ul>
              
              <hr style={{ borderColor: '#27272a', margin: '10px 0' }} />
              
              <p><strong>Payment Status:</strong> {detailsModalOrder.paymentStatus}</p>
              <p><strong>Razorpay Payment ID:</strong> {detailsModalOrder.paymentId || 'N/A'}</p>
              
              {detailsModalOrder.status === 'Cancelled' && (
                <>
                  <hr style={{ borderColor: '#27272a', margin: '10px 0' }} />
                  <p><strong>Refund Status:</strong> {detailsModalOrder.refundStatus}</p>
                  <p><strong>Refund ID:</strong> {detailsModalOrder.refundId || 'N/A'}</p>
                  <p><strong>Cancelled By:</strong> <span style={{ color: '#ef4444' }}>{detailsModalOrder.cancelledBy || 'Unknown'}</span></p>
                  <p><strong>Cancel Reason:</strong> {detailsModalOrder.cancelReason || 'N/A'}</p>
                </>
              )}
              
              <hr style={{ borderColor: '#27272a', margin: '10px 0' }} />
              <p><strong>Timeline:</strong></p>
              <ul style={{ paddingLeft: '20px', margin: 0 }}>
                <li>Placed: {new Date(detailsModalOrder.createdAt).toLocaleString()}</li>
                {detailsModalOrder.cancelledAt && <li>Cancelled: {new Date(detailsModalOrder.cancelledAt).toLocaleString()}</li>}
                {detailsModalOrder.refundedAt && <li>Refunded: {new Date(detailsModalOrder.refundedAt).toLocaleString()}</li>}
              </ul>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button onClick={() => setDetailsModalOrder(null)} className="btn" style={{ background: '#3f3f46' }}>Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '30px', background: '#18181b', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', color: '#fafafa' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const rowStyle = { borderBottom: '1px solid rgba(255,255,255,0.1)' };
const thStyle = { padding: '15px', textAlign: 'left', color: '#a1a1aa', fontSize: '0.9rem' };
const tdStyle = { padding: '15px', textAlign: 'left' };
const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalStyle = { background: '#18181b', padding: '30px', borderRadius: '12px', border: '1px solid #3f3f46', width: '90%', maxWidth: '500px', color: '#fff' };

export default AdminOrders;
