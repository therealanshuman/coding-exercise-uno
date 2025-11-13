from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, Date, Enum, Index, desc
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel
from datetime import date
from typing import Optional, List
import enum
import os

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/purchase_orders")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Status Enum
class OrderStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    SHIPPED = "SHIPPED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"

# Database Model
class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    total_price = Column(Float, nullable=False)
    order_date = Column(Date, nullable=False, index=True)
    delivery_date = Column(Date, nullable=False)
    status = Column(Enum(OrderStatus), nullable=False, default=OrderStatus.PENDING, index=True)
    description = Column(String)
    vendor = Column(String)
    shipping_address = Column(String)
    category = Column(String, index=True)
    notes = Column(String)
    
    # Composite index for efficient cursor pagination
    __table_args__ = (
        Index('idx_order_date_id', 'order_date', 'id'),
    )

# Pydantic Models
class PurchaseOrderBase(BaseModel):
    item_name: str
    quantity: int
    unit_price: float
    order_date: date
    delivery_date: date
    status: OrderStatus = OrderStatus.PENDING
    description: Optional[str] = None
    vendor: Optional[str] = None
    shipping_address: Optional[str] = None
    category: Optional[str] = None
    notes: Optional[str] = None

class PurchaseOrderCreate(PurchaseOrderBase):
    pass

class PurchaseOrderResponse(PurchaseOrderBase):
    id: int
    total_price: float

    class Config:
        from_attributes = True

class PaginatedResponse(BaseModel):
    items: List[PurchaseOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class CursorPaginatedResponse(BaseModel):
    items: List[PurchaseOrderResponse]
    next_cursor: Optional[int]
    has_more: bool
    total: Optional[int] = None

# FastAPI App
app = FastAPI(title="Purchase Order Management System")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Initialize database
@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

# Routes
@app.get("/")
def read_root():
    return {"message": "Purchase Order Management System API"}

@app.get("/api/purchase-orders", response_model=PaginatedResponse)
def get_orders(
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db)
):
    """Get paginated purchase orders (legacy endpoint - kept for backward compatibility)"""
    skip = (page - 1) * page_size
    
    total = db.query(PurchaseOrder).count()
    orders = db.query(PurchaseOrder).order_by(desc(PurchaseOrder.id)).offset(skip).limit(page_size).all()
    
    total_pages = (total + page_size - 1) // page_size
    
    return PaginatedResponse(
        items=orders,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@app.get("/api/purchase-orders/cursor", response_model=CursorPaginatedResponse)
def get_orders_cursor(
    cursor: Optional[int] = None,
    limit: int = 20,
    include_total: bool = False,
    db: Session = Depends(get_db)
):
    """
    Get paginated purchase orders using cursor-based pagination.
    IMPORTANT: Returns NEWEST orders first (descending ID order)
    
    Args:
        cursor: The ID of the last item from the previous page (optional, for first page)
        limit: Number of items to return (default: 20, max: 100)
        include_total: Whether to include total count (expensive operation, default: False)
    
    Returns:
        items: List of purchase orders (newest first)
        next_cursor: Cursor for the next page (null if no more items)
        has_more: Boolean indicating if there are more items
        total: Total count (only if include_total=True)
    """
    # Limit the maximum page size
    limit = min(limit, 100)
    
    # Build the query - ORDER BY ID DESC (NEWEST FIRST)
    query = db.query(PurchaseOrder).order_by(desc(PurchaseOrder.id))
    
    # Apply cursor if provided (get items with ID LESS than cursor)
    if cursor is not None:
        query = query.filter(PurchaseOrder.id < cursor)
    
    # Fetch limit + 1 to determine if there are more items
    orders = query.limit(limit + 1).all()
    
    # Check if there are more items
    has_more = len(orders) > limit
    
    # Trim to the requested limit
    if has_more:
        orders = orders[:limit]
    
    # Determine next cursor (last item's ID)
    next_cursor = orders[-1].id if has_more and orders else None
    
    # Optionally include total count (expensive for large datasets)
    total = db.query(PurchaseOrder).count() if include_total else None
    
    return CursorPaginatedResponse(
        items=orders,
        next_cursor=next_cursor,
        has_more=has_more,
        total=total
    )

@app.get("/api/purchase-orders/{order_id}", response_model=PurchaseOrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    """Get a single purchase order by ID"""
    order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.post("/api/purchase-orders", response_model=PurchaseOrderResponse)
def create_order(order: PurchaseOrderCreate, db: Session = Depends(get_db)):
    """Create a new purchase order"""
    total_price = order.quantity * order.unit_price
    
    db_order = PurchaseOrder(
        **order.model_dump(),
        total_price=total_price
    )
    
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

@app.delete("/api/purchase-orders/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """Delete a purchase order"""
    order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    db.delete(order)
    db.commit()
    return {"message": "Order deleted successfully"}

@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    """Get database statistics"""
    total_orders = db.query(PurchaseOrder).count()
    return {
        "total_orders": total_orders,
        "database_status": "connected"
    }