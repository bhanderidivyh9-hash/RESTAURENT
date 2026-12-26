
import React, { useMemo, useState } from "react";
import "./Customer.css";

export default function CustomerMenu({
  items = [],
  restaurantName = "Our Restaurant",
  tableName = "",
  currencySymbol = "₹",
  onAddToCart = () => {},
}) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        items
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ],
    [items]
  );

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      activeCategory === "All" ||
      item.category === activeCategory;

    const matchesSearch =
      `${item.name} ${item.category}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const availableItems = filteredItems.filter(
    (item) => item.available !== false
  );

  return (
    <div className="customer-page">

      {/* Restaurant Header */}
      <header className="customer-header">
        <div className="customer-header-inner">
          <div className="customer-brand">
            <div className="customer-brand-icon">🍽️</div>
            <div>
              <h2>{restaurantName}</h2>
              <span>Fresh food, made with care</span>
            </div>
          </div>

          {tableName && (
            <div className="customer-table-badge">
              <span>Table</span>
              <strong>{tableName}</strong>
            </div>
          )}
        </div>
      </header>

      {/* Welcome Section */}
      <section className="customer-welcome">
        <div>
          <span className="customer-eyebrow">
            OUR MENU
          </span>
          <h1>Discover something delicious.</h1>
          <p>
            Explore our menu and choose your
            favourite dishes.
          </p>
        </div>
        <div className="customer-welcome-icon">
          🥘
        </div>
      </section>

      {/* Search */}
      <section className="customer-menu-controls">
        <div className="customer-search">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search your favourite food..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              ×
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="customer-categories">
          {categories.map((category) => (
            <button
              key={category}
              className={
                activeCategory === category
                  ? "customer-category active"
                  : "customer-category"
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      {/* Food Items */}
      <main className="customer-food-section">
        <div className="customer-section-heading">
          <div>
            <h2>
              {activeCategory === "All"
                ? "Our Delicious Menu"
                : activeCategory}
            </h2>
            <p>
              {availableItems.length} items available
            </p>
          </div>
        </div>

        {filteredItems.length > 0 ? (
          <div className="customer-food-grid">
            {filteredItems.map((item) => {
              const image =
                item.image || item.imageUrl;

              const unavailable = item.available === false;

              return (
                <article
                  className={`customer-food-card ${
                    unavailable ? "unavailable" : ""
                  }`}
                  key={item.id}
                >
                  <div className="customer-food-image">
                    {image ? (
                      <img
                        src={image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="customer-food-placeholder">
                        🍽️
                      </div>
                    )}

                    <span className="customer-food-tag">
                      {item.category}
                    </span>

                    {unavailable && (
                      <div className="customer-unavailable-overlay">
                        Currently Unavailable
                      </div>
                    )}
                  </div>

                  <div className="customer-food-details">
                    <h3>{item.name}</h3>

                    <div className="customer-food-footer">
                      <strong>
                        {currencySymbol}
                        {Number(item.price).toLocaleString("en-IN")}
                      </strong>

                      <button
                        disabled={unavailable}
                        onClick={() => onAddToCart(item)}
                      >
                        {unavailable ? "Unavailable" : "+ Add"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="customer-empty-menu">
            <span>🍽️</span>
            <h3>No food items found</h3>
            <p>Try another category or search term.</p>
          </div>
        )}
      </main>

      <footer className="customer-footer">
        <p>Thank you for dining with us ❤️</p>
      </footer>

    </div>
  );
}
