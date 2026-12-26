import { useEffect, useState, useRef } from "react";
import { supabase } from "./supabase";
import AuthGate from "./AuthGate";
import "./App.css";
// Load saved data from localStorage
function getSavedData(key, defaultValue) {
  try {
    const savedData = localStorage.getItem(key);

    return savedData !== null
      ? JSON.parse(savedData)
      : defaultValue;
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return defaultValue;
  }
}

// Custom hook for automatic data saving
function usePersistentState(key, defaultValue) {
  const [value, setValue] = useState(() =>
    getSavedData(key, defaultValue)
  );

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error saving ${key}:`, error);
    }
  }, [key, value]);

  return [value, setValue];
}

const navigation = [
  { name: "Dashboard" },
  { name: "POS / Orders" },
  { name: "Tables" },
  { name: "Kitchen" },
  { name: "Inventory" },
  { name: "Staff" },
  { name: "Daily Closing" },
  { name: "Reports" },
];

const weeklySales = [
  { day: "Mon", value: 45 },
  { day: "Tue", value: 70 },
  { day: "Wed", value: 55 },
  { day: "Thu", value: 85 },
  { day: "Fri", value: 65 },
  { day: "Sat", value: 95 },
  { day: "Sun", value: 78 },
];

const popularItems = [
  { name: "Paneer Butter Masala", category: "Main Course", sold: 125, price: 280, emoji: "🍛" },
  { name: "Veg Biryani", category: "Rice", sold: 98, price: 220, emoji: "🍚" },
  { name: "Masala Dosa", category: "South Indian", sold: 86, price: 140, emoji: "🥞" },
  { name: "Cold Coffee", category: "Beverages", sold: 74, price: 120, emoji: "🥤" },
];

const initialMenuItems = [
  { id: 1, name: "Paneer Butter Masala", category: "Main Course", price: 280, available: true },
  { id: 2, name: "Veg Biryani", category: "Rice", price: 220, available: true },
  { id: 3, name: "Masala Dosa", category: "South Indian", price: 140, available: true },
  { id: 4, name: "Cold Coffee", category: "Beverages", price: 120, available: true },
  { id: 5, name: "Veg Burger", category: "Fast Food", price: 100, available: false },
];

const defaultSettings = {
  restaurantName: "My Restaurant",
  phone: "9876543210",
  email: "restaurant@gmail.com",
  address: "Surat, Gujarat, India",
  gstNumber: "",
  gstRate: "5",
  currency: "INR",
  orderPrefix: "ORD",
  receiptFooter: "Thank you! Visit Again.",
};

const currencySymbols = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

// Build a smooth SVG line through real daily totals (no demo or placeholder values).
function createSmoothLinePath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] || points[index];
    const current = points[index];
    const next = points[index + 1];
    const afterNext = points[index + 2] || next;

    const controlOneX = current.x + (next.x - previous.x) / 6;
    const controlOneY = current.y + (next.y - previous.y) / 6;
    const controlTwoX = next.x - (afterNext.x - current.x) / 6;
    const controlTwoY = next.y - (afterNext.y - current.y) / 6;

    path += ` C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${next.x} ${next.y}`;
  }

  return path;
}

function MenuManagement({ items, setItems }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchItem, setSearchItem] = useState("");
  const [imageError, setImageError] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "Main Course",
    price: "",
    image: "",
  });

  const categories = [
    "Main Course",
    "Rice",
    "South Indian",
    "Beverages",
    "Fast Food",
    "Desserts",
    "Starters",
  ];

  const filteredItems = items.filter((item) =>
    `${item.name} ${item.category}`
      .toLowerCase()
      .includes(searchItem.toLowerCase())
  );

  const openAddForm = () => {
    setEditingId(null);
    setImageError("");
    setForm({ name: "", category: "Main Course", price: "", image: "" });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setImageError("");
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      image: item.image || item.imageUrl || "",
    });
    setShowForm(true);
  };

  // Resize and compress uploads so menu photos remain practical to store.
  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageError("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setImageError("Choose an image smaller than 10 MB.");
      event.target.value = "";
      return;
    }

    setImageError("");
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const maxDimension = 900;
        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height)
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        setForm((previous) => ({
          ...previous,
          image: canvas.toDataURL("image/jpeg", 0.78),
        }));
      };

      image.onerror = () => setImageError("This image could not be opened. Try another file.");
      image.src = reader.result;
    };

    reader.onerror = () => setImageError("Unable to read this image. Please try again.");
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const price = Number(form.price);

    if (!form.name.trim() || !Number.isFinite(price) || price <= 0) {
      alert("Enter a valid food name and price.");
      return;
    }

    if (editingId !== null) {
      setItems((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: form.name.trim(),
                category: form.category,
                price,
                image: form.image,
              }
            : item
        )
      );
    } else {
      setItems((previous) => [
        ...previous,
        {
          id: Date.now(),
          name: form.name.trim(),
          category: form.category,
          price,
          image: form.image,
          available: true,
        },
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setImageError("");
  };

  const deleteItem = (id) => {
    if (window.confirm("Are you sure you want to delete this food item?")) {
      setItems((previous) => previous.filter((item) => item.id !== id));
    }
  };

  const toggleAvailability = (id) => {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, available: !item.available } : item
      )
    );
  };

  return (
    <div className="menu-management">
      <div className="page-heading">
        <div>
          <h2>Menu Management</h2>
          <p>Add, edit and manage your restaurant food items.</p>
        </div>
        <button className="primary-button" onClick={openAddForm}>
          + Add Food Item
        </button>
      </div>

      <div className="menu-stats">
        <div className="menu-stat-card">
          <span>Total Items</span>
          <h2>{items.length}</h2>
        </div>
        <div className="menu-stat-card">
          <span>Available Items</span>
          <h2>{items.filter((item) => item.available).length}</h2>
        </div>
        <div className="menu-stat-card">
          <span>Unavailable Items</span>
          <h2>{items.filter((item) => !item.available).length}</h2>
        </div>
      </div>

      {showForm && (
        <section className="panel menu-form-panel">
          <div className="panel-heading">
            <h3>{editingId !== null ? "Edit Food Item" : "Add New Food Item"}</h3>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setShowForm(false);
                setImageError("");
              }}
            >
              ✕ Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="menu-form menu-form-with-image">
            <div className="menu-image-upload-field">
              <label className="menu-image-label">Food Item Photo</label>
              <div className="menu-image-upload-box">
                {form.image ? (
                  <img className="menu-image-preview" src={form.image} alt="Food item preview" />
                ) : (
                  <div className="menu-image-placeholder">
                    <span>＋</span>
                    <strong>Upload food photo</strong>
                    <small>JPG, PNG or WEBP · Max 10 MB</small>
                  </div>
                )}
                <input
                  className="menu-image-file-input"
                  type="file"
                  accept="image/*"
                  aria-label="Upload food item photo"
                  onChange={handleImageChange}
                />
              </div>
              {form.image && (
                <button
                  type="button"
                  className="menu-remove-image"
                  onClick={() => setForm((previous) => ({ ...previous, image: "" }))}
                >
                  Remove photo
                </button>
              )}
              {imageError && <small className="menu-image-error">{imageError}</small>}
            </div>

            <div className="menu-form-fields">
              <div className="form-field">
                <label>Food Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Paneer Tikka"
                  required
                />
              </div>

              <div className="form-field">
                <label>Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Price (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="Enter price"
                  required
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => {
                    setShowForm(false);
                    setImageError("");
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  {editingId !== null ? "Update Item" : "Save Food Item"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      <section className="panel menu-table-panel">
        <div className="panel-heading">
          <div>
            <h3>All Food Items</h3>
            <p>Manage your restaurant menu and individual food photos.</p>
          </div>
          <div className="menu-search">
            <input
              placeholder="Search food..."
              value={searchItem}
              onChange={(e) => setSearchItem(e.target.value)}
            />
          </div>
        </div>

        <div className="table-scroll">
          <table className="menu-management-table">
            <thead>
              <tr>
                <th>FOOD ITEM</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>AVAILABILITY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="menu-table-food">
                      {item.image || item.imageUrl ? (
                        <img src={item.image || item.imageUrl} alt={item.name} />
                      ) : (
                        <div className="menu-table-food-placeholder">🍽️</div>
                      )}
                      <strong>{item.name}</strong>
                    </div>
                  </td>
                  <td>{item.category}</td>
                  <td>₹{Number(item.price).toLocaleString("en-IN")}</td>
                  <td>
                    <button
                      className={`status ${item.available ? "completed" : "pending"} availability-button`}
                      onClick={() => toggleAvailability(item.id)}
                    >
                      {item.available ? "Available" : "Unavailable"}
                    </button>
                  </td>
                  <td>
                    <div className="menu-actions">
                      <button className="edit-button" onClick={() => openEditForm(item)}>Edit</button>
                      <button className="delete-button" onClick={() => deleteItem(item.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr><td colSpan="5" className="empty-state">No food items found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}


// Shared menu card used anywhere staff can add a food item to an order.
const menuCategoryImages = {
  "Main Course": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=85",
  Rice: "https://images.unsplash.com/photo-1563379091339-03246963d51a?auto=format&fit=crop&w=900&q=85",
  "South Indian": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=85",
  Beverages: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=85",
  "Fast Food": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",
  Desserts: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85",
  Starters: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
};

function MenuItemCard({ item, currencySymbol, onAdd, disabled = false, actionLabel = "+ Add to order" }) {
  const imageUrl =
    item.imageUrl ||
    item.image ||
    menuCategoryImages[item.category] ||
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85";

  return (
    <button
      type="button"
      className="pos-food-card"
      onClick={onAdd}
      disabled={disabled}
      aria-label={`Add ${item.name} to order`}
    >
      <span className="pos-food-image-wrap">
        <img
          className="pos-food-image"
          src={imageUrl}
          alt={item.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src =
              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85";
          }}
        />
        <span className="pos-food-category">{item.category}</span>
      </span>

      <span className="pos-food-content">
        <span className="pos-food-name">{item.name}</span>
        <span className="pos-food-bottom">
          <strong>{currencySymbol}{Number(item.price).toLocaleString("en-IN")}</strong>
          <span className="pos-food-add">{disabled ? "Updating..." : actionLabel}</span>
        </span>
      </span>
    </button>
  );
}

function POSBilling({
  restaurantId,
  menuItems,
  setOrders,
  tables,
  setTables,
  settings,
  customers,
  setCustomers,
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderInstructions, setOrderInstructions] = useState("");
  const [cart, setCart] = useState([]);
  const [selectedTable, setSelectedTable] = useState("");
  const [search, setSearch] = useState("");
  const [orderType, setOrderType] = useState("Dine-in");
 
  const symbol = currencySymbols[settings.currency] || "₹";
  const gstRate = Number(settings.gstRate) || 0;

  const availableItems = menuItems.filter(
    (item) =>
      item.available &&
      item.name.toLowerCase().includes(search.toLowerCase())
  );

  // ADD FOOD ITEM TO CART
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((p) => p.id === item.id);

      if (existing) {
        return prev.map((p) =>
          p.id === item.id
            ? { ...p, quantity: p.quantity + 1 }
            : p
        );
      }

      return [...prev, { ...item, quantity: 1 }];
    });
  };

  // UPDATE ITEM QUANTITY
  const updateQuantity = (id, change) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

 // BILL CALCULATION
const subtotal = cart.reduce(
  (sum, item) => sum + item.price * item.quantity,
  0
);

const gst = (subtotal * gstRate) / 100;
const total = subtotal + gst;

  // COMPLETE ORDER
  const checkout = async () => {
    if (cart.length === 0) {
      alert("Please add items to the cart.");
      return;
    }

    if (orderType === "Dine-in" && !selectedTable) {
      alert("Please select an available table.");
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, "");

    if (!cleanName) {
      alert("Please enter the customer name.");
      return;
    }

    if (cleanPhone.length !== 10) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    const selectedTableData = tables.find(
      (table) => table.id === Number(selectedTable)
    );

    // FIND EXISTING CUSTOMER
    const safeCustomers = Array.isArray(customers)
      ? customers
      : [];

    const existingCustomer = safeCustomers.find(
      (customer) =>
        String(customer.phone || "").replace(/\D/g, "") === cleanPhone
    );

    const customerId =
      existingCustomer?.id || Date.now();

    // SAVE OR UPDATE CUSTOMER
    setCustomers((previous) => {
      const customerList = Array.isArray(previous)
        ? previous
        : [];

      const existing = customerList.find(
        (customer) =>
          String(customer.phone || "").replace(/\D/g, "") === cleanPhone
      );

      if (existing) {
        return customerList.map((customer) =>
          customer.id === existing.id
            ? {
                ...customer,
                name: cleanName,
                phone: cleanPhone,
              }
            : customer
        );
      }

      return [
        ...customerList,
        {
          id: customerId,
          name: cleanName,
          phone: cleanPhone,
          email: "",
          createdAt: new Date().toISOString(),
        },
      ];
    });

   
    // CREATE DAILY ORDER NUMBER
    const now = new Date();

    // Use the browser's local calendar date
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");

    // GET EXISTING ORDERS FOR THIS RESTAURANT
    const { data: existingOrders, error: fetchError } =
      await supabase
        .from("orders")
        .select("order_data")
        .eq("restaurant_id", restaurantId);

    if (fetchError) {
      console.error("Daily order number fetch failed:", fetchError);
      alert("Could not generate order number: " + fetchError.message);
      return;
    }

    // COUNT TODAY'S ORDERS OF THE SAME TYPE
    const todayOrders = (existingOrders || []).filter((row) => {
      const order = row.order_data;

      if (!order?.createdAt) return false;

      const orderDate = new Date(order.createdAt);

      if (Number.isNaN(orderDate.getTime())) return false;

      const orderDateKey = [
        orderDate.getFullYear(),
        String(orderDate.getMonth() + 1).padStart(2, "0"),
        String(orderDate.getDate()).padStart(2, "0"),
      ].join("-");

      return (
        orderDateKey === todayKey &&
        order.orderType === orderType
      );
    });

    const dailyNumber = todayOrders.length + 1;

    const displayOrderNumber =
      orderType === "Parcel"
        ? `#PARCEL${dailyNumber}`
        : `#ORDER${dailyNumber}`;

    // CREATE ORDER
    const orderCreatedAt = new Date().toISOString();

    const newOrder = {
      // Unique database ID - do not reset this
      id: `${settings.orderPrefix || "ORD"}-${Date.now()
        .toString()
        .slice(-6)}`,

      // Daily display number
      displayOrderNumber,

      customerId,
      customerName: cleanName,
      customerPhone: cleanPhone,
      // CUSTOMER ORDER INSTRUCTIONS
orderInstructions: orderInstructions.trim(),
      items: [...cart],

      orderType: orderType,

      tableId:
        orderType === "Dine-in"
          ? Number(selectedTable)
          : null,

      tableName:
        orderType === "Dine-in"
          ? selectedTableData?.name
          : null,

      paymentMethod: null,
      paymentStatus: "Unpaid",

      subtotal,
gst,
total,
      status: "Pending",

      createdAt: orderCreatedAt,
      createdAtISO: orderCreatedAt,
    };


    // SAVE ORDER TO SUPABASE
    const { error: saveError } = await supabase
      .from("orders")
      .insert({
        id: newOrder.id,
        restaurant_id: restaurantId,
        order_data: newOrder,
      });

    if (saveError) {
      console.error("Order save failed:", saveError);
      alert("Failed to save order: " + saveError.message);
      return;
    }

    // UPDATE LOCAL ORDERS AFTER SUCCESSFUL SAVE
    setOrders((previous) => [
      ...previous,
      newOrder,
    ]);

    // MARK TABLE OCCUPIED ONLY FOR DINE-IN
    if (orderType === "Dine-in") {
      setTables((prev) =>
        prev.map((table) =>
          table.id === Number(selectedTable)
            ? {
                ...table,
                status: "Occupied",
              }
            : table
        )
      );
    }

    alert(
      orderType === "Parcel"
        ? "Parcel order successfully sent to kitchen!"
        : "Dine-in order successfully sent to kitchen!"
    );

    // CLEAR BILLING FIELDS
    setCart([]);
    setSelectedTable("");
    setOrderInstructions("");
    setCustomerName("");
    setCustomerPhone("");
  };

  return (
    <div className="pos-page">

      <div className="pos-header">
        <div>
          <h2>POS Billing</h2>
          <p>Create and manage customer orders</p>
        </div>
      </div>

      <div className="pos-layout">

        {/* MENU SECTION */}
        <div className="pos-menu">

          <input
            placeholder="Search food items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="pos-food-grid">

            {availableItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                currencySymbol={symbol}
                onAdd={() => addToCart(item)}
              />
            ))}

            {availableItems.length === 0 && (
              <p>No available menu items found.</p>
            )}

          </div>
        </div>

        {/* CART SECTION */}
        <div className="pos-cart">

          <h2>Current Order</h2>

          <label>Order Type</label>

          <select
            value={orderType}
            onChange={(e) => {
              setOrderType(e.target.value);
              setSelectedTable("");
            }}
          >
            <option value="Dine-in">Dine In</option>
            <option value="Parcel">Parcel</option>
          </select>

          {/* TABLE SELECTION - DINE IN ONLY */}
          {orderType === "Dine-in" && (
            <>
              <label>Select Table</label>

              <select
                value={selectedTable}
                onChange={(e) =>
                  setSelectedTable(e.target.value)
                }
              >
                <option value="">Choose a table</option>

                {tables
                  .filter(
                    (table) => table.status === "Available"
                  )
                  .map((table) => (
                    <option
                      key={table.id}
                      value={table.id}
                    >
                      {table.name} - {table.capacity} Seats
                    </option>
                  ))}
              </select>
            </>
          )}

          {/* CUSTOMER DETAILS */}
          <div className="customer-details">

            <h3>Customer Details</h3>

            <input
              id="customerName"
              name="customerName"
              type="text"
              placeholder="Enter Customer Name"
              value={customerName}
              onChange={(e) =>
                setCustomerName(e.target.value)
              }
            />

            <input
              type="tel"
              placeholder="Enter 10-digit Mobile Number"
              value={customerPhone}
              onChange={(e) =>
                setCustomerPhone(
                  e.target.value.replace(/\D/g, "").slice(0, 10)
                )
              }
              maxLength={10}
            />

          </div>
          
          {/* ORDER INSTRUCTIONS */}
          <div className="pos-order-instructions">
            <h3>Order Instructions</h3>

            <textarea
              placeholder="Example: Less spicy, no onion, extra crispy..."
              value={orderInstructions}
              onChange={(e) =>
                setOrderInstructions(e.target.value)
              }
              rows={3}
              maxLength={500}
            />

            <small>
              Special instructions for the entire order.
            </small>
          </div>

          {/* CART ITEMS */}
          <div className="pos-cart-items">

            {cart.length === 0 ? (
              <p>No items added yet.</p>
            ) : (
              cart.map((item) => (
                <div
                  className="pos-cart-item"
                  key={item.id}
                >

                  <div>
                    <strong>{item.name}</strong>
                    <p>
                      {symbol}{item.price} each
                    </p>
                  </div>

                  <div className="pos-quantity">

                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.id, -1)
                      }
                    >
                      -
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.id, 1)
                      }
                    >
                      +
                    </button>

                  </div>

                </div>
              ))
            )}

          </div>

          {/* BILL DETAILS */}
          <div className="pos-bill">

            <p>
              Subtotal
              <strong>
                {symbol}{subtotal.toFixed(2)}
              </strong>
            </p>

            <p>
              GST ({gstRate}%)
              <strong>
                {symbol}{gst.toFixed(2)}
              </strong>
            </p>

            <h3>
              Total
              <span>
                {symbol}{total.toFixed(2)}
              </span>
            </h3>

          </div>

          {/* COMPLETE ORDER */}
          <button
            type="button"
            className="pos-checkout"
            onClick={checkout}
          >
            Confirm Order & Send to Kitchen
          </button>

          <p className="pos-note">
            Order will be sent directly to the kitchen. Payment pending.
          </p>

        </div>
      </div>
    </div>
  );
}







function KitchenDisplay({ orders, setOrders, restaurantId }) {
  // NOTIFICATION STATES
  const [newOrderAlert, setNewOrderAlert] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("kitchenNewOrderAlerts") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [soundEnabled, setSoundEnabled] = useState(false);

  // KITCHEN CLEARED COMPLETED HISTORY
  const [clearedCompletedOrderIds, setClearedCompletedOrderIds] =
    useState(() => {
      try {
        return JSON.parse(
          localStorage.getItem("kitchenClearedCompletedOrders") || "[]"
        );
      } catch {
        return [];
      }
    });

  useEffect(() => {
    localStorage.setItem(
      "kitchenClearedCompletedOrders",
      JSON.stringify(clearedCompletedOrderIds)
    );
  }, [clearedCompletedOrderIds]);

  // LIVE KITCHEN TIMER
const [currentTime, setCurrentTime] = useState(Date.now());

useEffect(() => {
  const timer = setInterval(() => {
    setCurrentTime(Date.now());
  }, 1000);

  return () => clearInterval(timer);
}, []);
  const knownOrderIds = useRef(null);
  const audioContextRef = useRef(null);

  // SAVE NOTIFICATIONS
  useEffect(() => {
    localStorage.setItem(
      "kitchenNewOrderAlerts",
      JSON.stringify(newOrderAlert)
    );
  }, [newOrderAlert]);

  // DETECT NEW ORDERS
  useEffect(() => {
    if (!Array.isArray(orders)) return;

    const currentIds = new Set(
      orders.map((order) => String(order.id))
    );

    // Ignore existing orders when Kitchen first opens
    if (knownOrderIds.current === null) {
      knownOrderIds.current = currentIds;
      return;
    }

    const arrivedOrders = orders.filter(
      (order) =>
        !knownOrderIds.current.has(String(order.id))
    );

    if (arrivedOrders.length > 0) {
      setNewOrderAlert((prev) => {
        const updated = new Set(prev);

        arrivedOrders.forEach((order) => {
          updated.add(String(order.id));
        });

        return Array.from(updated);
      });

      // Play notification sound
      if (soundEnabled && audioContextRef.current) {
        const context = audioContextRef.current;

        if (context.state === "running") {
          const oscillator = context.createOscillator();
          const gain = context.createGain();

          oscillator.connect(gain);
          gain.connect(context.destination);

          oscillator.frequency.value = 880;
          gain.gain.value = 0.15;

          oscillator.start();
          oscillator.stop(context.currentTime + 0.35);
        }
      }
    }

    knownOrderIds.current = currentIds;
  }, [orders, soundEnabled]);

  // ENABLE NOTIFICATION SOUND
  
const enableKitchenSound = async () => {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      alert("Audio is not supported by this browser.");
      return;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextClass();
    }

    const context = audioContextRef.current;

    await context.resume();

    // Test notification sound
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.3, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      context.currentTime + 0.7
    );

    oscillator.start(context.currentTime);
    oscillator.stop(context.currentTime + 0.7);

    setSoundEnabled(true);

  } catch (error) {
    console.error("Sound error:", error);
    alert("Could not enable sound. Check browser permissions.");
  }
};


// CHECK / UNCHECK KITCHEN ITEMS AND SAVE TO SUPABASE
const toggleItem = async (orderId, itemKey, isChecked) => {
  const order = orders.find(
    (item) => item.id === orderId
  );

  if (!order) return;

  const preparedItems = order.preparedItems || [];

  const updatedPreparedItems = isChecked
    ? [...new Set([...preparedItems, itemKey])]
    : preparedItems.filter((key) => key !== itemKey);

  const items = order.items || [];

  const allItemsCompleted =
    items.length > 0 &&
    items.every((item, index) =>
      updatedPreparedItems.includes(
        String(item.id ?? index)
      )
    );

  const updatedOrder = {
    ...order,
    preparedItems: updatedPreparedItems,
    status: allItemsCompleted
      ? "Awaiting Confirmation"
      : "Preparing",
  };

  const { error } = await supabase
    .from("orders")
    .update({
      order_data: updatedOrder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("restaurant_id", restaurantId);

  if (error) {
    console.error("Kitchen update failed:", error);
    alert("Could not save kitchen progress: " + error.message);
    return;
  }

  setOrders((prev) =>
    prev.map((item) =>
      item.id === orderId ? updatedOrder : item
    )
  );
};

// CONFIRM COMPLETED ORDER AND SAVE TO SUPABASE
const confirmOrder = async (orderId) => {
  const confirmed = window.confirm(
    "Have you verified this order and confirmed that all items are ready?"
  );

  if (!confirmed) return;

  const order = orders.find(
    (item) => item.id === orderId
  );

  if (!order) return;

  const completedAt = new Date().toISOString();

  const startTime = new Date(order.createdAt).getTime();

  const preparationTimeSeconds = Number.isFinite(startTime)
    ? Math.max(
        0,
        Math.floor((Date.now() - startTime) / 1000)
      )
    : 0;

  const updatedOrder = {
    ...order,

    // Kitchen status
    status: "Completed",

    // Keep parcel active until its checkbox is selected
    ...(order.orderType === "Parcel" ||
    order.orderType === "Takeaway"
      ? {
          parcelStatus:
            order.parcelStatus === "Completed"
              ? "Completed"
              : "Ready",
        }
      : {}),

    completedAt,
    preparationTimeSeconds,
  };

  const { error } = await supabase
    .from("orders")
    .update({
      order_data: updatedOrder,
      updated_at: completedAt,
    })
    .eq("id", orderId)
    .eq("restaurant_id", restaurantId);

  if (error) {
    console.error("Order completion failed:", error);
    alert("Could not complete order: " + error.message);
    return;
  }

  setOrders((prev) =>
    prev.map((item) =>
      item.id === orderId ? updatedOrder : item
    )
  );

  alert("Order completed and saved successfully!");
};

  
// REOPEN COMPLETED ORDER AND SAVE TO SUPABASE
const reopenOrder = async (orderId) => {
  const confirmed = window.confirm(
    "Are you sure you want to reopen this completed order?"
  );

  if (!confirmed) return;

  const order = orders.find(
    (item) => item.id === orderId
  );

  if (!order) return;

  const updatedOrder = {
    ...order,
    status: "Preparing",
    completedAt: null,
    preparationTimeSeconds: null,
  };

  const { error } = await supabase
    .from("orders")
    .update({
      order_data: updatedOrder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("restaurant_id", restaurantId);

  if (error) {
    console.error("Order reopen failed:", error);
    alert("Could not reopen order: " + error.message);
    return;
  }

  setOrders((prev) =>
    prev.map((item) =>
      item.id === orderId ? updatedOrder : item
    )
  );
};
  // SEPARATE NEW AND COMPLETED ORDERS
  const newOrders = orders.filter(
    (order) => order.status !== "Completed"
  );

  const completedOrders = orders.filter(
    (order) =>
      order.status === "Completed" &&
      !clearedCompletedOrderIds.includes(String(order.id))
  );

  // CLEAR ONLY KITCHEN COMPLETED HISTORY
  const clearCompletedHistory = () => {
    if (completedOrders.length === 0) return;

    const confirmed = window.confirm(
      "Clear all completed orders from Kitchen Display history? Original orders will remain saved."
    );

    if (!confirmed) return;

    setClearedCompletedOrderIds((previous) => [
      ...new Set([
        ...previous,
        ...completedOrders.map((order) => String(order.id)),
      ]),
    ]);
  };


  // RENDER ORDER CARD
  const renderOrder = (order, isCompleted = false) => {
    const items = order.items || [];
    console.log("Order createdAt:", order.createdAt);
// CALCULATE ORDER ELAPSED TIME
const orderStartTime = new Date(order.createdAt).getTime();

const orderEndTime = isCompleted && order.completedAt
  ? new Date(order.completedAt).getTime()
  : currentTime;

const elapsedSeconds =
  Number.isFinite(orderStartTime) &&
  Number.isFinite(orderEndTime)
    ? Math.max(
        0,
        Math.floor((orderEndTime - orderStartTime) / 1000)
      )
    : 0;

const minutes = Math.floor(elapsedSeconds / 60);
const seconds = elapsedSeconds % 60;

const timerText =
  `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

const timerWarning = minutes >= 15;
const timerCritical = minutes >= 30;
    const preparedCount = items.filter((item, index) =>
      (order.preparedItems || []).includes(
        String(item.id ?? index)
      )
    ).length;
    const allItemsChecked =
  items.length > 0 &&
  items.every((item, index) =>
    (order.preparedItems || []).includes(
      String(item.id ?? index)
    )
  );

    const progressPercent =
      items.length > 0
        ? (preparedCount / items.length) * 100
        : 0;

    const orderColorClass =
      isCompleted || allItemsChecked
        ? "kitchen-order-green"
        : preparedCount > 0
          ? "kitchen-order-yellow"
          : "";

    return (
      <div
        className={`kitchen-order ${orderColorClass}`}
        key={order.displayOrderNumber || order.id}
      >
        <h3>{order.displayOrderNumber || order.id}</h3>

        <p className="kitchen-customer">
          Customer: {order.customerName || "Walk-in Customer"}
        </p>

        <p>
          <strong>Mobile:</strong>{" "}
          {order.customerPhone || "Not provided"}
        </p>

        <p>{order.orderType} · {order.createdAt}</p>
        <div className={`kitchen-timer ${timerCritical ? "timer-critical" : timerWarning ? "timer-warning" : ""}`}>
  <span>⏱️ Order Time</span>
  <strong>{timerText}</strong>
  {timerCritical && <span>Delayed Order!</span>}
  {!timerCritical && timerWarning && <span>Taking longer than expected</span>}
</div>

        {order.tableName && (
  <p className="kitchen-table-number">
    <strong>Table:</strong> {order.tableName}
  </p>
)}

{/* CUSTOMER ORDER INSTRUCTIONS */}
{order.orderInstructions?.trim() && (
  <div className="kitchen-order-instructions">
    <strong>Customer Instructions</strong>
    <p>{order.orderInstructions}</p>
  </div>
)}

<hr />

        {items.map((item, index) => {
          const itemKey = String(item.id ?? index);
          const isChecked = (order.preparedItems || []).includes(
            itemKey
          );

          return (
            <label className="kitchen-item" key={itemKey}>
              <input
                type="checkbox"
                checked={isCompleted || isChecked}
                disabled={isCompleted}
                onChange={(e) =>
                  toggleItem(
                    order.id,
                    itemKey,
                    e.target.checked
                  )
                }
              />

              <strong>{item.quantity} ×</strong>
              <span>{item.name}</span>
            </label>
          );
        })}

        <div className="kitchen-progress">
          <div className="kitchen-progress-info">
            <strong>Preparation Progress</strong>
            <span>
              {preparedCount}/{items.length} items
            </span>
          </div>

          <div className="kitchen-progress-track">
            <div
              className="kitchen-progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <p>{Math.round(progressPercent)}% Completed</p>
        </div>

        <hr />

        <strong>
          ₹{Number(order.total || 0).toFixed(2)}
        </strong>

        {!isCompleted && allItemsChecked && (
          <div className="kitchen-confirm-box">
            <p>✓ All items prepared. Please verify this order.</p>

            <button
              type="button"
              className="kitchen-confirm-button"
              onClick={() => confirmOrder(order.id)}
            >
              Confirm Order
            </button>
          </div>
        )}

        {isCompleted && (
          <div className="kitchen-reopen-box">
            <span className="kitchen-ready">
              Order Completed ✓
            </span>

            <button
              type="button"
              className="kitchen-reopen-button"
              onClick={() => reopenOrder(order.id)}
            >
              Reopen Order
            </button>
          </div>
        )}
      </div>
    );
  };

  // KITCHEN PAGE
  return (
    <div className="kitchen-page">

      <div className="kitchen-header">
        <h2>Kitchen Display System</h2>
        <p>Manage and verify restaurant orders</p>
      </div>

      {/* NOTIFICATION CONTROLS */}
      <div className="kitchen-notification-controls">
        <button
          type="button"
          className="kitchen-sound-button"
          onClick={enableKitchenSound}
        >
          {soundEnabled
            ? "🔊 Sound Enabled"
            : "🔔 Enable Order Sound"}
        </button>
      </div>

      {/* NEW ORDER ALERT */}
      {newOrderAlert.length > 0 && (
        <div className="kitchen-new-order-alert">
          <div>
            <strong>🔔 NEW ORDER RECEIVED!</strong>
            <p>
              {newOrderAlert.length} new order(s) received:{" "}
              {newOrderAlert.join(", ")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setNewOrderAlert([])}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* NEW ORDERS SECTION */}
      <div className="kitchen-section">
        <h2>
          New Orders
          <span className="kitchen-new-order-count">
            {newOrders.length}
          </span>
        </h2>

        <div className="kitchen-order-list">
          {newOrders.length === 0 && (
            <p className="kitchen-empty">No new orders</p>
          )}

          {newOrders.map((order) => renderOrder(order))}
        </div>
      </div>

     
      {/* COMPLETED ORDERS SECTION */}
      <div className="kitchen-section completed-section">

        <div className="kitchen-completed-header">
          <h2>
            Completed Orders ({completedOrders.length})
          </h2>

          <button
            type="button"
            className="kitchen-clear-history-button"
            onClick={clearCompletedHistory}
            disabled={completedOrders.length === 0}
          >
            Clear Completed History
          </button>
        </div>

        <div className="kitchen-order-list">
          {completedOrders.length === 0 && (
            <p className="kitchen-empty">
              No completed orders
            </p>
          )}

          {completedOrders.map((order) =>
            renderOrder(order, true)
          )}
        </div>

      </div>


    </div>
  );
}





function TableManagement({
  tables,
  setTables,
  orders,
  setOrders,
  restaurantId,
  menuItems,
  settings,
}) {
  const [activeTab, setActiveTab] = useState("Table");
  const [tableName, setTableName] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [selectedTable, setSelectedTable] = useState(null);
  const [showTableDetails, setShowTableDetails] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("Cash");
  // TABLE RESERVATION
const [showReservationForm, setShowReservationForm] = useState(false);
const [reservationName, setReservationName] = useState("");
const [reservationPhone, setReservationPhone] = useState("");
const [reservationDate, setReservationDate] = useState("");
const [reservationTime, setReservationTime] = useState("");
const [savingReservation, setSavingReservation] = useState(false);

  // PARCEL STATES
  const [selectedParcel, setSelectedParcel] = useState(null);
  const [showParcelDetails, setShowParcelDetails] = useState(false);
  const [parcelFilter, setParcelFilter] = useState("All");

  // ORDER ITEM EDITING
  const [savingOrderChanges, setSavingOrderChanges] = useState(false);
  const [orderItemSearch, setOrderItemSearch] = useState("");
  const [orderItemCategory, setOrderItemCategory] = useState("All");

  // SELECTED TABLE ORDER
  const selectedTableOrder = selectedTable
    ? orders.find(
        (order) =>
          Number(order.tableId) === Number(selectedTable.id) &&
          order.paymentStatus !== "Paid"
      )
    : null;

  // PARCEL ORDERS
  const parcelOrders = orders.filter(
    (order) =>
      order.orderType === "Parcel" ||
      order.orderType === "Takeaway"
  );

  // GET PARCEL STATUS
  const getParcelStatus = (order) => {
    if (order.parcelStatus) {
      return order.parcelStatus;
    }

    if (order.status === "Completed") {
      return "Ready";
    }

    return order.status || "Pending";
  };

 // FILTER PARCEL ORDERS
const filteredParcelOrders = parcelOrders.filter((order) => {
  const status = getParcelStatus(order);

  // HIDE PARCELS ALREADY HANDED TO CUSTOMERS
  if (status === "Completed") {
    return false;
  }

  if (parcelFilter === "All") {
    return true;
  }

  return status === parcelFilter;
});

  // SELECTED PARCEL ORDER
  const selectedParcelOrder = selectedParcel
    ? orders.find((order) => order.id === selectedParcel.id)
    : null;

  // MENU CATEGORIES
  const orderItemCategories = [
    "All",
    ...new Set(
      menuItems
        .filter((item) => item.available)
        .map((item) => item.category)
        .filter(Boolean)
    ),
  ];

  // FILTER AVAILABLE MENU ITEMS
  const availableOrderMenuItems = menuItems.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(orderItemSearch.toLowerCase());

    const matchesCategory =
      orderItemCategory === "All" ||
      item.category === orderItemCategory;

    return item.available && matchesSearch && matchesCategory;
  });

  // SAVE EDITED ORDER ITEMS
  const saveOrderItemChanges = async (order, updatedItems) => {
    if (!order || savingOrderChanges) return false;

    setSavingOrderChanges(true);

    try {
      const subtotal = updatedItems.reduce(
        (sum, item) =>
          sum + Number(item.price) * Number(item.quantity),
        0
      );

      const gstRate = Number(settings?.gstRate) || 0;
      const gst = (subtotal * gstRate) / 100;

      const updatedOrder = {
        ...order,
        items: updatedItems,
        subtotal,
        discount: 0,
        gst,
        total: subtotal + gst,
        itemsUpdatedAt: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("orders")
        .update({
          order_data: updatedOrder,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("restaurant_id", restaurantId);

      if (error) {
        alert("Could not update order: " + error.message);
        return false;
      }

      setOrders((previous) =>
        previous.map((item) =>
          item.id === updatedOrder.id ? updatedOrder : item
        )
      );

      if (selectedParcel?.id === updatedOrder.id) {
        setSelectedParcel(updatedOrder);
      }

      return true;
    } catch (error) {
      alert("Order update failed: " + error.message);
      return false;
    } finally {
      setSavingOrderChanges(false);
    }
  };

  // CHANGE ORDER ITEM QUANTITY
  const changeOrderItemQuantity = (order, itemIndex, change) => {
    if (!order || savingOrderChanges) return;

    const updatedItems = [...(order.items || [])];

    const newQuantity =
      Number(updatedItems[itemIndex].quantity) + change;

    if (newQuantity <= 0) {
      updatedItems.splice(itemIndex, 1);
    } else {
      updatedItems[itemIndex] = {
        ...updatedItems[itemIndex],
        quantity: newQuantity,
      };
    }

    saveOrderItemChanges(order, updatedItems);
  };

  // ADD FOOD ITEM TO EXISTING ORDER
  const addItemToOrder = async (order, menuItem) => {
    if (!order || !menuItem || savingOrderChanges) return;

    const updatedItems = [...(order.items || [])];

    const existingIndex = updatedItems.findIndex(
      (item) => String(item.id) === String(menuItem.id)
    );

    if (existingIndex >= 0) {
      updatedItems[existingIndex] = {
        ...updatedItems[existingIndex],
        quantity:
          Number(updatedItems[existingIndex].quantity) + 1,
      };
    } else {
      updatedItems.push({
        ...menuItem,
        quantity: 1,
      });
    }

    await saveOrderItemChanges(order, updatedItems);
  };

  // ADD NEW TABLE
  const addTable = () => {
    if (!tableName.trim()) {
      alert("Please enter a table name.");
      return;
    }

    setTables((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: tableName.trim(),
        capacity: Number(capacity),
        status: "Available",
      },
    ]);

    setTableName("");
    setCapacity("4");
  };

 
// UPDATE TABLE STATUS
const updateStatus = (id, status) => {
  const currentTable = tables.find(
    (table) => table.id === id
  );

  // PREVENT MANAGER FROM MANUALLY OCCUPYING A RESERVED TABLE
  if (
    currentTable?.status === "Reserved" &&
    status === "Occupied"
  ) {
    alert(
      "A reserved table can only become occupied after the customer's QR order is confirmed."
    );
    return;
  }

  setTables((previous) =>
    previous.map((table) =>
      table.id === id
        ? { ...table, status }
        : table
    )
  );
};

// SAVE TABLE RESERVATION
const saveTableReservation = () => {
  const cleanName = reservationName.trim();
  const cleanPhone = reservationPhone.replace(/\D/g, "");

  if (!cleanName || !cleanPhone || !reservationDate || !reservationTime) {
    alert("Please fill in all reservation details.");
    return;
  }

  if (!/^[0-9]{10}$/.test(cleanPhone)) {
    alert("Please enter a valid 10-digit mobile number.");
    return;
  }

  const currentTable = tables.find(
    (table) => table.id === selectedTable?.id
  );

  if (!currentTable || currentTable.status !== "Available") {
    alert("This table is no longer available.");
    return;
  }

  const updatedTable = {
    ...currentTable,
    status: "Reserved",
    reservation: {
      customerName: cleanName,
      customerPhone: cleanPhone,
      reservationDate,
      reservationTime,
      createdAt: new Date().toISOString(),
    },
  };

  setTables((prev) =>
    prev.map((table) =>
      table.id === selectedTable.id ? updatedTable : table
    )
  );

  setSelectedTable(updatedTable);
  setShowReservationForm(false);
  setReservationName("");
  setReservationPhone("");
  setReservationDate("");
  setReservationTime("");

  alert("Table reserved successfully!");
};

// CANCEL TABLE RESERVATION
const cancelTableReservation = () => {
  if (!selectedTable) return;

  const confirmed = window.confirm(
    "Are you sure you want to cancel this reservation?"
  );

  if (!confirmed) return;

  const { reservation, ...tableWithoutReservation } = selectedTable;

  const updatedTable = {
    ...tableWithoutReservation,
    status: "Available",
  };

  setTables((prev) =>
    prev.map((table) =>
      table.id === selectedTable.id ? updatedTable : table
    )
  );

  setSelectedTable(updatedTable);

  // CLEAR OLD RESERVATION FORM DATA
  setReservationName("");
  setReservationPhone("");
  setReservationDate("");
  setReservationTime("");
  setShowReservationForm(false);

  alert("Reservation cancelled. Table is now available.");
};

  // CONFIRM TABLE PAYMENT
  const confirmTablePayment = async () => {
    if (!selectedTableOrder) {
      alert("No active order found for this table.");
      return;
    }

    const updatedOrder = {
      ...selectedTableOrder,
      paymentMethod: selectedPaymentMethod,
      paymentStatus: "Paid",
      paidAt: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("orders")
      .update({
        order_data: updatedOrder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedTableOrder.id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      alert("Payment update failed: " + error.message);
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.id === updatedOrder.id ? updatedOrder : order
      )
    );

    setTables((previous) =>
      previous.map((table) =>
        Number(table.id) === Number(selectedTable.id)
          ? { ...table, status: "Available" }
          : table
      )
    );

    setShowTableDetails(false);
    setSelectedTable(null);

    alert("Payment confirmed! Table released.");
  };

  // UPDATE PARCEL ORDER
  const updateParcelOrder = async (updatedOrder) => {
    const { error } = await supabase
      .from("orders")
      .update({
        order_data: updatedOrder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", updatedOrder.id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      alert("Parcel order update failed: " + error.message);
      return false;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.id === updatedOrder.id ? updatedOrder : order
      )
    );

    setSelectedParcel(updatedOrder);

    return true;
  };

  // CONFIRM PARCEL PAYMENT
  const confirmParcelPayment = async () => {
    if (!selectedParcelOrder) {
      alert("Parcel order not found.");
      return;
    }

    if (selectedParcelOrder.paymentStatus === "Paid") {
      alert("This parcel order is already paid.");
      return;
    }

    const updatedOrder = {
      ...selectedParcelOrder,
      paymentMethod: selectedPaymentMethod,
      paymentStatus: "Paid",
      paidAt: new Date().toISOString(),
    };

    const success = await updateParcelOrder(updatedOrder);

    if (success) {
      alert("Parcel payment confirmed successfully!");
    }
  };

  // COMPLETE PARCEL ORDER
  const completeParcelOrder = async () => {
    if (!selectedParcelOrder) {
      alert("Parcel order not found.");
      return;
    }

    if (
      getParcelStatus(selectedParcelOrder) !== "Ready" ||
      selectedParcelOrder.paymentStatus !== "Paid"
    ) {
      alert("Parcel must be Ready and payment must be confirmed.");
      return;
    }

    const updatedOrder = {
      ...selectedParcelOrder,
      parcelStatus: "Completed",
      parcelCompletedAt: new Date().toISOString(),
    };

    const success = await updateParcelOrder(updatedOrder);

    if (success) {
      setShowParcelDetails(false);
      setSelectedParcel(null);
      alert("Parcel handover completed successfully!");
    }
  };

  // DELETE TABLE
  const deleteTable = (id) => {
    if (window.confirm("Are you sure you want to delete this table?")) {
      setTables((previous) =>
        previous.filter((table) => table.id !== id)
      );
    }
  };

  // TABLE COUNTS
  const available = tables.filter(
    (table) => table.status === "Available"
  ).length;

  const occupied = tables.filter(
    (table) => table.status === "Occupied"
  ).length;

  const reserved = tables.filter(
    (table) => table.status === "Reserved"
  ).length;

  // PARCEL COUNTS
  const parcelPending = parcelOrders.filter(
    (order) => getParcelStatus(order) === "Pending"
  ).length;

  const parcelPreparing = parcelOrders.filter(
    (order) => getParcelStatus(order) === "Preparing"
  ).length;

  const parcelReady = parcelOrders.filter(
    (order) => getParcelStatus(order) === "Ready"
  ).length;

  const parcelCompleted = parcelOrders.filter(
    (order) => getParcelStatus(order) === "Completed"
  ).length;

  // CURRENCY
  const currencySymbol =
    currencySymbols?.[settings?.currency] || "₹";

  return (
    <div className="table-page">

      {/* TABLE AND PARCEL TABS */}
      <div className="table-page-tabs">

        <button
          className={`table-tab-card ${
            activeTab === "Table" ? "active table-active" : ""
          }`}
          onClick={() => setActiveTab("Table")}
        >
          <span className="tab-title">TABLE</span>
          <span className="tab-subtitle">Dine In</span>
        </button>

        <button
          className={`table-tab-card ${
            activeTab === "Parcel" ? "active parcel-active" : ""
          }`}
          onClick={() => setActiveTab("Parcel")}
        >

          <span className="tab-title">PARCEL</span>
          <span className="tab-subtitle">Parcel Orders</span>
        </button>

      </div>

      {/* =====================================
          TABLE MANAGEMENT
      ===================================== */}
      {activeTab === "Table" && (
        <>

          <div className="table-header">
            <div>
              <h2>Table Management</h2>
              <p>Manage restaurant tables and seating status.</p>
            </div>
          </div>

          {/* TABLE STATISTICS */}
          <div className="table-stats">

            <div className="table-stat-card">
              <span>Total Tables</span>
              <h2>{tables.length}</h2>
            </div>

            <div className="table-stat-card">
              <span>Available</span>
              <h2>{available}</h2>
            </div>

            <div className="table-stat-card">
              <span>Occupied</span>
              <h2>{occupied}</h2>
            </div>

            <div className="table-stat-card">
              <span>Reserved</span>
              <h2>{reserved}</h2>
            </div>

          </div>

          {/* RESTAURANT TABLE CARDS */}
          <div className="table-list-section">
            <h3>Restaurant Tables</h3>

            <div className="table-card-grid">

              {tables.map((table) => (
                <button
                  key={table.id}
                  className={`restaurant-table-card ${
                    table.status.toLowerCase()
                  } ${
                    selectedTable?.id === table.id ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedTable(table);
                    setShowTableDetails(true);
                    setOrderItemSearch("");
                    setOrderItemCategory("All");
                  }}
                >

                  <svg
                    className="table-icon"
                    viewBox="0 0 120 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M28 38 H92"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />

                    <path
                      d="M60 40 V78 M43 80 H77"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                       {/* LEFT CHAIR */}
<path
  d="M12 28 L17 62 H36 M17 62 L12 82 M36 62 L36 82"
  stroke="currentColor"
  strokeWidth="5"
  strokeLinecap="round"
  strokeLinejoin="round"
/>

{/* RIGHT CHAIR */}
<path
  d="M108 28 L103 62 H84 M103 62 L108 82 M84 62 L84 82"
  stroke="currentColor"
  strokeWidth="5"
  strokeLinecap="round"
  strokeLinejoin="round"
/>

                  </svg>

                  <span className="restaurant-table-number">
                    {table.name}
                  </span>

                  <span className="restaurant-table-seats">
                    <svg
                      viewBox="0 0 24 24"
                      width="19"
                      height="19"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="7" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
                    </svg>

                    {table.capacity} Seats
                  </span>

                </button>
              ))}

            </div>
          </div>

          {/* TABLE DETAILS POPUP */}
          {showTableDetails && selectedTable && (
            <div className="table-popup-overlay">

              <div className="table-popup table-details-panel">

                {/* TABLE HEADER */}
                <div className="table-details-header">

                  <div>
                    <span className="table-details-label">
                      TABLE DETAILS
                    </span>

                    <h2>{selectedTable.name}</h2>

                    <p>{selectedTable.capacity} Seats</p>
                  </div>

                  <button
                    className="table-popup-close"
                    onClick={() => {
                      setShowTableDetails(false);
                      setSelectedTable(null);
                    }}
                  >
                    ✕
                  </button>

                </div>

                {/* TABLE STATUS */}
                <div className="table-status-row">
                  <span>Table Status</span>

                  <span
                    className={`table-status-badge ${
                      selectedTable.status.toLowerCase()
                    }`}
                  >
                    {selectedTable.status}
                  </span>
                </div>

                {selectedTableOrder ? (

                  <div className="order-editor-layout">

                    {/* LEFT PANEL - FOOD MENU */}
                    <div className="order-editor-menu">

                      <div className="table-add-section">

                        <h3>Food Menu</h3>

                        <input
                          type="text"
                          placeholder="Search food items..."
                          value={orderItemSearch}
                          onChange={(e) =>
                            setOrderItemSearch(e.target.value)
                          }
                        />

                        <select
                          value={orderItemCategory}
                          onChange={(e) =>
                            setOrderItemCategory(e.target.value)
                          }
                        >
                          {orderItemCategories.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>

                        <div className="pos-food-grid">

                          {availableOrderMenuItems.map((item) => (
                            <MenuItemCard
                              key={item.id}
                              item={item}
                              currencySymbol={currencySymbol}
                              onAdd={() => addItemToOrder(selectedTableOrder, item)}
                              disabled={savingOrderChanges}
                            />
                          ))}

                          {availableOrderMenuItems.length === 0 && (
                            <p>No available menu items found.</p>
                          )}

                        </div>
                      </div>

                    </div>

                    {/* RIGHT PANEL - ORDER DETAILS */}
                    <div className="order-editor-details">

                      {/* CUSTOMER INFORMATION */}
                      <div className="table-details-section">

                        <h3>Customer Information</h3>

                        <div className="table-customer-card">

                          <div>
                            <span>Customer Name</span>
                            <strong>
                              {selectedTableOrder.customerName ||
                                "Walk-in Customer"}
                            </strong>
                          </div>

                          <div>
                            <span>Phone Number</span>
                            <strong>
                              {selectedTableOrder.customerPhone ||
                                "Not provided"}
                            </strong>
                          </div>

                        </div>
                      </div>
                      {/* CUSTOMER ORDER INSTRUCTIONS */}
{selectedTableOrder.orderInstructions?.trim() && (
  <div className="table-details-section">
    <h3>Customer Instructions</h3>
    <p className="order-instructions-text">
      {selectedTableOrder.orderInstructions}
    </p>
  </div>
)}
                      {/* ORDER ITEMS */}
                      <div className="table-details-section">

                        <div className="table-section-heading">
                          <h3>Order Items</h3>

                          <span>
                            {selectedTableOrder.items?.length || 0} Items
                          </span>
                        </div>

                        <div className="table-order-list">

                          {selectedTableOrder.items?.map((item, index) => (
                            <div className="table-order-item" key={index}>

                              <div>
                                <strong>{item.name}</strong>
                                <span>
                                  {currencySymbol}
                                  {Number(item.price).toFixed(2)} each
                                </span>
                              </div>

                              <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px"
                              }}>

                                <button
                                  type="button"
                                  onClick={() =>
                                    changeOrderItemQuantity(
                                      selectedTableOrder,
                                      index,
                                      -1
                                    )
                                  }
                                  disabled={savingOrderChanges}
                                >
                                  −
                                </button>

                                <strong>{item.quantity}</strong>

                                <button
                                  type="button"
                                  onClick={() =>
                                    changeOrderItemQuantity(
                                      selectedTableOrder,
                                      index,
                                      1
                                    )
                                  }
                                  disabled={savingOrderChanges}
                                >
                                  +
                                </button>

                                <strong>
                                  {currencySymbol}
                                  {(
                                    Number(item.price) *
                                    Number(item.quantity)
                                  ).toFixed(2)}
                                </strong>

                              </div>
                            </div>
                          ))}

                          {(!selectedTableOrder.items ||
                            selectedTableOrder.items.length === 0) && (
                            <p>No food items in this order.</p>
                          )}

                        </div>

                        <div className="table-kitchen-status">
                          <span>Kitchen Order Status</span>
                          <strong>{selectedTableOrder.status}</strong>
                        </div>

                      </div>

                      {/* BILL SUMMARY */}
                      <div className="table-details-section table-bill-section">

                        <h3>Bill Summary</h3>

                        <div className="table-bill-row">
                          <span>Subtotal</span>
                          <strong>
                            {currencySymbol}
                            {Number(
                              selectedTableOrder.subtotal || 0
                            ).toFixed(2)}
                          </strong>
                        </div>

                        <div className="table-bill-row">
                          <span>Discount</span>
                          <strong>
                            {currencySymbol}
                            {Number(
                              selectedTableOrder.discount || 0
                            ).toFixed(2)}
                          </strong>
                        </div>

                        <div className="table-bill-row">
                          <span>GST</span>
                          <strong>
                            {currencySymbol}
                            {Number(
                              selectedTableOrder.gst || 0
                            ).toFixed(2)}
                          </strong>
                        </div>

                        <div className="table-bill-total">
                          <span>Total Amount</span>
                          <strong>
                            {currencySymbol}
                            {Number(
                              selectedTableOrder.total || 0
                            ).toFixed(2)}
                          </strong>
                        </div>

                      </div>

                      {/* TABLE PAYMENT */}
                      <div className="table-details-section table-payment-section">

                        <h3>Payment</h3>

                        <label>Select Payment Method</label>

                        <select
                          value={selectedPaymentMethod}
                          onChange={(e) =>
                            setSelectedPaymentMethod(e.target.value)
                          }
                        >
                          <option value="Cash">Cash</option>
                          <option value="UPI">UPI</option>
                          <option value="Card">Card</option>
                        </select>

                        <button
                          className="primary-button"
                          onClick={confirmTablePayment}
                        >
                          Confirm Payment & Release Table
                        </button>

                      </div>

                    </div>
                  </div>

                ) : (

                  <div className="table-empty-order">

  {selectedTable.status === "Available" && (
    <>
      <h3>Table Available</h3>
      <p>No customer order is currently linked to this table.</p>

      {!showReservationForm && (
        <button
          className="primary-button"
          onClick={() => setShowReservationForm(true)}
        >
          Reserve This Table
        </button>
      )}

      {showReservationForm && (
       
<div className="table-reservation-form">

  <div className="reservation-form-heading">
    <div>
      <h3>New Table Reservation</h3>
      <p>Enter customer and booking details</p>
    </div>

    <span className="reservation-table-badge">
      {selectedTable.name}
    </span>
  </div>

  <div className="reservation-form-grid">

    <div className="reservation-field">
      <label>Customer Name</label>
      <input
        type="text"
        placeholder="Enter customer name"
        value={reservationName}
        onChange={(e) => setReservationName(e.target.value)}
      />
    </div>

    <div className="reservation-field">
      <label>Mobile Number</label>
      <input
        type="tel"
        placeholder="10-digit mobile number"
        value={reservationPhone}
        maxLength={10}
        inputMode="numeric"
        onChange={(e) =>
          setReservationPhone(
            e.target.value.replace(/\D/g, "").slice(0, 10)
          )
        }
      />
    </div>

    <div className="reservation-field">
      <label>Reservation Date</label>
      <input
        type="date"
        min={new Date().toLocaleDateString("en-CA")}
        value={reservationDate}
        onChange={(e) => setReservationDate(e.target.value)}
      />
    </div>

    <div className="reservation-field">
      <label>Reservation Time</label>
      <input
        type="time"
        value={reservationTime}
        onChange={(e) => setReservationTime(e.target.value)}
      />
    </div>

  </div>

  <div className="reservation-form-actions">
    <button
  type="button"
  className="settings-cancel-button"
  onClick={() => {
    setEditingTableId(null);
    setTableName("");
    setTableCapacity(4);
  }}
>
  Cancel
</button>
    <button
      className="primary-button"
      onClick={saveTableReservation}
    >
      Save Reservation
    </button>
  </div>

</div>

      )}
    </>
  )}

 
{selectedTable.status === "Reserved" && (
  <>
    <h3>Table Reserved</h3>

    <p>
      <strong>Customer:</strong>{" "}
      {selectedTable.reservation?.customerName}
    </p>

    <p>
      <strong>Mobile:</strong>{" "}
      {selectedTable.reservation?.customerPhone}
    </p>

    <p>
      <strong>Date:</strong>{" "}
      {selectedTable.reservation?.reservationDate}
    </p>

    <p>
      <strong>Time:</strong>{" "}
      {selectedTable.reservation?.reservationTime}
    </p>

    <p>
      <strong>Status:</strong> Waiting for customer QR order
    </p>

   <button
  type="button"
  className="cancel-reservation-icon"
  onClick={cancelTableReservation}
  title="Cancel Reservation"
  aria-label="Cancel Reservation"
>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
</button>
  </>
)}



{selectedTable.status === "Occupied" && !selectedTableOrder && (
  <>
    <h3>Table Occupied</h3>

    <p>
      No active order is currently linked to this table.
    </p>

    <button
      className="secondary-button"
      onClick={() => {
        const confirmed = window.confirm(
          "Release this table and make it available?"
        );

        if (!confirmed) return;

        updateStatus(selectedTable.id, "Available");

        setSelectedTable({
          ...selectedTable,
          status: "Available",
        });
      }}
    >
      Release Table
    </button>
  </>
)}

</div>
                )}

                <button
                  className="table-details-close-button"
                  onClick={() => {
                    setShowTableDetails(false);
                    setSelectedTable(null);
                  }}
                >
                  Close
                </button>

              </div>
            </div>
          )}

        </>
      )}

      {/* =====================================
          PARCEL MANAGEMENT
      ===================================== */}
      {activeTab === "Parcel" && (
        <div className="parcel-page">

          <div className="table-header">
            <div>
              <h2>Parcel Management</h2>
              <p>Manage parcel orders, kitchen progress and payments.</p>
            </div>
          </div>

          {/* PARCEL STATISTICS */}
          <div className="table-stats">

            <div className="table-stat-card">
              <span>Total Parcels</span>
              <h2>{parcelOrders.length}</h2>
            </div>

            <div className="table-stat-card">
              <span>Pending</span>
              <h2>{parcelPending}</h2>
            </div>

            <div className="table-stat-card">
              <span>Preparing</span>
              <h2>{parcelPreparing}</h2>
            </div>

            <div className="table-stat-card">
              <span>Ready</span>
              <h2>{parcelReady}</h2>
            </div>

          </div>

          {/* PARCEL LIST */}
          <div className="table-list-section">

            <div className="table-section-heading">
              <h3>Parcel Orders</h3>
              <span>{parcelCompleted} Completed</span>
            </div>

            <div className="parcel-filter-tabs">
              {["All", "Pending", "Preparing", "Ready", "Completed"].map(
                (filter) => (
                  <button
                    key={filter}
                    className={parcelFilter === filter ? "active" : ""}
                    onClick={() => setParcelFilter(filter)}
                  >
                    {filter}
                  </button>
                )
              )}
            </div>

            {filteredParcelOrders.length === 0 ? (
<div className="table-empty-order">
  <h3>No Parcel Orders</h3>
  <p>No parcel orders are currently available.</p>
</div>
            ) : (

              <div className="table-card-grid">

                {filteredParcelOrders.map((order) => (
                  <button
                    key={order.id}
                    className={`restaurant-table-card parcel-order-card ${
                      getParcelStatus(order) === "Completed"
                        ? "parcel-completed"
                        : getParcelStatus(order) === "Ready"
                        ? "parcel-ready"
                        : getParcelStatus(order) === "Preparing"
                        ? "parcel-preparing"
                        : "parcel-pending"
                    }`}
                    onClick={() => {
                      setSelectedParcel(order);
                      setSelectedPaymentMethod(
                        order.paymentMethod || "Cash"
                      );
                      setOrderItemSearch("");
                      setOrderItemCategory("All");
                      setShowParcelDetails(true);
                    }}
                  >

                    <span className="table-icon parcel-card-icon">
                      📦
                    </span>

                    <span className="restaurant-table-number">
                      {order.displayOrderNumber || order.id}
                    </span>

                    <span className="parcel-card-customer">
                      {order.customerName || "Walk-in Customer"}
                    </span>

                    <span className="parcel-card-amount">
                      {currencySymbol}
                      {Number(order.total || 0).toFixed(2)}
                    </span>

                    <span className="parcel-card-status">
                      {getParcelStatus(order)}
                    </span>

                    <span className="parcel-card-payment">
                      Payment: {order.paymentStatus || "Unpaid"}
                    </span>

                  </button>
                ))}

              </div>

            )}

          </div>

          {/* =====================================
              PARCEL DETAILS POPUP
          ===================================== */}
          {showParcelDetails && selectedParcelOrder && (
            <div className="table-popup-overlay">

              <div className="table-popup table-details-panel">

                {/* POPUP HEADER */}
                <div className="table-details-header">

                  <div>
                    <span className="table-details-label">
                      PARCEL ORDER DETAILS
                    </span>

                    <h2>
                      {selectedParcelOrder.displayOrderNumber ||
                        selectedParcelOrder.id}
                    </h2>

                    <p>Parcel Order</p>
                  </div>

                  <button
                    className="table-popup-close"
                    onClick={() => {
                      setShowParcelDetails(false);
                      setSelectedParcel(null);
                    }}
                  >
                    ✕
                  </button>

                </div>

                {/* ORDER STATUS */}
                <div className="table-status-row">
                  <span>Kitchen Order Status</span>

                  <span className="table-status-badge">
                    {getParcelStatus(selectedParcelOrder)}
                  </span>
                </div>

                {/* TWO COLUMN PARCEL EDITOR */}
                <div className="order-editor-layout">

                  {/* LEFT PANEL - FOOD MENU */}
                  <div className="order-editor-menu">

                    <div className="table-add-section">

                      <h3>Add More Food Items</h3>

                      <input
                        type="text"
                        placeholder="Search food items..."
                        value={orderItemSearch}
                        onChange={(e) =>
                          setOrderItemSearch(e.target.value)
                        }
                      />

                      <select
                        value={orderItemCategory}
                        onChange={(e) =>
                          setOrderItemCategory(e.target.value)
                        }
                      >
                        {orderItemCategories.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>

                      <div className="pos-food-grid">

                        {availableOrderMenuItems.map((item) => (
                          <MenuItemCard
                            key={item.id}
                            item={item}
                            currencySymbol={currencySymbol}
                            onAdd={() => addItemToOrder(selectedParcelOrder, item)}
                            disabled={savingOrderChanges}
                          />
                        ))}

                        {availableOrderMenuItems.length === 0 && (
                          <p>No available menu items found.</p>
                        )}

                      </div>

                    </div>

                  </div>

                  {/* RIGHT PANEL - ORDER DETAILS */}
                  <div className="order-editor-details">

                    {/* CUSTOMER INFORMATION */}
                    <div className="table-details-section">

                      <h3>Customer Information</h3>

                      <div className="table-customer-card">

                        <div>
                          <span>Customer Name</span>
                          <strong>
                            {selectedParcelOrder.customerName ||
                              "Walk-in Customer"}
                          </strong>
                        </div>

                        <div>
                          <span>Phone Number</span>
                          <strong>
                            {selectedParcelOrder.customerPhone ||
                              "Not provided"}
                          </strong>
                        </div>

                      </div>
                    </div>

                    {/* ORDER ITEMS */}
                    <div className="table-details-section">

                      <div className="table-section-heading">
                        <h3>Order Items</h3>

                        <span>
                          {selectedParcelOrder.items?.length || 0} Items
                        </span>
                      </div>

                      <div className="table-order-list">

                        {selectedParcelOrder.items?.map((item, index) => (
                          <div className="table-order-item" key={index}>

                            <div>
                              <strong>{item.name}</strong>
                              <span>
                                {currencySymbol}
                                {Number(item.price).toFixed(2)} each
                              </span>
                            </div>

                            <div style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px"
                            }}>

                              <button
                                type="button"
                                onClick={() =>
                                  changeOrderItemQuantity(
                                    selectedParcelOrder,
                                    index,
                                    -1
                                  )
                                }
                                disabled={savingOrderChanges}
                              >
                                −
                              </button>

                              <strong>{item.quantity}</strong>

                              <button
                                type="button"
                                onClick={() =>
                                  changeOrderItemQuantity(
                                    selectedParcelOrder,
                                    index,
                                    1
                                  )
                                }
                                disabled={savingOrderChanges}
                              >
                                +
                              </button>

                              <strong>
                                {currencySymbol}
                                {(
                                  Number(item.price) *
                                  Number(item.quantity)
                                ).toFixed(2)}
                              </strong>

                            </div>

                          </div>
                        ))}

                        {(!selectedParcelOrder.items ||
                          selectedParcelOrder.items.length === 0) && (
                          <p>No food items in this order.</p>
                        )}

                      </div>

                      <div className="table-kitchen-status">
                        <span>Kitchen Order Status</span>
                        <strong>{selectedParcelOrder.status}</strong>
                      </div>

                    </div>

                    {/* BILL SUMMARY */}
                    <div className="table-details-section table-bill-section">

                      <h3>Bill Summary</h3>

                      <div className="table-bill-row">
                        <span>Subtotal</span>
                        <strong>
                          {currencySymbol}
                          {Number(
                            selectedParcelOrder.subtotal || 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <div className="table-bill-row">
                        <span>Discount</span>
                        <strong>
                          {currencySymbol}
                          {Number(
                            selectedParcelOrder.discount || 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <div className="table-bill-row">
                        <span>GST</span>
                        <strong>
                          {currencySymbol}
                          {Number(
                            selectedParcelOrder.gst || 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <div className="table-bill-total">
                        <span>Total Amount</span>
                        <strong>
                          {currencySymbol}
                          {Number(
                            selectedParcelOrder.total || 0
                          ).toFixed(2)}
                        </strong>
                      </div>

                    </div>

                    {/* PARCEL PAYMENT */}
                    <div className="table-details-section table-payment-section">

                      {selectedParcelOrder.paymentStatus !== "Paid" ? (
                        <>

                          <h3>Payment</h3>

                          <label>Select Payment Method</label>

                          <select
                            value={selectedPaymentMethod}
                            onChange={(e) =>
                              setSelectedPaymentMethod(e.target.value)
                            }
                          >
                            <option value="Cash">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="Card">Card</option>
                          </select>

                          <button
                            className="primary-button"
                            onClick={confirmParcelPayment}
                          >
                            Confirm Parcel Payment
                          </button>

                        </>
                      ) : (

                        <div className="table-payment-success">
                          <strong>Payment Completed</strong>
                          <span>
                            Method: {selectedParcelOrder.paymentMethod}
                          </span>
                        </div>

                      )}

                    </div>

                    {/* COMPLETE PARCEL */}
                    <div className="table-details-section table-payment-section">

                      {getParcelStatus(selectedParcelOrder) === "Completed" ? (

                        <div className="table-payment-success">
                          <strong>Parcel Completed ✓</strong>
                          <span>
                            This parcel order has been completed.
                          </span>
                        </div>

                      ) : getParcelStatus(selectedParcelOrder) === "Ready" &&
                        selectedParcelOrder.paymentStatus === "Paid" ? (

                        <label className="parcel-completion-checkbox">

                          <input
                            type="checkbox"
                            checked={
                              selectedParcelOrder.parcelStatus === "Completed"
                            }
                            onChange={() => {
                              if (
                                selectedParcelOrder.parcelStatus !==
                                "Completed"
                              ) {
                                completeParcelOrder();
                              }
                            }}
                          />

                          <strong>Confirm Parcel Completion</strong>

                        </label>

                      ) : (

                        <div className="table-kitchen-status">
                          <span>Parcel Progress</span>

                          <strong>
                            {getParcelStatus(selectedParcelOrder) !== "Ready"
                              ? "Waiting for Kitchen to mark Ready"
                              : "Waiting for payment confirmation"}
                          </strong>
                        </div>

                      )}

                    </div>

                  </div>
                </div>

                {/* CLOSE PARCEL POPUP */}
                <button
                  className="table-details-close-button"
                  onClick={() => {
                    setShowParcelDetails(false);
                    setSelectedParcel(null);
                  }}
                >
                  Close
                </button>

              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}


function StaffManagement() {
  const [staff, setStaff] = usePersistentState("restaurantStaff", [
  {
    id: 1,
    name: "Amit Patel",
    phone: "9876543210",
    role: "Manager",
    salary: 25000,
    status: "Active",
  },
  {
    id: 2,
    name: "Rahul Shah",
    phone: "9876543211",
    role: "Chef",
    salary: 18000,
    status: "Active",
  },
  {
    id: 3,
    name: "Priya Mehta",
    phone: "9876543212",
    role: "Cashier",
    salary: 15000,
    status: "Active",
  },
]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Waiter");
  const [salary, setSalary] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const activeStaff = staff.filter((member) => member.status === "Active").length;

  const resetForm = () => {
    setName("");
    setPhone("");
    setRole("Waiter");
    setSalary("");
    setEditingId(null);
  };

  const saveStaff = () => {
    if (!name.trim() || !phone.trim() || !salary) {
      alert("Please fill all required fields.");
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      alert("Enter a valid 10-digit phone number.");
      return;
    }
    if (!Number.isFinite(Number(salary)) || Number(salary) <= 0) {
      alert("Enter a valid salary.");
      return;
    }
    if (staff.some((member) => member.phone === phone.trim() && member.id !== editingId)) {
      alert("This phone number already exists.");
      return;
    }

    const staffData = { name: name.trim(), phone: phone.trim(), role, salary: Number(salary) };

    if (editingId !== null) {
      setStaff((prev) => prev.map((member) => member.id === editingId ? { ...member, ...staffData } : member));
    } else {
      setStaff((prev) => [...prev, { id: Date.now(), ...staffData, status: "Active" }]);
    }
    resetForm();
  };

  const editStaff = (member) => {
    setEditingId(member.id);
    setName(member.name);
    setPhone(member.phone);
    setRole(member.role);
    setSalary(String(member.salary));
  };

  const deleteStaff = (id) => {
    if (window.confirm("Delete this staff member?")) {
      setStaff((prev) => prev.filter((member) => member.id !== id));
      if (editingId === id) resetForm();
    }
  };

  const toggleStatus = (id) => {
    setStaff((prev) =>
      prev.map((member) =>
        member.id === id
          ? { ...member, status: member.status === "Active" ? "Inactive" : "Active" }
          : member
      )
    );
  };

  const filteredStaff = staff.filter((member) =>
    `${member.name} ${member.phone} ${member.role}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="staff-page">
      <div className="staff-header">
        <h2>Staff Management</h2>
        <p>Manage restaurant employees and their details.</p>
      </div>

      <div className="staff-stats">
        <div className="staff-stat-card"><span>Total Staff</span><h2>{staff.length}</h2></div>
        <div className="staff-stat-card"><span>Active Staff</span><h2>{activeStaff}</h2></div>
        <div className="staff-stat-card"><span>Inactive Staff</span><h2>{staff.length - activeStaff}</h2></div>
      </div>

      <div className="staff-form-section">
        <h3>{editingId !== null ? "Edit Staff" : "Add New Staff"}</h3>
        <div className="staff-form">
          <input placeholder="Staff name" value={name} onChange={(e) => setName(e.target.value)} />
          <input
            placeholder="10-digit phone number"
            value={phone}
            maxLength={10}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Manager</option><option>Cashier</option><option>Chef</option>
            <option>Waiter</option><option>Delivery Staff</option><option>Cleaner</option>
          </select>
          <input type="number" min="1" placeholder="Monthly salary (₹)" value={salary} onChange={(e) => setSalary(e.target.value)} />
          <button onClick={saveStaff}>{editingId !== null ? "Update Staff" : "+ Add Staff"}</button>
          {editingId !== null && <button className="staff-cancel" onClick={resetForm}>Cancel</button>}
        </div>
      </div>

      <div className="staff-list-section">
        <div className="staff-list-header">
          <h3>Employee List</h3>
          <input placeholder="Search staff..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="staff-table-wrapper">
          <table className="staff-table">
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Role</th><th>Salary / Month</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filteredStaff.map((member) => (
                <tr key={member.id}>
                  <td>{member.name}</td>
                  <td>{member.phone}</td>
                  <td>{member.role}</td>
                  <td>₹{member.salary.toLocaleString("en-IN")}</td>
                  <td>
                    <button className={`staff-status ${member.status.toLowerCase()}`} onClick={() => toggleStatus(member.id)}>
                      {member.status}
                    </button>
                  </td>
                  <td>
                    <button className="staff-edit" onClick={() => editStaff(member)}>Edit</button>
                    <button className="staff-delete" onClick={() => deleteStaff(member.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filteredStaff.length === 0 && <tr><td colSpan="6">No staff members found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


function DailySalesClosing({ orders, settings }) {
  const [expenses, setExpenses] = usePersistentState(
    "restaurantExpenses",
    []
  );

  const [dailyClosings, setDailyClosings] = usePersistentState(
    "restaurantDailyClosings",
    []
  );

  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");

  const getDateKey = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const today = getDateKey();

  const currency = currencySymbols[settings?.currency] || "₹";

  const todaysOrders = orders.filter((order) => {
    if (!order.createdAtISO) return false;

    return getDateKey(new Date(order.createdAtISO)) === today;
  });

  const todaysExpenses = expenses.filter(
    (expense) => expense.date === today
  );

  const totalSales = todaysOrders.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0
  );

  const totalOrders = todaysOrders.length;

  const totalExpenses = todaysExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const netSales = totalSales - totalExpenses;

  const todaysClosing = dailyClosings.find(
    (closing) => closing.date === today
  );

  const addExpense = () => {
    const amount = Number(expenseAmount);

    if (!expenseDescription.trim() || !amount || amount <= 0) {
      alert("Please enter a valid description and amount.");
      return;
    }

    const newExpense = {
      id: Date.now(),
      description: expenseDescription.trim(),
      amount,
      date: today,
      createdAt: new Date().toISOString(),
    };

    setExpenses((previous) => [...previous, newExpense]);

    setExpenseDescription("");
    setExpenseAmount("");
    setShowExpenseForm(false);
  };

  const deleteExpense = (id) => {
    if (!window.confirm("Delete this expense?")) return;

    setExpenses((previous) =>
      previous.filter((expense) => expense.id !== id)
    );
  };

  const saveDailyClosing = () => {
    if (
      todaysClosing &&
      !window.confirm(
        "Today's closing already exists. Do you want to update it?"
      )
    ) {
      return;
    }

    const closingRecord = {
      id: today,
      date: today,
      orderCount: totalOrders,
      totalSales,
      totalExpenses,
      netSales,
      closedAt: new Date().toISOString(),
    };

    setDailyClosings((previous) => {
      const withoutToday = previous.filter(
        (closing) => closing.date !== today
      );

      return [...withoutToday, closingRecord].sort((a, b) =>
        b.date.localeCompare(a.date)
      );
    });

    alert("Daily closing saved successfully!");
  };

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="daily-closing-page">
      <div className="daily-closing-header">
        <div>
          <h2>Daily Sales Closing</h2>
          <p>Today's sales, expenses and closing summary</p>
        </div>
        <span>{formatDate(today)}</span>
      </div>

      <div className="closing-summary-grid">
        <div className="closing-card">
          <h4>Today's Sales</h4>
          <h2>{currency}{totalSales.toFixed(2)}</h2>
        </div>

        <div className="closing-card">
          <h4>Total Orders</h4>
          <h2>{totalOrders}</h2>
        </div>

        <div className="closing-card">
          <h4>Today's Expenses</h4>
          <h2>{currency}{totalExpenses.toFixed(2)}</h2>
        </div>

        <div className="closing-card">
          <h4>Net After Expenses</h4>
          <h2>{currency}{netSales.toFixed(2)}</h2>
        </div>
      </div>

      <div className="closing-panel">
        <div className="closing-panel-header">
          <h3>Expense Management</h3>

          <button
            className="primary-button"
            onClick={() => setShowExpenseForm(!showExpenseForm)}
          >
            {showExpenseForm ? "Cancel" : "+ Add Expense"}
          </button>
        </div>

        {showExpenseForm && (
          <div className="closing-expense-form">
            <input
              type="text"
              placeholder="Expense description"
              value={expenseDescription}
              onChange={(e) => setExpenseDescription(e.target.value)}
            />

            <input
              type="number"
              placeholder="Amount"
              min="0"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
            />

            <button className="primary-button" onClick={addExpense}>
              Save Expense
            </button>
          </div>
        )}

        <h3>Today's Expenses</h3>

        {todaysExpenses.length === 0 ? (
          <p className="closing-empty">No expenses added today.</p>
        ) : (
          todaysExpenses.map((expense) => (
            <div className="closing-payment-row" key={expense.id}>
              <span>{expense.description}</span>
              <strong>
                {currency}{Number(expense.amount).toFixed(2)}
              </strong>
              <button
                className="delete-button"
                onClick={() => deleteExpense(expense.id)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      <div className="closing-panel">
        <div className="closing-panel-header">
          <div>
            <h3>Save Today's Closing</h3>
            <p>
              Save a snapshot of today's sales and expenses.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={saveDailyClosing}
          >
            {todaysClosing ? "Update Closing" : "Close Day & Save"}
          </button>
        </div>

        {todaysClosing && (
          <p className="closing-empty">
            Today's closing is saved. You can update it if needed.
          </p>
        )}
      </div>

      <div className="closing-panel">
        <h3>Daily Closing History</h3>

        {dailyClosings.length === 0 ? (
          <p className="closing-empty">
            No closing records yet. Save today's closing to begin.
          </p>
        ) : (
          <div className="closing-history-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Orders</th>
                  <th>Sales</th>
                  <th>Expenses</th>
                  <th>Net After Expenses</th>
                </tr>
              </thead>

              <tbody>
                {dailyClosings.map((closing) => (
                  <tr key={closing.id}>
                    <td>{formatDate(closing.date)}</td>
                    <td>{closing.orderCount}</td>
                    <td>
                      {currency}{Number(closing.totalSales).toFixed(2)}
                    </td>
                    <td>
                      {currency}{Number(closing.totalExpenses).toFixed(2)}
                    </td>
                    <td>
                      <strong>
                        {currency}{Number(closing.netSales).toFixed(2)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


function SettingsManagement({
  settings,
  setSettings,
  menuItems,
  setMenuItems,
  tables,
  setTables,
}) {
  const [saved, setSaved] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [showMenuManager, setShowMenuManager] = useState(false);
  const [showTableManager, setShowTableManager] = useState(false);
const [editingTableId, setEditingTableId] = useState(null);
const [tableName, setTableName] = useState("");
const [tableCapacity, setTableCapacity] = useState(4);
  const [backupHistory, setBackupHistory] = useState(() => {
    try {
      const history = JSON.parse(
        localStorage.getItem("restaurantBackupHistory") || "[]"
      );

      return Array.isArray(history) ? history : [];
    } catch {
      return [];
    }
  });

  const lastBackup = backupHistory[0];

  const needsBackup =
    !lastBackup ||
    Date.now() - new Date(lastBackup.date).getTime() >
      7 * 24 * 60 * 60 * 1000;
    const addTable = () => {
  const name = tableName.trim();

  if (!name) {
    alert("Please enter a table name.");
    return;
  }

  if (!Number.isInteger(Number(tableCapacity)) || Number(tableCapacity) < 1) {
    alert("Please enter a valid seat capacity.");
    return;
  }

  if (tables.some((table) => table.name.toLowerCase() === name.toLowerCase())) {
    alert("This table name already exists.");
    return;
  }

  setTables((prev) => [
    ...prev,
    {
      id: Date.now(),
      name,
      capacity: Number(tableCapacity),
      status: "Available",
    },
  ]);

  setTableName("");
  setTableCapacity(4);
};

const startEditTable = (table) => {
  setEditingTableId(table.id);
  setTableName(table.name);
  setTableCapacity(table.capacity);
};

const saveTableEdit = () => {
  const name = tableName.trim();

  if (!name || !Number.isInteger(Number(tableCapacity)) || Number(tableCapacity) < 1) {
    alert("Enter a valid table name and seat capacity.");
    return;
  }

  if (
    tables.some(
      (table) =>
        table.id !== editingTableId &&
        table.name.toLowerCase() === name.toLowerCase()
    )
  ) {
    alert("This table name already exists.");
    return;
  }

  setTables((prev) =>
    prev.map((table) =>
      table.id === editingTableId
        ? { ...table, name, capacity: Number(tableCapacity) }
        : table
    )
  );

  setEditingTableId(null);
  setTableName("");
  setTableCapacity(4);
};

const deleteTable = (id) => {
  const table = tables.find((item) => item.id === id);

  if (!table) return;

  if (table.status !== "Available") {
    alert("Only Available tables can be deleted. Resolve the active reservation or order first.");
    return;
  }

  if (!window.confirm(`Delete ${table.name}?`)) return;

  setTables((prev) => prev.filter((item) => item.id !== id));
};
  const updateSetting = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));

    setSaved(false);
  };

  const saveSettings = () => {
    if (!settings.restaurantName.trim()) {
      alert("Restaurant name is required.");
      return;
    }

    if (
      settings.gstRate === "" ||
      Number(settings.gstRate) < 0 ||
      Number(settings.gstRate) > 100
    ) {
      alert("Enter a valid GST percentage between 0 and 100.");
      return;
    }

    localStorage.setItem(
      "restaurantSettings",
      JSON.stringify(settings)
    );

    setSaved(true);
    alert("Restaurant settings saved successfully!");
  };

  // EXPORT BACKUP
  const exportBackup = () => {
    try {
      const keys = [
        "restaurantMenu",
        "restaurantOrders",
        "restaurantCustomers",
        "restaurantTables",
        "restaurantStaff",
        "restaurantSettings",
        "restaurantExpenses",
        "restaurantDailyClosings",
      ];

      const data = {};

      keys.forEach((key) => {
        const value = localStorage.getItem(key);

        if (value !== null) {
          data[key] = JSON.parse(value);
        } else if (
          key === "restaurantExpenses" ||
          key === "restaurantDailyClosings"
        ) {
          data[key] = [];
        }
      });

      const backup = {
        app: "Restaurant POS",
        version: 1,
        exportedAt: new Date().toISOString(),
        data,
      };

      const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `restaurant-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      const newEntry = {
        id: Date.now(),
        date: new Date().toISOString(),
        fileName: link.download,
      };

      const updatedHistory = [
        newEntry,
        ...backupHistory,
      ].slice(0, 5);

      localStorage.setItem(
        "restaurantBackupHistory",
        JSON.stringify(updatedHistory)
      );

      setBackupHistory(updatedHistory);
      setBackupMessage("Complete restaurant backup downloaded successfully!");
    } catch (error) {
      alert("Backup export failed: " + error.message);
    }
  };

  // IMPORT BACKUP
  const importBackup = async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    try {
      const text = await file.text();
      const backup = JSON.parse(text);

      const requiredKeys = [
        "restaurantMenu",
        "restaurantOrders",
        "restaurantCustomers",
        "restaurantTables",
        "restaurantStaff",
        "restaurantSettings",
      ];

      const optionalArrayKeys = [
        "restaurantExpenses",
        "restaurantDailyClosings",
      ];

      if (
        backup.app !== "Restaurant POS" ||
        backup.version !== 1 ||
        !backup.data ||
        typeof backup.data !== "object" ||
        Array.isArray(backup.data)
      ) {
        throw new Error("Invalid backup file.");
      }

      const arrayKeys = [
        "restaurantMenu",
        "restaurantOrders",
        "restaurantCustomers",
        "restaurantTables",
        "restaurantStaff",
      ];

      arrayKeys.forEach((key) => {
        if (!Array.isArray(backup.data[key])) {
          throw new Error(`Invalid or missing ${key} data.`);
        }
      });

      optionalArrayKeys.forEach((key) => {
        if (
          backup.data[key] !== undefined &&
          !Array.isArray(backup.data[key])
        ) {
          throw new Error(`Invalid ${key} data.`);
        }
      });

      if (
        !backup.data.restaurantSettings ||
        typeof backup.data.restaurantSettings !== "object" ||
        Array.isArray(backup.data.restaurantSettings)
      ) {
        throw new Error("Invalid restaurant settings.");
      }

      const confirmed = window.confirm(
        "Restoring this backup will replace your current restaurant data. Continue?"
      );

      if (!confirmed) return;

      requiredKeys.forEach((key) => {
        localStorage.setItem(
          key,
          JSON.stringify(backup.data[key])
        );
      });

      optionalArrayKeys.forEach((key) => {
        localStorage.setItem(
          key,
          JSON.stringify(backup.data[key] || [])
        );
      });

      alert("Backup restored successfully! The app will now reload.");
      window.location.reload();
    } catch (error) {
      alert("Backup restore failed: " + error.message);
    } finally {
      event.target.value = "";
    }
  };

  // RESET DATA
  const resetData = () => {
    const confirmed = window.confirm(
      "WARNING: This will permanently clear all saved restaurant data, including expenses and daily closing history. Have you downloaded a backup?"
    );

    if (!confirmed) return;

    const keys = [
      "restaurantMenu",
      "restaurantOrders",
      "restaurantCustomers",
      "restaurantTables",
      "restaurantStaff",
      "restaurantSettings",
      "restaurantExpenses",
      "restaurantDailyClosings",
    ];

    keys.forEach((key) => localStorage.removeItem(key));

    alert("Restaurant data has been reset. The app will now reload.");
    window.location.reload();
  };

  return (
    <div className="settings-page">

      {/* RESTAURANT SETTINGS */}
      <div className="page-heading">
        <div>
          <h2>Restaurant Settings</h2>
          <p>Manage your restaurant information and billing preferences.</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Restaurant Information</h3>
            <p>Update your restaurant details.</p>
          </div>
        </div>

        <div className="menu-form">

          <div className="form-field">
            <label>Restaurant Name</label>
            <input
              value={settings.restaurantName || ""}
              onChange={(e) => updateSetting("restaurantName", e.target.value)}
              placeholder="Enter restaurant name"
            />
          </div>

          <div className="form-field">
            <label>Phone Number</label>
            <input
              value={settings.phone || ""}
              onChange={(e) => updateSetting("phone", e.target.value)}
              placeholder="Enter phone number"
            />
          </div>

          <div className="form-field">
            <label>Email Address</label>
            <input
              type="email"
              value={settings.email || ""}
              onChange={(e) => updateSetting("email", e.target.value)}
              placeholder="Enter email"
            />
          </div>

          <div className="form-field">
            <label>GST Number</label>
            <input
              value={settings.gstNumber || ""}
              onChange={(e) => updateSetting("gstNumber", e.target.value)}
              placeholder="Enter GST number"
            />
          </div>

          <div className="form-field">
            <label>Restaurant Address</label>
            <input
              value={settings.address || ""}
              onChange={(e) => updateSetting("address", e.target.value)}
              placeholder="Enter restaurant address"
            />
          </div>

        </div>
      </section>

      {/* BILLING SETTINGS */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Billing Preferences</h3>
            <p>Configure currency, GST and receipt details.</p>
          </div>
        </div>

        <div className="menu-form">

          <div className="form-field">
            <label>Currency</label>
            <select
              value={settings.currency || "INR"}
              onChange={(e) => updateSetting("currency", e.target.value)}
            >
              <option value="INR">Indian Rupee (₹)</option>
              <option value="USD">US Dollar ($)</option>
              <option value="EUR">Euro (€)</option>
              <option value="GBP">British Pound (£)</option>
            </select>
          </div>

          <div className="form-field">
            <label>GST Rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={settings.gstRate ?? "5"}
              onChange={(e) => updateSetting("gstRate", e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>Order ID Prefix</label>
            <input
              value={settings.orderPrefix || ""}
              onChange={(e) => updateSetting("orderPrefix", e.target.value)}
              placeholder="ORD"
            />
          </div>

          <div className="form-field">
            <label>Receipt Footer Message</label>
            <input
              value={settings.receiptFooter || ""}
              onChange={(e) => updateSetting("receiptFooter", e.target.value)}
              placeholder="Thank you! Visit Again."
            />
          </div>

        </div>

        <div className="form-actions">
          <button className="primary-button" onClick={saveSettings}>
            Save Settings
          </button>

          {saved && (
            <span className="closing-empty">Settings saved successfully ✓</span>
          )}
        </div>
      </section>

{/* MENU MANAGEMENT */}
<section className="panel">
  <div className="panel-heading">
    <div>
      <h3>Menu Management</h3>
      <p>Manage your restaurant food items and categories.</p>
    </div>
  </div>

  <div className="settings-menu-management">
    <div>
      <h4>Food Menu</h4>
      <p>Add, edit, delete and manage food availability.</p>
    </div>
<button
  className="primary-button"
  onClick={() => setShowMenuManager(!showMenuManager)}
>
  {showMenuManager ? "Close Menu Manager" : "Manage Menu"}
</button>
  </div>
</section>

{/* MENU MANAGEMENT EDITOR */}
{showMenuManager && (
  <MenuManagement
    items={menuItems}
    setItems={setMenuItems}
  />
)}

{/* TABLE MANAGEMENT */}
<section className="panel">
  <div className="panel-heading">
    <div>
      <h3>Table Management</h3>
      <p>Add tables and manage their seating capacity.</p>
    </div>
  </div>

  <div className="settings-menu-management">
    <div>
      <h4>Restaurant Tables</h4>
      <p>{tables.length} tables configured</p>
    </div>

    <button
      className="primary-button"
      onClick={() => setShowTableManager(!showTableManager)}
    >
      {showTableManager ? "Close Table Manager" : "Manage Tables"}
    </button>
  </div>

  {showTableManager && (
    <div className="settings-table-manager">
      <h4>{editingTableId ? "Edit Table" : "Add New Table"}</h4>

      <div className="settings-table-form">
        <div className="form-field">
          <label>Table Name / Number</label>
          <input
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
            placeholder="Example: Table 10"
          />
        </div>

        <div className="form-field">
          <label>Number of Seats</label>
          <input
            type="number"
            min="1"
            value={tableCapacity}
            onChange={(e) => setTableCapacity(e.target.value)}
          />
        </div>

        <div className="settings-table-submit">
          <button
            className="primary-button"
            onClick={editingTableId ? saveTableEdit : addTable}
          >
            <span className="add-table-plus">＋</span>
            {editingTableId ? "Save Changes" : "Add Table"}
          </button>

          {editingTableId && (
          <button
  type="button"
  className="settings-cancel-button"
  onClick={() => {
    setEditingTableId(null);
    setTableName("");
    setTableCapacity(4);
  }}
>
  Cancel
</button>
          )}
        </div>
      </div>

      <div className="settings-table-list">
        {tables.map((table) => (
          <div className="settings-table-item" key={table.id}>
            <div>
              <strong>{table.name}</strong>
              <span>{table.capacity} Seats · {table.status}</span>
            </div>

            <div className="settings-table-actions">
              <button
                type="button"
                className="settings-icon-button"
                title="Edit table"
                aria-label={`Edit ${table.name}`}
                onClick={() => startEditTable(table)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                </svg>
              </button>

              <button
                className="reset-btn"
                onClick={() => deleteTable(table.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        {tables.length === 0 && (
          <p>No tables added yet. Add your first table above.</p>
        )}
      </div>
    </div>
  )}
</section>

{/* BACKUP AND RESTORE */}
      <div className="backup-section">

        <div className="backup-heading">
          <div className="backup-heading-icon">🛡️</div>
          <div>
            <h3>Backup & Restore</h3>
            <p>Keep your restaurant data safe and secure.</p>
          </div>
        </div>

        <div className="backup-grid">

          <div className="backup-card">
            <div className="backup-icon download-icon">📥</div>
            <h4>Export Backup</h4>
            <p>Download all your restaurant data as a backup file.</p>
            <button className="backup-btn" onClick={exportBackup}>
              ↓ Download Backup
            </button>
          </div>

          <div className="backup-card">
            <div className="backup-icon restore-icon">📤</div>
            <h4>Import Backup</h4>
            <p>Restore your restaurant data from a previous backup.</p>

            <label className="backup-btn restore-btn">
              ↑ Choose Backup File
              <input
                type="file"
                accept=".json,application/json"
                hidden
                onChange={importBackup}
              />
            </label>
          </div>

        </div>

        {backupMessage && (
          <p className="backup-success">✓ {backupMessage}</p>
        )}

        {needsBackup && (
          <div className="backup-reminder">
            <span className="reminder-icon">🔔</span>
            <div>
              <h4>Backup Reminder</h4>
              <p>
                {lastBackup
                  ? "It has been 7 days or more since your last recorded backup. Download a fresh backup."
                  : "You haven't recorded a backup yet. Download your first backup to protect your data."}
              </p>
            </div>
          </div>
        )}

        <div className="backup-history">
          <div className="history-heading">
            <h3>Backup History</h3>
            <span>{backupHistory.length} / 5</span>
          </div>

          {backupHistory.length === 0 ? (
            <p className="empty-history">
              No backup history yet. Your downloaded backups will appear here.
            </p>
          ) : (
            <div className="history-list">
              {backupHistory.map((item) => (
                <div className="history-item" key={item.id}>
                  <div className="history-file-icon">📄</div>
                  <div className="history-details">
                    <strong>{item.fileName}</strong>
                    <span>{new Date(item.date).toLocaleString()}</span>
                  </div>
                  <span className="history-status">Recorded</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* DANGER ZONE */}
        <div className="danger-zone">
          <div className="danger-heading">
            <span>⚠️</span>
            <div>
              <h3>Danger Zone</h3>
              <p>Be careful! These actions can permanently delete your data.</p>
            </div>
          </div>

          <div className="danger-content">
            <div>
              <h4>Reset Restaurant Data</h4>
              <p>Remove all saved menu, orders, customers, tables, staff, expenses and settings.</p>
            </div>

            <button className="reset-btn" onClick={resetData}>
              🗑 Reset All Data
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}



/* ---------- DASHBOARD ---------- */
let symbol = "₹";
const money = (n) => symbol + Math.round(n).toLocaleString("en-IN");

function normalise(o) {
  const d = new Date(o.createdAtISO || o.createdAt || o.orderTime || o.date || o.timestamp || o.time);
  const sum = (o.items || []).reduce((s, i) => s + (+i.price || 0) * (+(i.quantity ?? i.qty) || 1), 0);
  const s = String(o.status || "");
  const t = String(o.orderType || o.type || "");
  return {
    id: o.id,
    number: o.displayOrderNumber || o.id,
    date: isNaN(d) ? null : d,
    gst: +o.gst || 0,
    total: +(o.total ?? o.totalAmount ?? o.grandTotal ?? o.amount ?? sum * 1.05) || 0,
    pay: o.paymentMethod || o.paymentMode || o.payment || "Unpaid",
    type: /take|parcel/i.test(t) ? "Takeaway" : /deliver/i.test(t) ? "Delivery" : "Dine-in",
    table: o.tableName || o.table?.name || o.tableNumber || o.table || o.selectedTable || "—",
    status: /cancel/i.test(s) ? "Cancelled" : /complet|served|paid/i.test(s) ? "Completed"
      : /prepar|cook|progress|accept/i.test(s) ? "Preparing" : "Pending",
    phone: o.customerPhone || "",
    customer: o.customerName || o.customer?.name || (typeof o.customer === "string" ? o.customer : "Guest"),
    items: o.items || [],
  };
}

const TYPES = { "Dine-in": "#e5322d", Takeaway: "#f59e0b", Delivery: "#7c3aed" };

const curve = (p) =>
  p.map(([x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = p[i - 1], mx = (px + x) / 2;
    return `C${mx},${py} ${mx},${y} ${x},${y}`;
  }).join("");

const Card = ({ title, action, onAction, className = "", children }) => (
  <section className={"dx-card " + className}>
    <header>
      <h3>{title}</h3>
      {action && <button className="dx-link" onClick={onAction}>{action}</button>}
    </header>
    {children}
  </section>
);

const HEX = ["#22a55b", "#ff9f43", "#ea4335", "#2f6fe4", "#8b5cf6"];
const sumOf = (l) => l.reduce((s, o) => s + o.total, 0);
const stockOf = (i) => (i.qty <= 0 ? "Out of stock" : i.qty <= i.low ? "Low stock" : "In stock");

function Donut({ parts, label }) {
  const all = parts.reduce((s, [, n]) => s + n, 0);
  let acc = 0;
  const bg = all ? `conic-gradient(${parts.map(([, n], i) => `${HEX[i]} ${acc}% ${(acc += (n / all) * 100)}%`).join()})` : "#eceef3";
  return (
    <div className="dx-pie">
      <div className="dx-donut" style={{ background: bg }}><div><strong>{all}</strong>{label}</div></div>
      <div>{parts.map(([name, n], i) => (
        <p className="dx-row" key={name}><span><i style={{ background: HEX[i] }} />{name}</span><b>{n} ({all ? Math.round((n / all) * 100) : 0}%)</b></p>
      ))}</div>
    </div>
  );
}

function customersOf(list) {
  const map = {};
  list.filter((o) => o.phone || o.customer !== "Guest").forEach((o) => {
    const c = (map[o.phone || o.customer] ||= { name: o.customer, orders: 0, spent: 0 });
    c.orders++;
    c.spent += o.total;
  });
  return Object.values(map).sort((a, b) => b.spent - a.spent);
}

const dayKey = (d) => d.toLocaleDateString("en-CA");
const addDays = (key, n) => { const d = new Date(key + "T12:00"); d.setDate(d.getDate() + n); return dayKey(d); };
const signed = (n) => (n < 0 ? "−" : "") + money(Math.abs(n));
const nice = (key) => new Date(key + "T12:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" });

function GreenReport({ orders }) {
  const today = dayKey(new Date());
  const [preset, setPreset] = useState("Last 30 days");
  const [custom, setCustom] = useState({ from: addDays(today, -29), to: today });
  const [type, setType] = useState("All types");
  const [pay, setPay] = useState("All payments");
  const [group, setGroup] = useState("Daily");
  const [compare, setCompare] = useState(false);
  const [hover, setHover] = useState(null);
  const [all, setAll] = useState(false);
  const [day, setDay] = useState(null);

  const first = orders.reduce((m, o) => (dayKey(o.date) < m ? dayKey(o.date) : m), today);
  let [from, to] = {
    Today: [today, today], "Last 7 days": [addDays(today, -6), today], "Last 30 days": [addDays(today, -29), today],
    "This month": [today.slice(0, 8) + "01", today], "All time": [first, today], Custom: [custom.from, custom.to],
  }[preset];
  if (from > to) [from, to] = [to, from];
  const filtered = type !== "All types" || pay !== "All payments";
  const list = orders.filter((o) => (type === "All types" || o.type === type) && (pay === "All payments" || o.pay === pay));
  const expenses = filtered ? [] : getSavedData("restaurantExpenses", []);
  const length = Math.round((new Date(to + "T12:00") - new Date(from + "T12:00")) / 864e5) + 1;

  const rowsFrom = (start) => [...Array(length)].map((_, i) => {
    const key = addDays(start, i);
    const l = list.filter((o) => dayKey(o.date) === key);
    const gross = sumOf(l), gst = l.reduce((s, o) => s + o.gst, 0);
    const exp = expenses.filter((e) => e.date === key).reduce((s, e) => s + Number(e.amount || 0), 0);
    return { key, list: l, count: l.length, gross, gst, exp, unpaid: sumOf(l.filter((o) => o.pay === "Unpaid")), net: gross - gst - exp };
  });
  const rows = rowsFrom(from), before = rowsFrom(addDays(from, -length));
  const totals = (r) => {
    const t = { count: 0, gross: 0, exp: 0, unpaid: 0, net: 0 };
    r.forEach((x) => Object.keys(t).forEach((k) => (t[k] += x[k])));
    return { ...t, avg: t.count ? t.gross / t.count : 0 };
  };
  const now = totals(rows), old = totals(before);

  const points = (r) => {
    const map = new Map();
    r.forEach((x, i) => {
      const k = group === "Daily" ? i : group === "Weekly" ? Math.floor(i / 7) : x.key.slice(0, 7);
      const p = map.get(k) || { key: x.key, gross: 0, net: 0 };
      p.gross += x.gross; p.net += x.net;
      map.set(k, p);
    });
    return [...map.values()];
  };
  const pts = points(rows), oldPts = points(before).slice(0, pts.length);
  const max = Math.max(100, ...pts.map((p) => p.gross), ...(compare ? oldPts.map((p) => p.gross) : [])) * 1.1;
  const x = (i) => 70 + (pts.length < 2 ? 355 : (i * 710) / (pts.length - 1));
  const y = (v) => 210 - (v / max) * 190;
  const path = (p) => p.map((q, i) => `${i ? "L" : "M"}${x(i)},${y(q.gross)}`).join("");

  const active = rows.filter((r) => r.count || r.exp).reverse();
  const best = active.reduce((b, r) => (!b || r.gross > b.gross ? r : b), null);
  const items = {};
  rows.forEach((r) => r.list.forEach((o) => o.items.forEach((i) => { items[i.name] = (items[i.name] || 0) + Number(i.quantity || 1); })));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1])[0];
  const losses = filtered ? 0 : active.filter((r) => r.net < 0).length;

  const kpis = [["Total sales", "gross"], ["Orders", "count"], ["Average order", "avg"], ["Expenses", "exp", true], ["Net profit", "net"], ["Unpaid", "unpaid", true]];
  const exportDays = () => {
    const csv = [["Date", "Orders", "Sales", "GST", "Expenses", "Unpaid", "Net profit"],
      ...active.map((r) => [r.key, r.count, r.gross, r.gst, filtered ? "" : r.exp, r.unpaid, filtered ? "" : r.net])].map((r) => r.join()).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `sales-${from}-to-${to}.csv`;
    a.click();
  };
  const Select = ({ value, set, options }) => <select value={value} onChange={(e) => set(e.target.value)} aria-label={options[0]}>{options.map((o) => <option key={o}>{o}</option>)}</select>;

  return (
    <>
      <div className="dx-filters">
        <Select value={preset} set={setPreset} options={["Today", "Last 7 days", "Last 30 days", "This month", "All time", "Custom"]} />
        {preset === "Custom" && ["from", "to"].map((k) => <input key={k} type="date" aria-label={k} value={custom[k]} onChange={(e) => e.target.value && setCustom({ ...custom, [k]: e.target.value })} />)}
        <Select value={type} set={setType} options={["All types", ...Object.keys(TYPES)]} />
        <Select value={pay} set={setPay} options={["All payments", "Cash", "UPI", "Card", "Unpaid"]} />
      </div>

      <div className="dx-boxes">
          {kpis.map(([label, k, bad]) => {
            const hide = filtered && (k === "exp" || k === "net");
            const diff = old[k] ? ((now[k] - old[k]) / Math.abs(old[k])) * 100 : null;
            return (
              <div key={k} className="dx-card">
                <small>{label}</small>
                <b className={!hide && ((k === "net" && now.net < 0) || (k === "unpaid" && now.unpaid > 0)) ? "dx-red" : k === "net" && now.net > 0 ? "dx-green" : ""}>{hide ? "—" : k === "count" ? now.count : signed(now[k])}</b>
                {hide || diff === null || preset === "All time" ? <small>No comparison</small> : <small className={diff === 0 ? "" : diff > 0 !== !!bad ? "dx-green" : "dx-red"}>{diff > 0 ? "▲" : diff < 0 ? "▼" : ""} {Math.abs(diff).toFixed(1)}% vs previous</small>}
              </div>
            );
          })}
      </div>

      <section className="dx-card">
        {filtered && <p><small>Expenses and net profit are hidden while filtering, because expenses aren’t tied to order type or payment.</small></p>}
        <div className="dx-filters dx-tools">
          <b>Revenue</b>
          <label><input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} /> Compare previous</label>
          <Select value={group} set={setGroup} options={["Daily", "Weekly", "Monthly"]} />
        </div>
        <svg viewBox="0 0 800 235" className="dx-chart" role="img" aria-label="Revenue chart">
          {[0, 0.5, 1].map((f) => <g key={f}><line x1="70" x2="780" y1={y(max * f)} y2={y(max * f)} /><text x="62" y={y(max * f) + 4} textAnchor="end">{money(max * f)}</text></g>)}
          {pts.length > 1 && <path d={`${path(pts)}L780,210L70,210Z`} fill="#16a34a1c" />}
          {compare && <path d={path(oldPts)} fill="none" stroke="#94a3b8" strokeDasharray="5 4" />}
          <path d={path(pts)} fill="none" stroke="#16a34a" strokeWidth="2.5" />
          {pts.map((p, i) => (
            <g key={p.key} onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)}>
              <circle cx={x(i)} cy={y(p.gross)} r="10" fill="transparent" />
              <circle cx={x(i)} cy={y(p.gross)} r="3.5" fill={!filtered && p.net < 0 ? "#dc2626" : "#16a34a"} />
              {i % Math.ceil(pts.length / 8) === 0 && <text x={x(i)} y="230" textAnchor="middle">{nice(p.key).slice(0, -3)}</text>}
            </g>
          ))}
        </svg>
        <p className="dx-legend">{hover ? `${group === "Daily" ? "" : "From "}${nice(hover.key)}: sales ${money(hover.gross)}${filtered ? "" : `, net ${signed(hover.net)}`}` : "Point at a dot for details. A red dot means a loss."}</p>
      </section>

      <div className="dx-strip dx-card">
        <div><small>Best day</small><b className="dx-green">{best?.gross ? `${nice(best.key)}, ${money(best.gross)}` : "—"}</b></div>
        <div><small>Top item</small><b>{top ? `${top[0]} (${top[1]} sold)` : "—"}</b></div>
        <div><small>Loss days</small><b className={losses ? "dx-red" : "dx-green"}>{filtered ? "—" : losses}</b></div>
      </div>

      <Card title="Daily breakdown" action="Export CSV" onAction={exportDays}>
        <div className="dx-scroll"><table>
          <thead><tr>{["Date", "Orders", "Sales", "GST", "Expenses", "Unpaid", "Net profit"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {(all ? active : active.slice(0, 7)).map((r) => (
              <tr key={r.key} onClick={() => setDay(r)}>
                <td><button className="dx-link">{nice(r.key)}</button></td><td>{r.count}</td><td>{money(r.gross)}</td><td>{money(r.gst)}</td>
                <td className={r.exp ? "dx-red" : ""}>{filtered ? "—" : money(r.exp)}</td><td className={r.unpaid ? "dx-red" : ""}>{money(r.unpaid)}</td>
                <td className={filtered ? "" : r.net < 0 ? "dx-red" : "dx-green"}>{filtered ? "—" : signed(r.net)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {!active.length && <p>No sales or expenses in this period.</p>}
        {active.length > 7 && <button className="dx-link" onClick={() => setAll(!all)}>{all ? "Show less" : `Show all ${active.length} days`}</button>}
        <p><small>Net profit is sales minus GST and the expenses you record, including unpaid bills.</small></p>
      </Card>

      {day && (
        <div className="dx-modal" onClick={() => setDay(null)}>
          <div className="dx-card" onClick={(e) => e.stopPropagation()}>
            <header><h3>{nice(day.key)}</h3><button className="dx-link" onClick={() => setDay(null)}>Close</button></header>
            {day.list.map((o) => <p className="dx-row" key={o.id}><span>{o.number}, {o.customer}</span><b>{money(o.total)}</b></p>)}
            {!day.list.length && <p>Only expenses were recorded on this day.</p>}
          </div>
        </div>
      )}
    </>
  );
}

function Extras({ orders, go }) {
  const [goal, setGoal] = useState(() => getSavedData("restaurantDailyGoal", 10000));
  const today = orders.filter((o) => o.date.toDateString() === new Date().toDateString());
  const done = goal > 0 ? Math.min(100, (sumOf(today) / goal) * 100) : 0;
  const hours = [...Array(24)].map((_, h) => orders.filter((o) => o.date.getHours() === h).length);
  const peak = Math.max(1, ...hours);
  const cust = customersOf(orders);
  return (
    <>
      <div className="dx-grid">
        <Card title="Overall information" action="View reports" onAction={() => go("Reports")}>
          {[["Staff", getSavedData("restaurantStaff", []).length], ["Customers", cust.length], ["Orders", orders.length]].map(([n, v]) => <p className="dx-row" key={n}><span>{n}</span><b>{v}</b></p>)}
          <h3>Customers overview</h3>
          <Donut label="guests" parts={[["First time", cust.filter((c) => c.orders === 1).length], ["Returning", cust.filter((c) => c.orders > 1).length]]} />
        </Card>
      </div>
      <div className="dx-grid">
        <Card title="Busiest hours (all orders)">
          <div className="dx-cols">{hours.map((n, h) => <div key={h} title={`${h}:00, ${n} orders`}><span><i style={{ height: (n / peak) * 100 + "%" }} /></span><small>{h % 4 ? "" : h + "h"}</small></div>)}</div>
        </Card>
        <Card title="Today’s sales goal">
          <p className="dx-big">{Math.round(done)}%</p>
          <div className="dx-bar"><i style={{ width: done + "%" }} /></div>
          <label className="dx-row">Goal <input type="number" min="0" value={goal} onChange={(e) => { setGoal(+e.target.value); localStorage.setItem("restaurantDailyGoal", e.target.value || "0"); }} /></label>
        </Card>
      </div>
    </>
  );
}

function Reports({ orders, currencySymbol = "₹" }) {
  symbol = currencySymbol;
  const [period, setPeriod] = useState("All time");
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  if (period === "Last 7 days") from.setDate(from.getDate() - 6);
  if (period === "This month") from.setDate(1);
  const list = orders.map(normalise).filter((o) => o.date && o.status !== "Cancelled" && (period === "All time" || o.date >= from));
  const total = sumOf(list);
  const items = {};
  list.forEach((o) => o.items.forEach((i) => { items[i.name] = (items[i.name] || 0) + Number(i.quantity || 1); }));
  const top = Object.entries(items).sort((a, b) => b[1] - a[1]);
  const stock = getSavedData("restaurantInventory", []);
  const staff = getSavedData("restaurantStaff", []);
  const cust = customersOf(list);
  const repeat = cust.filter((c) => c.orders > 1).length;
  const pays = ["Cash", "UPI", "Card", "Unpaid"].map((m) => [m, list.filter((o) => o.pay === m).length]);
  const best = [...pays].slice(0, 3).sort((a, b) => b[1] - a[1])[0];
  const hourly = [...Array(12)].map((_, i) => sumOf(list.filter((o) => Math.floor(o.date.getHours() / 2) === i)));
  const max = Math.max(1, ...hourly);
  const line = curve(hourly.map((v, i) => [10 + i * 34, 110 - (v / max) * 100]));
  const Tiles = ({ data }) => <div className="dx-tiles">{data.map(([n, v]) => <div key={n}><small>{n}</small><b>{v}</b></div>)}</div>;
  return (
    <div className="dx dx-reports">
      <div className="dx-head">
        <div><h2>POS <em>reports</em></h2><p>Actionable reports for every part of your business.</p></div>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Report period">{["Today", "Last 7 days", "This month", "All time"].map((p) => <option key={p}>{p}</option>)}</select>
      </div>
      <div className="dx-rgrid">
        <Card title="📊 General analytics">
          <Tiles data={[["Net sales", money(total)], ["Transactions", list.length], ["Avg. order", money(list.length ? total / list.length : 0)]]} />
          <p>Sales by time of day</p>
          <svg viewBox="0 0 394 130" className="dx-chart">
            <path d={`${line}L384,110L10,110Z`} fill="#ff5a1f22" /><path d={line} fill="none" stroke="#ff5a1f" strokeWidth="2.5" />
            {["12am", "6am", "12pm", "6pm"].map((t, i) => <text key={t} x={10 + i * 102} y="126">{t}</text>)}
          </svg>
        </Card>
        <Card title="📦 Inventory report">
          <Donut label="items" parts={["In stock", "Low stock", "Out of stock"].map((s) => [s, stock.filter((i) => stockOf(i) === s).length])} />
          {stock.filter((i) => stockOf(i) !== "In stock").slice(0, 4).map((i) => <p className="dx-row" key={i.id}><span>{i.name}</span><b className="dx-red">{i.qty} {i.unit}</b></p>)}
          {!stock.length && <p>Add stock on the Inventory page to see this report.</p>}
        </Card>
        <Card title="📈 Sales report">
          <Tiles data={[["Total sales", money(total)], ["Orders", list.length], ["Items sold", top.reduce((s, [, n]) => s + n, 0)]]} />
          {Object.keys(TYPES).map((t) => { const v = sumOf(list.filter((o) => o.type === t)); return <div key={t}><p className="dx-row"><span>{t}</span><b>{money(v)}</b></p><div className="dx-bar"><i style={{ width: (total ? (v / total) * 100 : 0) + "%" }} /></div></div>; })}
          {top.slice(0, 5).map(([n, q]) => <p className="dx-row" key={n}><span>{n}</span><b>{q} sold</b></p>)}
        </Card>
        <Card title="👨‍🍳 Employee report">
          <Tiles data={[["Staff", staff.length], ["Active", staff.filter((s) => s.status === "Active").length], ["Salaries", money(staff.reduce((s, p) => s + Number(p.salary || 0), 0))]]} />
          {staff.map((s) => <p className="dx-row" key={s.id}><span>{s.name}, {s.role}</span><b>{money(Number(s.salary || 0))}</b></p>)}
        </Card>
        <Card title="👥 Customer report">
          <Donut label="guests" parts={[["New", cust.length - repeat], ["Returning", repeat]]} />
          <Tiles data={[["Repeat rate", (cust.length ? Math.round((repeat / cust.length) * 100) : 0) + "%"], ["Orders per guest", cust.length ? (cust.reduce((s, c) => s + c.orders, 0) / cust.length).toFixed(1) : 0]]} />
          {cust.slice(0, 4).map((c, i) => <p className="dx-row" key={i}><span>{c.name}</span><b>{money(c.spent)}</b></p>)}
        </Card>
        <Card title="💳 Payment report">
          <Donut label="orders" parts={pays} />
          <p className="dx-note">Most used method: <b>{best[1] ? best[0] : "no payments yet"}</b></p>
        </Card>
      </div>
    </div>
  );
}

function InventoryPage() {
  const [stock, setStock] = usePersistentState("restaurantInventory", []);
  const [f, setF] = useState({ name: "", qty: "", unit: "kg", low: "" });
  const add = () => {
    if (!f.name.trim() || f.qty === "") return;
    setStock([...stock, { ...f, id: Date.now(), qty: +f.qty, low: +f.low }]);
    setF({ name: "", qty: "", unit: f.unit, low: "" });
  };
  const change = (id, d) => setStock(stock.map((i) => (i.id === id ? { ...i, qty: Math.max(0, i.qty + d) } : i)));
  return (
    <div className="dx">
      <Card title="Inventory">
        <div className="dx-filters">
          {[["name", "Item name"], ["qty", "Quantity"], ["unit", "Unit"], ["low", "Alert at"]].map(([k, p]) => <input key={k} placeholder={p} type={k === "qty" || k === "low" ? "number" : "text"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
          <button className="dx-add" onClick={add}>Add item</button>
        </div>
        {stock.map((i) => (
          <div className="dx-row" key={i.id}>
            <span><b>{i.name}</b>: {i.qty} {i.unit} ({stockOf(i)})</span>
            <span><button onClick={() => change(i.id, -1)}>−1</button> <button onClick={() => change(i.id, 1)}>+1</button> <button onClick={() => setStock(stock.filter((s) => s.id !== i.id))}>Remove</button></span>
          </div>
        ))}
      </Card>
    </div>
  );
}

function ModernDashboard({ orders, tables, loading, error, search = "", currencySymbol = "₹", onNavigate: go }) {
  const [q, setQ] = useState("");
  const [pay, setPay] = useState("All");
  const [open, setOpen] = useState(null);
  symbol = currencySymbol;

  const all = orders.map(normalise).filter((o) => o.date).sort((a, b) => b.date - a.date);
  const valid = all.filter((o) => o.status !== "Cancelled");
  const onDay = (ago) => {
    const d = new Date();
    d.setDate(d.getDate() - ago);
    return valid.filter((o) => o.date.toDateString() === d.toDateString());
  };
  const today = onDay(0);
  const total = (l) => l.reduce((s, o) => s + o.total, 0);
  const rev = total(today), prev = total(onDay(1));
  const change = prev ? ((rev - prev) / prev) * 100 : null;
  const busy = tables.filter((t) => /occup/i.test(t.status)).length;

  const [hide, setHide] = useState(false);
  const low = getSavedData("restaurantInventory", []).filter((i) => stockOf(i) !== "In stock");
  const day = new Date().toLocaleDateString("en-CA");
  const spent = getSavedData("restaurantExpenses", []).filter((e) => e.date === day).reduce((s, e) => s + Number(e.amount || 0), 0);
  const status = ["Completed", "Preparing", "Pending"].map((s, i) =>
    [s, today.filter((o) => o.status === s).length, ["#059669", "#f59e0b", "#e5322d"][i]]);
  let acc = 0;
  const donut = today.length
    ? `conic-gradient(${status.map(([, n, c]) => `${c} ${acc}% ${(acc += (n / today.length) * 100)}%`).join()})`
    : "#eceef3";

  const sold = {};
  valid.forEach((o) => o.items.forEach((i) => {
    sold[i.name] = (sold[i.name] || 0) + (+(i.quantity ?? i.qty) || 1);
  }));
  const best = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const rows = all.filter((o) =>
    (pay === "All" || String(o.pay).toLowerCase() === pay.toLowerCase()) &&
    [search, q].every((t) => `${o.number} ${o.customer} ${o.table} ${o.type}`.toLowerCase().includes(t.toLowerCase())));

  const exportCSV = () => {
    const csv = [["Order", "Date", "Customer", "Type", "Payment", "Amount", "Status"],
      ...rows.map((o) => [o.number, o.date.toLocaleString("en-IN"), o.customer, o.type, o.pay, o.total, o.status])]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join()).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "orders.csv";
    a.click();
  };

  return (
    <div className="dx">
      <div className="dx-head">
        <div><h2>Reports dashboard</h2><p>You have <em>{today.length}</em> orders today.</p></div>
        <button className="dx-add" onClick={() => go("POS / Orders")}>+ New order</button>
      </div>
      {!hide && low.length > 0 && (
        <p className="dx-note">⚠️ {low[0].name} is running low ({low[0].qty} {low[0].unit} left){low.length > 1 && `, and ${low.length - 1} more`}. <button className="dx-link" onClick={() => go("Inventory")}>Add stock</button> <button className="dx-link" onClick={() => setHide(true)}>Dismiss</button></p>
      )}
      {loading && <p className="dx-note">Loading your orders…</p>}
      {error && <p className="dx-note">Orders could not be loaded: {error}. Reload the page to try again.</p>}
      {!loading && !error && !all.length && <p className="dx-note">No orders yet. Place your first order to see figures here.</p>}

      <GreenReport orders={valid} />

      <Extras orders={valid} go={go} />

      <div className="dx-rgrid">
        <Card title="Order tracking" action="View kitchen" onAction={() => go("Kitchen")}>
          <ul className="dx-track">
            {all.slice(0, 5).map((o) => (
              <li key={o.id} className={o.status}>
                <div><b>{o.customer}</b><small>{o.date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}, {o.status}</small></div>
                <button onClick={() => setOpen(o)}>Detail</button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Today’s orders">
          <div className="dx-donut" style={{ background: donut }}><div><strong>{today.length}</strong>orders</div></div>
          {status.map(([s, n, c]) => <p className="dx-row" key={s}><span><i style={{ background: c }} />{s}</span><b>{n}</b></p>)}
        </Card>
        <Card title="Today’s payments" action="Full reports" onAction={() => go("Reports")}>
          {["Cash", "UPI", "Card"].map((m) => {
            const l = today.filter((o) => String(o.pay).toLowerCase() === m.toLowerCase());
            return (
              <div key={m}>
                <p className="dx-row"><span>{m} ({l.length})</span><b>{money(total(l))}</b></p>
                <div className="dx-bar"><i style={{ width: (rev ? (total(l) / rev) * 100 : 0) + "%" }} /></div>
              </div>
            );
          })}
        </Card>
      </div>

      <Card title="Best-selling items">
        <div className="dx-best">
          {best.map(([name, n], i) => (
            <div key={name}>
              <p className="dx-row"><span>{["🥇", "🥈", "🥉", "🍽️", "🍽️"][i]} {name}</span><b>{n} sold</b></p>
              <div className="dx-bar"><i style={{ width: (n / best[0][1]) * 100 + "%" }} /></div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Recent transactions" action="Export CSV" onAction={exportCSV}>
        <div className="dx-filters">
          <input placeholder="Search order, customer or table" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Payment method">
            {["All", "Cash", "UPI", "Card"].map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="dx-scroll">
          <table>
            <thead><tr>{["Order", "Customer", "Type", "Table", "Payment", "Amount", "Status"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.slice(0, 8).map((o) => (
                <tr key={o.id} onClick={() => setOpen(o)}>
                  <td><button className="dx-link">{o.number}</button></td><td>{o.customer}</td><td>{o.type}</td><td>{o.table}</td><td>{o.pay}</td><td>{money(o.total)}</td>
                  <td><em className={o.status}>{o.status}</em></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {open && (
        <div className="dx-modal" onClick={() => setOpen(null)}>
          <div className="dx-card" onClick={(e) => e.stopPropagation()}>
            <header><h3>{open.number}</h3><button className="dx-link" onClick={() => setOpen(null)}>Close</button></header>
            <p>{open.customer}, {open.type}</p>
            {open.items.map((i, n) => <p className="dx-row" key={n}><span>{i.name}</span><b>× {i.quantity ?? i.qty ?? 1}</b></p>)}
            <p className="dx-row"><span>Total</span><b>{money(open.total)}</b></p>
          </div>
        </div>
      )}
    </div>
  );
}

function RestaurantDashboard({ restaurant, userEmail, onLogout }) {
  const [menuItems, setMenuItems] = usePersistentState(
    "restaurantMenu",
    initialMenuItems
  );

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  // Load this restaurant's saved orders once. The dashboard derives every metric
  // and both chart series from this same list so the figures stay consistent.
  useEffect(() => {
    if (!restaurant?.id) {
      setOrders([]);
      setOrdersLoading(false);
      return undefined;
    }

    let cancelled = false;

    async function loadOrders() {
      setOrdersLoading(true);
      setOrdersError("");

      const { data, error } = await supabase
        .from("orders")
        .select("id, order_data")
        .eq("restaurant_id", restaurant.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("Failed to load restaurant orders:", error);
        setOrdersError(error.message || "Unable to load orders.");
        setOrdersLoading(false);
        return;
      }

      const loadedOrders = (data || [])
        .filter((row) => row && row.order_data)
        .map((row) => ({
          ...row.order_data,
          id: row.order_data.id || row.id,
        }));

      setOrders(loadedOrders);
      setOrdersLoading(false);
    }

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [restaurant?.id]);

  const [customers, setCustomers] = usePersistentState(
    "restaurantCustomers",
    [
      {
        id: 1,
        name: "Rahul Sharma",
        phone: "9876543210",
        email: "rahul@gmail.com",
      },
      {
        id: 2,
        name: "Priya Patel",
        phone: "9876543211",
        email: "priya@gmail.com",
      },
    ]
  );

  const [tables, setTables] = usePersistentState(
    "restaurantTables",
    [
      { id: 1, name: "Table 01", capacity: 2, status: "Available" },
      { id: 2, name: "Table 02", capacity: 4, status: "Available" },
      { id: 3, name: "Table 03", capacity: 4, status: "Available" },
      { id: 4, name: "Table 04", capacity: 6, status: "Available" },
      { id: 5, name: "Table 05", capacity: 2, status: "Available" },
      { id: 6, name: "Table 06", capacity: 8, status: "Available" },
    ]
  );

  const [settings, setSettings] = useState(() => {
    try {
      const savedSettings = localStorage.getItem("restaurantSettings");

      return savedSettings
        ? { ...defaultSettings, ...JSON.parse(savedSettings) }
        : defaultSettings;
    } catch (error) {
      return defaultSettings;
    }
  });

  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

  // DATE HELPERS
  const getDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const todayKey = getDateKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = getDateKey(yesterday);

  const currencySymbol = currencySymbols[settings.currency] || "₹";

  const formatMoney = (amount) =>
    `${currencySymbol}${Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  // GET ORDER DATE
  const getOrderDate = (order) => {
    if (!order.createdAtISO) return null;

    const date = new Date(order.createdAtISO);

    return Number.isNaN(date.getTime()) ? null : date;
  };

  // TODAY AND YESTERDAY ORDERS
  const todayOrders = orders.filter((order) => {
    const date = getOrderDate(order);
    return date && getDateKey(date) === todayKey;
  });

  const yesterdayOrders = orders.filter((order) => {
    const date = getOrderDate(order);
    return date && getDateKey(date) === yesterdayKey;
  });

  const getRevenue = (orderList) =>
    orderList.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

  const todayRevenue = getRevenue(todayOrders);
  const yesterdayRevenue = getRevenue(yesterdayOrders);

  const totalOrdersToday = todayOrders.length;

  const averageOrder =
    totalOrdersToday > 0
      ? todayRevenue / totalOrdersToday
      : 0;

  const revenueDifference = todayRevenue - yesterdayRevenue;

  const revenueChange =
    yesterdayRevenue > 0
      ? (revenueDifference / yesterdayRevenue) * 100
      : null;

  // ACTIVE TABLES
  const occupiedTables = tables.filter(
    (table) => table.status === "Occupied"
  ).length;

  // TODAY'S ORDER STATUS
  const completedOrders = todayOrders.filter(
    (order) => order.status === "Completed"
  ).length;

  const preparingOrders = todayOrders.filter(
    (order) => order.status === "Preparing"
  ).length;

  const pendingOrders = todayOrders.filter(
    (order) => order.status === "Pending"
  ).length;

  const otherOrders =
    totalOrdersToday -
    completedOrders -
    preparingOrders -
    pendingOrders;

  // LAST 7 DAYS SALES
  const weeklySales = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);

    const dateKey = getDateKey(date);

    const revenue = getRevenue(
      orders.filter((order) => {
        const orderDate = getOrderDate(order);
        return orderDate && getDateKey(orderDate) === dateKey;
      })
    );

    weeklySales.push({
      day: date.toLocaleDateString("en-IN", {
        weekday: "short",
      }),
      revenue,
    });
  }

  // Previous seven days are shown as a comparison line in the dashboard chart.
  // Both series use actual orders and the same weekday positions.
  const previousWeeklySales = [];

  for (let offset = 13; offset >= 7; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const dateKey = getDateKey(date);

    const revenue = getRevenue(
      orders.filter((order) => {
        const orderDate = getOrderDate(order);
        return orderDate && getDateKey(orderDate) === dateKey;
      })
    );

    previousWeeklySales.push({
      day: date.toLocaleDateString("en-IN", { weekday: "short" }),
      revenue,
    });
  }

  const maxWeeklyRevenue = Math.max(
    ...weeklySales.map((item) => item.revenue),
    ...previousWeeklySales.map((item) => item.revenue),
    1
  );

  const buildChartPoints = (series) =>
    series.map((item, index) => ({
      x: 14 + (index / Math.max(series.length - 1, 1)) * 672,
      y: 184 - (item.revenue / maxWeeklyRevenue) * 148,
    }));

  const currentChartPoints = buildChartPoints(weeklySales);
  const previousChartPoints = buildChartPoints(previousWeeklySales);
  const currentRevenuePath = createSmoothLinePath(currentChartPoints);
  const previousRevenuePath = createSmoothLinePath(previousChartPoints);
  const currentRevenueAreaPath = currentChartPoints.length
    ? `${currentRevenuePath} L 686 184 L 14 184 Z`
    : "";

  // TODAY'S PAYMENT METHODS
  const paymentMethods = ["Cash", "UPI", "Card"];

  const paymentSummary = paymentMethods.map((method) => {
    const matchingOrders = todayOrders.filter(
      (order) => order.paymentMethod === method
    );

    return {
      method,
      count: matchingOrders.length,
      revenue: getRevenue(matchingOrders),
    };
  });

  // BEST-SELLING ITEMS
  const popularItemsMap = {};

  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      if (!popularItemsMap[item.name]) {
        popularItemsMap[item.name] = {
          name: item.name,
          quantity: 0,
          category: item.category || "Menu Item",
        };
      }

      popularItemsMap[item.name].quantity += Number(
        item.quantity || 1
      );
    });
  });

  const popularItems = Object.values(popularItemsMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4);

  // RECENT ORDERS
  const filteredOrders = [...orders]
    .filter((order) =>
      `${order.displayOrderNumber || order.id} ${order.orderType} ${order.tableName || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const dateA = getOrderDate(a);
      const dateB = getOrderDate(b);

      if (dateA && dateB) {
        return dateB.getTime() - dateA.getTime();
      }

      return orders.indexOf(b) - orders.indexOf(a);
    })
    .slice(0, 8);

  const stats = [
    {
      title: "Today's Revenue",
      value: formatMoney(todayRevenue),
      change:
        revenueChange === null
          ? "No previous day data"
          : `${revenueChange >= 0 ? "+" : ""}${revenueChange.toFixed(1)}% vs yesterday`,
      icon: "₹",
      color: "blue",
    },
    {
      title: "Today's Orders",
      value: totalOrdersToday,
      change: "Orders placed today",
      icon: "▣",
      color: "purple",
    },
    {
      title: "Active Tables",
      value: `${occupiedTables} / ${tables.length}`,
      change: "Currently occupied",
      icon: "▤",
      color: "orange",
    },
    {
      title: "Average Order",
      value: formatMoney(averageOrder),
      change: "Today's average",
      icon: "↗",
      color: "green",
    },
  ];

  return (
    <div className={`app-layout ${activePage === "Dashboard" ? "dashboard-active" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">R</div>
          <div>
            <h2>Restaurant POS</h2>
            <span>Management System</span>
          </div>
        </div>

        <div className="restaurant-switch">
  <span className="restaurant-icon">🍽️</span>
  <div>
    <strong>{restaurant.name}</strong>
    <small>Registered Restaurant</small>
  </div>
</div>
        <p className="nav-heading">MAIN MENU</p>

        <nav className="navigation">
         {navigation.map((item) => (
  <button
    key={item.name}
    className={`nav-item ${
      activePage === item.name ? "active" : ""
    }`}
    onClick={() => {
      setActivePage(item.name);
      setNotice("");
    }}
  >
    <span className="nav-text">{item.name}</span>
  </button>
))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              setNotice("");
            }}
          >
          <span className="nav-text">Settings</span>
          </button>

          <div className="user-profile">
  <div className="avatar">👤</div>
  <div>
    <strong>Restaurant Owner</strong>
    <small>{userEmail}</small>
  </div>
</div>

<button className="nav-item" onClick={onLogout}>
 <span className="nav-text">Logout</span>
</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{activePage}</h1>
            <p>Welcome back! Here's what's happening today.</p>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <span>⌕</span>
              <input
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button
              className="notification-button"
              title="Notifications"
            >
              ♧
            </button>

            <div className="top-avatar">AD</div>
          </div>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {activePage === "Dashboard" ? (
          <ModernDashboard
            orders={orders}
            tables={tables}
            loading={ordersLoading}
            error={ordersError}
            search={search}
            currencySymbol={currencySymbol}
            onNavigate={(page) => {
              setActivePage(page);
              setNotice("");
            }}
          />
        ) : activePage === "POS / Orders" ? (
         <POSBilling
  menuItems={menuItems}
  restaurantId={restaurant.id}
  setOrders={setOrders}
  tables={tables}
  setTables={setTables}
  settings={settings}
  customers={customers}
  setCustomers={setCustomers}
/>
        ) : activePage === "Inventory" ? (
          <InventoryPage />
        ) : activePage === "Menu" ? (
          <MenuManagement
            items={menuItems}
            setItems={setMenuItems}
          />
        ) : activePage === "Tables" ? (
         
<TableManagement
  tables={tables}
  setTables={setTables}
  orders={orders}
  setOrders={setOrders}
  restaurantId={restaurant.id}
  menuItems={menuItems}
  settings={settings}
/>
        ) : activePage === "Kitchen" ? (
          <KitchenDisplay
  orders={orders}
  setOrders={setOrders}
  restaurantId={restaurant.id}
/>
        ) : activePage === "Customers" ? (
          <CustomerManagement
            customers={customers}
            setCustomers={setCustomers}
          />
        ) : activePage === "Staff" ? (
          <StaffManagement />
        ) : activePage === "Daily Closing" ? (
          <DailySalesClosing
            orders={orders}
            settings={settings}
          />
        ) : activePage === "Reports" ? (
          <Reports orders={orders} currencySymbol={currencySymbol} />
        ) : activePage === "Settings" ? (
      <SettingsManagement
  settings={settings}
  setSettings={setSettings}
  menuItems={menuItems}
  setMenuItems={setMenuItems}
  tables={tables}
  setTables={setTables}
/>
        ) : (
          <section className="panel coming-soon">
            <div className="coming-icon">🚀</div>
            <h2>{activePage}</h2>
            <p>This module will be developed in the next stages.</p>
            <button
              className="primary-button"
              onClick={() => setActivePage("Dashboard")}
            >
              Back to Dashboard
            </button>
          </section>
        )}

        <footer className="footer">
          Restaurant POS · {restaurant.name}
        </footer>
      </main>
    </div>
  );
}

function Dashboard() {
  return <AuthGate Dashboard={RestaurantDashboard} />;
}

export default Dashboard;
