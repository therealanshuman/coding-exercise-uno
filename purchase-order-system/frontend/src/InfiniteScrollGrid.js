import React, { useEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import OrderCard from './OrderCard';

const InfiniteScrollGrid = ({ 
  orders, 
  onCardClick, 
  onSwipeDelete, 
  onLoadMore, 
  hasMore, 
  loading 
}) => {
  const { ref: sentinelRef, inView } = useInView({
    threshold: 0,
    rootMargin: '400px', // Start loading 400px before reaching bottom
  });

  // Trigger load more when sentinel comes into view
  useEffect(() => {
    if (inView && hasMore && !loading) {
      onLoadMore();
    }
  }, [inView, hasMore, loading, onLoadMore]);

  return (
    <>
      {/* Results Summary */}
      <div className="mb-4 text-sm text-gray-600">
        Showing {orders.length.toLocaleString()} orders
        {loading && <span className="ml-2 text-blue-600">(Loading more...)</span>}
      </div>

      {/* Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders.map((order, index) => (
          <OrderCard
            key={`${order.id}-${index}`} // Use index to avoid duplicate key issues
            order={order}
            onClick={onCardClick}
            onSwipeDelete={onSwipeDelete}
          />
        ))}
      </div>

      {/* Sentinel element for infinite scroll detection */}
      <div ref={sentinelRef} className="mt-8 h-20 flex items-center justify-center">
        {loading && (
          <div className="flex items-center space-x-2 text-gray-600">
            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="font-medium">Loading more orders...</span>
          </div>
        )}
        
        {!hasMore && !loading && orders.length > 0 && (
          <div className="text-gray-500 font-medium">
            ✓ All {orders.length.toLocaleString()} orders loaded
          </div>
        )}
      </div>
    </>
  );
};

export default InfiniteScrollGrid;