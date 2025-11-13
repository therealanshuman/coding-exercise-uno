import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Toaster, toast } from 'react-hot-toast';
import VirtualizedInfiniteScrollGrid from './VirtualizedCardGrid';
import DetailPanel from './DetailPanel';
import DeleteConfirmationModal from './DeleteConfirmationModal';
import FilterBar from './FilterBar';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// Simple cache for prefetched data
const cache = new Map();

function App() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [stats, setStats] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  
  // Filter and Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('id-desc');
  
  const [formData, setFormData] = useState({
    item_name: '',
    order_date: '',
    delivery_date: '',
    quantity: '',
    unit_price: ''
  });

  useEffect(() => {
    fetchOrders();
    fetchStats();
    
    // Prefetch next batch after initial load
    setTimeout(() => {
      if (cursor) {
        prefetchNextBatch();
      }
    }, 1000);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading('Creating order...');
    
    try {
      const response = await axios.post(`${API_URL}/api/purchase-orders`, {
        ...formData,
        quantity: parseInt(formData.quantity),
        unit_price: parseFloat(formData.unit_price)
      });
      
      // Add the new order to the beginning
      const newOrder = response.data;
      setOrders(prev => [newOrder, ...prev]);
      
      // Reset form
      setFormData({
        item_name: '',
        order_date: '',
        delivery_date: '',
        quantity: '',
        unit_price: ''
      });
      setShowForm(false);
      
      // Update stats
      fetchStats();
      
      toast.success(`Order #${newOrder.id} created successfully!`, {
        id: loadingToast,
        duration: 3000,
      });
    } catch (err) {
      toast.error('Failed to create order', { id: loadingToast });
      console.error(err);
    }
  };

  const fetchOrders = async (nextCursor = null, useCache = false) => {
    try {
      setLoading(true);
      
      // Check cache first
      const cacheKey = `orders-${nextCursor || 'initial'}`;
      if (useCache && cache.has(cacheKey)) {
        const cachedData = cache.get(cacheKey);
        if (nextCursor) {
          setOrders(prev => [...prev, ...cachedData.items]);
        } else {
          setOrders(cachedData.items);
        }
        setCursor(cachedData.next_cursor);
        setHasMore(cachedData.has_more);
        setLoading(false);
        return;
      }
      
      const params = {
        limit: 30 // Fetch 30 at a time
      };
      
      if (nextCursor) {
        params.cursor = nextCursor;
      }
      
      const response = await axios.get(`${API_URL}/api/purchase-orders/cursor`, { params });
      
      // Cache the response
      cache.set(cacheKey, response.data);
      
      if (nextCursor) {
        // Append to existing orders
        setOrders(prev => [...prev, ...response.data.items]);
      } else {
        // Replace orders
        setOrders(response.data.items);
      }
      
      setCursor(response.data.next_cursor);
      setHasMore(response.data.has_more);
      setError(null);
    } catch (err) {
      setError('Failed to fetch orders');
      toast.error('Failed to load orders');
      console.error(err);
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  };

  // Prefetch next batch for smoother infinite scroll
  const prefetchNextBatch = useCallback(async () => {
    if (!cursor || !hasMore) return;
    
    const cacheKey = `orders-${cursor}`;
    if (cache.has(cacheKey)) return; // Already cached
    
    try {
      const params = { limit: 30, cursor };
      const response = await axios.get(`${API_URL}/api/purchase-orders/cursor`, { params });
      cache.set(cacheKey, response.data);
      console.log('✓ Prefetched next batch');
    } catch (err) {
      console.error('Prefetch failed:', err);
    }
  }, [cursor, hasMore]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/stats`);
      setStats(response.data);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!orderToDelete) return;

    const deletingToast = toast.loading('Deleting order...');
    setDeletingOrderId(orderToDelete.id);

    try {
      // Wait for animation to start
      await new Promise(resolve => setTimeout(resolve, 100));
      
      await axios.delete(`${API_URL}/api/purchase-orders/${orderToDelete.id}`);
      
      // Wait for exit animation to complete
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Remove from state
      setOrders(orders.filter(order => order.id !== orderToDelete.id));
      fetchStats();
      
      // Clear cache
      cache.clear();
      
      setOrderToDelete(null);
      setDeletingOrderId(null);
      
      if (selectedOrder?.id === orderToDelete.id) {
        setSelectedOrder(null);
      }

      toast.success(`Order #${orderToDelete.id} deleted successfully!`, {
        id: deletingToast,
        duration: 3000,
      });
    } catch (err) {
      setDeletingOrderId(null);
      toast.error('Failed to delete order', { id: deletingToast });
      console.error(err);
    }
  };

  const handleSwipeDelete = (order) => {
    setOrderToDelete(order);
  };

  const handleCancelDelete = () => {
    setOrderToDelete(null);
  };

  const loadMore = useCallback(() => {
    if (cursor && hasMore && !loading && !searchQuery) {
      fetchOrders(cursor, true); // Use cache if available
      
      // Prefetch next batch
      setTimeout(() => {
        prefetchNextBatch();
      }, 500);
    }
  }, [cursor, hasMore, loading, searchQuery, prefetchNextBatch]);

  const handleCardClick = (order) => {
    setSelectedOrder(order);
  };

  const handleClosePanel = () => {
    setSelectedOrder(null);
  };

  const handleSearchChange = (query) => {
    setSearchQuery(query);
  };

  const handleSortChange = (sort) => {
    setSortBy(sort);
  };

  // Filter and Sort Logic
  const filteredAndSortedOrders = useMemo(() => {
    let filtered = [...orders];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      filtered = filtered.filter(order => {
        const itemName = (order.item_name || '').toLowerCase();
        const orderId = (order.id || '').toString();
        return itemName.includes(query) || orderId.includes(query);
      });
    }

    // Apply sorting
    const [field, direction] = sortBy.split('-');
    
    filtered.sort((a, b) => {
      let aVal = a[field];
      let bVal = b[field];

      if (field === 'order_date' || field === 'delivery_date') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else if (field === 'item_name' || field === 'status') {
        aVal = (aVal || '').toLowerCase();
        bVal = (bVal || '').toLowerCase();
      } else if (field === 'total_price' || field === 'id') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      }

      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [orders, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast Notifications */}
      <Toaster 
        position="top-right"
        toastOptions={{
          success: {
            style: {
              background: '#10B981',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#10B981',
            },
          },
          error: {
            style: {
              background: '#EF4444',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#EF4444',
            },
          },
        }}
      />

      {/* Header */}
      <header className="bg-white shadow sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Purchase Order Management
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {searchQuery ? (
                  <>Showing {filteredAndSortedOrders.length.toLocaleString()} filtered results</>
                ) : (
                  <>Showing {orders.length.toLocaleString()} of {stats?.total_orders.toLocaleString() || '...'} orders</>
                )}
              </p>
            </div>
            {stats && (
              <div className="text-right">
                <div className="text-2xl font-bold text-gray-900">
                  {stats.total_orders.toLocaleString()}
                </div>
                <div className="text-xs text-gray-500">Total in Database</div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* New Purchase Order Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-2">
        <div className="flex justify-start pt-8">
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg shadow-md transition-colors duration-200 font-medium"
          >
            {showForm ? 'Cancel' : '+ New Purchase Order'}
          </button>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mt-4 mb-6 animate-slideDown">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Create Purchase Order
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  name="item_name"
                  value={formData.item_name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Office Chair"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 10"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit Price ($)
                </label>
                <input
                  type="number"
                  name="unit_price"
                  value={formData.unit_price}
                  onChange={handleInputChange}
                  required
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 250.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Order Date
                </label>
                <input
                  type="date"
                  name="order_date"
                  value={formData.order_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Date
                </label>
                <input
                  type="date"
                  name="delivery_date"
                  value={formData.delivery_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg shadow-md transition-colors duration-200 font-medium"
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Filter Bar */}
        {!initialLoading && orders.length > 0 && (
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            sortBy={sortBy}
            onSortChange={handleSortChange}
          />
        )}

        {initialLoading ? (
          <div className="flex flex-col justify-center items-center h-64">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-500 text-lg">No orders found</p>
            <p className="text-gray-400 text-sm mt-2">Create your first order using the button above</p>
          </div>
        ) : filteredAndSortedOrders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <p className="text-gray-500 text-lg">No orders match your search</p>
            <p className="text-gray-400 text-sm mt-2">Try a different search term or clear filters</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSortBy('id-desc');
              }}
              className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <VirtualizedInfiniteScrollGrid
            orders={filteredAndSortedOrders}
            onCardClick={handleCardClick}
            onSwipeDelete={handleSwipeDelete}
            onLoadMore={loadMore}
            hasMore={hasMore && !searchQuery}
            loading={loading}
            deletingOrderId={deletingOrderId}
          />
        )}
      </main>

      {/* Detail Panel */}
      {selectedOrder && (
        <DetailPanel order={selectedOrder} onClose={handleClosePanel} />
      )}

      {/* Delete Confirmation Modal */}
      {orderToDelete && (
        <DeleteConfirmationModal
          order={orderToDelete}
          onConfirm={handleDeleteConfirm}
          onCancel={handleCancelDelete}
        />
      )}

      {/* Add CSS for animations */}
      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

export default App;