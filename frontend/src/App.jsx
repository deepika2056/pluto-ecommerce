import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(
    JSON.parse(localStorage.getItem("cart") || "[]")
  );

  const [token, setToken] = useState(localStorage.getItem("ecomToken") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("ecomUser") || "null")
  );

  const [view, setView] = useState("shop");
  const [authMode, setAuthMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image: "",
    stock: 10,
  });

  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/products`);
      setProducts(response.data);
    } catch {
      setMessage("Could not load products");
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.description?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const categories = [
    "All",
    ...new Set(products.map((product) => product.category)),
  ];

  const register = async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API_URL}/api/auth/register`, {
        name,
        email,
        password,
      });

      setMessage("Registration successful. Please login.");
      setAuthMode("login");
      setName("");
      setPassword("");
    } catch (error) {
      setMessage(error.response?.data?.message || "Registration failed");
    }
  };

  const login = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(`${API_URL}/api/auth/login`, {
        email,
        password,
      });

      localStorage.setItem("ecomToken", response.data.token);
      localStorage.setItem("ecomUser", JSON.stringify(response.data.user));

      setToken(response.data.token);
      setUser(response.data.user);
      setPassword("");
      setMessage("");

      if (response.data.user.role === "admin") {
        setView("admin");
      } else {
        setView("shop");
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Login failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("ecomToken");
    localStorage.removeItem("ecomUser");
    setToken("");
    setUser(null);
    setView("shop");
    setMessage("");
  };

  const addToCart = (product) => {
    const existing = cart.find((item) => item._id === product._id);

    if (existing) {
      setCart(
        cart.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const changeQuantity = (id, amount) => {
    setCart(
      cart
        .map((item) =>
          item._id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item._id !== id));
  };

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const handleProductInput = (e) => {
    setProductForm({
      ...productForm,
      [e.target.name]: e.target.value,
    });
  };

  const resetProductForm = () => {
    setProductForm({
      name: "",
      description: "",
      price: "",
      category: "",
      image: "",
      stock: 10,
    });

    setEditingId(null);
  };

  const saveProduct = async (e) => {
    e.preventDefault();

    const data = {
      ...productForm,
      price: Number(productForm.price),
      stock: Number(productForm.stock),
    };

    try {
      if (editingId) {
        await axios.put(`${API_URL}/api/products/${editingId}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setMessage("Product updated successfully");
      } else {
        await axios.post(`${API_URL}/api/products`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setMessage("Product added successfully");
      }

      resetProductForm();
      fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not save product");
    }
  };

  const editProduct = (product) => {
    setProductForm({
      name: product.name,
      description: product.description || "",
      price: product.price,
      category: product.category,
      image: product.image || "",
      stock: product.stock,
    });

    setEditingId(product._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await axios.delete(`${API_URL}/api/products/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMessage("Product deleted successfully");
      fetchProducts();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not delete product");
    }
  };

  if (view === "auth") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <button className="back-btn" onClick={() => setView("shop")}>
            ← Back to Shop
          </button>

          <h1>Pluto Store</h1>
          <p className="muted">
            {authMode === "login"
              ? "Login to your account"
              : "Create your account"}
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => {
                setAuthMode("login");
                setMessage("");
              }}
            >
              Login
            </button>

            <button
              className={authMode === "register" ? "active" : ""}
              onClick={() => {
                setAuthMode("register");
                setMessage("");
              }}
            >
              Register
            </button>
          </div>

          {message && <div className="message">{message}</div>}

          <form onSubmit={authMode === "login" ? login : register}>
            {authMode === "register" && (
              <input
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength="6"
            />

            <button className="primary-btn" type="submit">
              {authMode === "login" ? "Login" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="navbar">
        <div
          className="brand"
          onClick={() => setView("shop")}
        >
          Pluto Store
        </div>

        <nav>
          <button onClick={() => setView("shop")}>Shop</button>

          <button onClick={() => setView("cart")}>
            Cart ({cart.reduce((total, item) => total + item.quantity, 0)})
          </button>

          {user?.role === "admin" && (
            <button onClick={() => setView("admin")}>Admin</button>
          )}

          {user ? (
            <>
              <span className="welcome">Hi, {user.name}</span>
              <button className="logout-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="login-btn"
              onClick={() => setView("auth")}
            >
              Login
            </button>
          )}
        </nav>
      </header>

      {view === "shop" && (
        <main className="container">
          <section className="hero">
            <div>
              <p className="eyebrow">SMART SHOPPING</p>
              <h1>Find something you’ll love.</h1>
              <p>
                Explore products across categories and add your favorites
                to the cart.
              </p>
            </div>
          </section>

          <section className="filters">
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </section>

          {message && <div className="message">{message}</div>}

          <section className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product._id}>
                <div className="product-image">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span>🛍️</span>
                  )}
                </div>

                <div className="product-body">
                  <span className="category">{product.category}</span>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>

                  <div className="product-footer">
                    <strong>₹{product.price}</strong>

                    <button onClick={() => addToCart(product)}>
                      Add to Cart
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {filteredProducts.length === 0 && (
            <div className="empty">
              <h2>No products found</h2>
            </div>
          )}
        </main>
      )}

      {view === "cart" && (
        <main className="container">
          <div className="page-title">
            <h1>Shopping Cart</h1>
            <button onClick={() => setView("shop")}>
              Continue Shopping
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="empty">
              <h2>Your cart is empty</h2>
              <p>Add some products from the shop.</p>
            </div>
          ) : (
            <>
              <div className="cart-list">
                {cart.map((item) => (
                  <div className="cart-item" key={item._id}>
                    <div>
                      <h3>{item.name}</h3>
                      <p>₹{item.price} each</p>
                    </div>

                    <div className="quantity">
                      <button
                        onClick={() => changeQuantity(item._id, -1)}
                      >
                        -
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() => changeQuantity(item._id, 1)}
                      >
                        +
                      </button>
                    </div>

                    <strong>₹{item.price * item.quantity}</strong>

                    <button
                      className="danger-btn"
                      onClick={() => removeFromCart(item._id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <span>Total</span>
                <strong>₹{cartTotal}</strong>
              </div>
            </>
          )}
        </main>
      )}

      {view === "admin" && user?.role === "admin" && (
        <main className="container">
          <div className="page-title">
            <div>
              <h1>Admin Panel</h1>
              <p>Manage store products.</p>
            </div>
          </div>

          {message && <div className="message">{message}</div>}

          <section className="admin-form-card">
            <h2>{editingId ? "Edit Product" : "Add Product"}</h2>

            <form onSubmit={saveProduct}>
              <div className="form-grid">
                <input
                  name="name"
                  placeholder="Product name"
                  value={productForm.name}
                  onChange={handleProductInput}
                  required
                />

                <input
                  name="category"
                  placeholder="Category"
                  value={productForm.category}
                  onChange={handleProductInput}
                  required
                />

                <input
                  name="price"
                  type="number"
                  placeholder="Price"
                  value={productForm.price}
                  onChange={handleProductInput}
                  required
                />

                <input
                  name="stock"
                  type="number"
                  placeholder="Stock"
                  value={productForm.stock}
                  onChange={handleProductInput}
                  required
                />
              </div>

              <input
                name="image"
                placeholder="Image URL (optional)"
                value={productForm.image}
                onChange={handleProductInput}
              />

              <textarea
                name="description"
                placeholder="Description"
                value={productForm.description}
                onChange={handleProductInput}
              />

              <div className="admin-buttons">
                <button className="primary-btn" type="submit">
                  {editingId ? "Update Product" : "Add Product"}
                </button>

                {editingId && (
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={resetProductForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="admin-products">
            {products.map((product) => (
              <div className="admin-product" key={product._id}>
                <div>
                  <h3>{product.name}</h3>
                  <p>
                    {product.category} • ₹{product.price} • Stock{" "}
                    {product.stock}
                  </p>
                </div>

                <div>
                  <button
                    className="edit-btn"
                    onClick={() => editProduct(product)}
                  >
                    Edit
                  </button>

                  <button
                    className="danger-btn"
                    onClick={() => deleteProduct(product._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;