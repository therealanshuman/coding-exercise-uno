import React, { useEffect } from 'react';

const DetailPanel = ({ order, onClose }) => {
  // Lock body scroll when panel is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Close on ESC key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  if (!order) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      APPROVED: 'bg-blue-100 text-blue-800 border-blue-200',
      SHIPPED: 'bg-purple-100 text-purple-800 border-purple-200',
      DELIVERED: 'bg-green-100 text-green-800 border-green-200',
      CANCELLED: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
        onClick={onClose}
        style={{ backdropFilter: 'blur(2px)' }}
      />

      {/* Panel */}
      <div
        className="fixed top-0 right-0 h-full w-full sm:w-[500px] bg-white shadow-2xl z-50 overflow-y-auto transform transition-transform duration-300 ease-out"
        style={{ animation: 'slideIn 0.3s ease-out' }}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Order Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
            aria-label="Close"
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Order ID */}
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Order ID
            </label>
            <p className="mt-1 text-lg font-mono text-gray-900">#{order.id}</p>
          </div>

          {/* Item Name */}
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Item Name
            </label>
            <p className="mt-1 text-2xl font-bold text-gray-900">{order.item_name}</p>
          </div>

          {/* Status */}
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Status
            </label>
            <div className="mt-2">
              <span className={`px-4 py-2 inline-flex text-sm font-semibold rounded-lg border ${getStatusColor(order.status)}`}>
                {order.status}
              </span>
            </div>
          </div>

          {/* Pricing Information */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              Pricing
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Quantity</label>
                <p className="text-lg font-semibold text-gray-900">{order.quantity}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">Unit Price</label>
                <p className="text-lg font-semibold text-gray-900">{formatCurrency(order.unit_price)}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-gray-200">
              <label className="text-xs text-gray-500">Total Price</label>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(order.total_price)}</p>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Order Date
              </label>
              <p className="mt-1 text-base font-medium text-gray-900">{formatDate(order.order_date)}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Delivery Date
              </label>
              <p className="mt-1 text-base font-medium text-gray-900">{formatDate(order.delivery_date)}</p>
            </div>
          </div>

          {/* Description */}
          {order.description && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Description
              </label>
              <p className="mt-2 text-sm text-gray-700 leading-relaxed">{order.description}</p>
            </div>
          )}

          {/* Vendor */}
          {order.vendor && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Vendor
              </label>
              <p className="mt-1 text-base font-medium text-gray-900">{order.vendor}</p>
            </div>
          )}

          {/* Category */}
          {order.category && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Category
              </label>
              <p className="mt-1 text-base font-medium text-gray-900">{order.category}</p>
            </div>
          )}

          {/* Shipping Address */}
          {order.shipping_address && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Shipping Address
              </label>
              <p className="mt-2 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {order.shipping_address}
              </p>
            </div>
          )}

          {/* Notes */}
          {order.notes && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Notes
              </label>
              <p className="mt-2 text-sm text-gray-700 leading-relaxed">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium rounded-lg transition-colors duration-200"
          >
            Close
          </button>
        </div>
      </div>

      {/* CSS for slide animation */}
      <style jsx>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
      `}</style>
    </>
  );
};

export default DetailPanel;