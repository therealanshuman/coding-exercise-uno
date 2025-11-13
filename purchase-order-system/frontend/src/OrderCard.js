import React, { useRef, useState } from 'react';

const OrderCard = ({ order, onDelete, onClick, onSwipeDelete }) => {
  const cardRef = useRef(null);
  const [startX, setStartX] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

  const getStatusColor = (status) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-blue-100 text-blue-800',
      SHIPPED: 'bg-purple-100 text-purple-800',
      DELIVERED: 'bg-green-100 text-green-800',
      CANCELLED: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // Swipe threshold - 50% of card width
  const SWIPE_THRESHOLD = -150;

  const handlePointerDown = (e) => {
    setStartX(e.clientX || e.touches?.[0]?.clientX);
    setIsDragging(true);
    if (cardRef.current && e.pointerId !== undefined) {
      cardRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const currentX = e.clientX || e.touches?.[0]?.clientX;
    const deltaX = currentX - startX;
    
    // Only allow left swipe (negative deltaX)
    if (deltaX < 0) {
      setOffsetX(Math.max(deltaX, -250)); // Max swipe distance
    }
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    
    // Check if swiped past threshold
    if (offsetX < SWIPE_THRESHOLD) {
      // Trigger delete confirmation
      if (onSwipeDelete) {
        onSwipeDelete(order);
      }
    }
    
    // Reset position
    setOffsetX(0);
    setIsDragging(false);
  };

  const handleClick = (e) => {
    // Only trigger click if not dragging and card is at rest
    if (!isDragging && offsetX === 0 && onClick) {
      onClick(order);
    }
  };

  // Calculate opacity for delete background
  const deleteOpacity = Math.min(Math.abs(offsetX) / 150, 1);

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Red Delete Background */}
      <div 
        className="absolute inset-0 bg-red-500 flex items-center justify-end pr-6 rounded-lg"
        style={{ opacity: deleteOpacity }}
      >
        <svg
          className="w-8 h-8 text-white"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
        </svg>
      </div>

      {/* Card */}
      <div
        ref={cardRef}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={isDragging ? handlePointerUp : undefined}
        className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4 cursor-pointer select-none relative"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          touchAction: 'pan-y' // Allow vertical scrolling
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900 truncate flex-1">
            {order.item_name}
          </h3>
          <span
            className={`px-3 py-1 ml-2 text-xs font-semibold rounded-full ${getStatusColor(
              order.status
            )}`}
          >
            {order.status}
          </span>
        </div>

        {/* Quantity & Price */}
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">
            Qty: <span className="font-medium text-gray-900">{order.quantity}</span>
          </span>
          <span className="text-sm text-gray-600">
            {formatCurrency(order.unit_price)} <span className="text-xs text-gray-500">each</span>
          </span>
        </div>

        {/* Total */}
        <div className="mb-3">
          <span className="text-xs text-gray-500">Total:</span>
          <p className="text-xl font-bold text-gray-900">{formatCurrency(order.total_price)}</p>
        </div>

        {/* Dates */}
        <div className="space-y-1 mb-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Ordered:</span>
            <span className="text-gray-900">{formatDate(order.order_date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Delivery:</span>
            <span className="text-gray-900">{formatDate(order.delivery_date)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400 italic">
            {offsetX < -50 ? '← Keep swiping to delete' : 'Swipe left to delete'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;