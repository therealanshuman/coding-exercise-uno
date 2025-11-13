import React from 'react';

const FilterBar = ({ searchQuery, onSearchChange, sortBy, onSortChange }) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search Bar */}
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Search
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-5 w-5 text-gray-400"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by item name or order ID..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <svg
                  className="h-5 w-5 text-gray-400 hover:text-gray-600"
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
            )}
          </div>
        </div>

        {/* Sort Dropdown */}
        <div className="md:w-64">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sort By
          </label>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer"
            >
              <option value="id-asc">Order ID (Oldest First)</option>
              <option value="id-desc">Order ID (Newest First)</option>
              <option value="item_name-asc">Item Name (A-Z)</option>
              <option value="item_name-desc">Item Name (Z-A)</option>
              <option value="status-asc">Status (A-Z)</option>
              <option value="status-desc">Status (Z-A)</option>
              <option value="total_price-asc">Price (Low to High)</option>
              <option value="total_price-desc">Price (High to Low)</option>
              <option value="order_date-asc">Order Date (Oldest)</option>
              <option value="order_date-desc">Order Date (Newest)</option>
              <option value="delivery_date-asc">Delivery Date (Earliest)</option>
              <option value="delivery_date-desc">Delivery Date (Latest)</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
              <svg
                className="h-5 w-5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M19 9l-7 7-7-7"></path>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Active Filters Display */}
      {(searchQuery || sortBy !== 'id-desc') && (
        <div className="mt-4 flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-600">Active filters:</span>
          
          {searchQuery && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
              Search: "{searchQuery}"
              <button
                onClick={() => onSearchChange('')}
                className="ml-2 hover:text-blue-900"
              >
                ×
              </button>
            </span>
          )}
          
          {sortBy !== 'id-desc' && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800">
              {getSortLabel(sortBy)}
            </span>
          )}
          
          <button
            onClick={() => {
              onSearchChange('');
              onSortChange('id-desc');
            }}
            className="text-sm text-red-600 hover:text-red-800 font-medium"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};

// Helper function to get readable sort labels
const getSortLabel = (sortValue) => {
  const labels = {
    'id-asc': 'Sort: ID (Oldest)',
    'id-desc': 'Sort: ID (Newest)',
    'item_name-asc': 'Sort: Name (A-Z)',
    'item_name-desc': 'Sort: Name (Z-A)',
    'status-asc': 'Sort: Status (A-Z)',
    'status-desc': 'Sort: Status (Z-A)',
    'total_price-asc': 'Sort: Price (Low)',
    'total_price-desc': 'Sort: Price (High)',
    'order_date-asc': 'Sort: Order Date (Old)',
    'order_date-desc': 'Sort: Order Date (New)',
    'delivery_date-asc': 'Sort: Delivery (Early)',
    'delivery_date-desc': 'Sort: Delivery (Late)',
  };
  return labels[sortValue] || sortValue;
};

export default FilterBar;