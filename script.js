// Spice Garden — Cart, 3D Effects & Flask Backend Integration
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.innerHTML = isOpen ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
  if (window.lucide) lucide.createIcons();
});

document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.innerHTML = '<i data-lucide="menu"></i>';
    if (window.lucide) lucide.createIcons();
  });
});

// Menu category filtering
const filterButtons = document.querySelectorAll(".filter-btn");
const menuCards = document.querySelectorAll(".menu-card");

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    const filter = button.dataset.filter;
    menuCards.forEach(card => {
      card.classList.toggle("hidden", filter !== "all" && card.dataset.category !== filter);
    });
  });
});

// Stronger 3D perspective tilt on cards & gallery images
document.querySelectorAll(".tilt-3d").forEach(el => {
  el.addEventListener("mousemove", e => {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -10;
    const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 10;
    el.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(12px) scale3d(1.03, 1.03, 1.03)`;
  });
  el.addEventListener("mouseleave", () => {
    el.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)";
  });
});

// Scroll reveal 3D animation
const reveals = document.querySelectorAll(".reveal-3d");
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
reveals.forEach(el => revealObserver.observe(el));

// Toast helper
const toast = document.getElementById("spiceToast");
function showToast(msg, type = "success") {
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `spice-toast show ${type}`;
  setTimeout(() => toast.classList.remove("show"), 4200);
}

// Cart state & drawer
let cart = [];
const cartBackdrop = document.getElementById("cartBackdrop");
const cartDrawer = document.getElementById("cartDrawer");
const openCartBtn = document.getElementById("openCartBtn");
const closeCartBtn = document.getElementById("closeCartBtn");
const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cartCount");
const cartTotalEl = document.getElementById("cartTotal");

function openCart() {
  cartBackdrop.classList.add("open");
  cartDrawer.classList.add("open");
}
function closeCart() {
  cartBackdrop.classList.remove("open");
  cartDrawer.classList.remove("open");
}

openCartBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);
cartBackdrop.addEventListener("click", closeCart);

function renderCart() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
  cartCountEl.textContent = totalQty;
  cartTotalEl.textContent = `₹${totalPrice}`;

  if (!cart.length) {
    cartItemsEl.innerHTML = '<div class="cart-empty">Your cart is empty. Add items from the menu!</div>';
    return;
  }

  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${item.name}</strong>
        <small>₹${item.price} each</small>
      </div>
      <div class="qty-box">
        <button type="button" onclick="changeQty('${item.id}', -1)">-</button>
        <span>${item.qty}</span>
        <button type="button" onclick="changeQty('${item.id}', 1)">+</button>
      </div>
    </div>
  `).join("");
}

window.changeQty = function(id, delta) {
  const found = cart.find(i => i.id === id);
  if (!found) return;
  found.qty += delta;
  if (found.qty <= 0) cart = cart.filter(i => i.id !== id);
  renderCart();
};

document.querySelectorAll(".add-cart-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const { id, name, price } = btn.dataset;
    const numericPrice = Number(price);
    const existing = cart.find(i => i.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id, name, price: numericPrice, qty: 1 });
    renderCart();
    showToast(`${name} added to cart!`, "success");
  });
});

document.getElementById("placeOrderBtn").addEventListener("click", async () => {
  if (!cart.length) return showToast("Your cart is empty.", "error");
  const name = document.getElementById("orderName").value.trim();
  const phone = document.getElementById("orderPhone").value.trim();
  if (!name || !phone) return showToast("Please enter your name and phone.", "error");

  const total = cart.reduce((sum, i) => sum + i.qty * i.price, 0);
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, items: cart, total })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Order failed.");
    showToast(data.message, "success");
    cart = [];
    renderCart();
    document.getElementById("orderName").value = "";
    document.getElementById("orderPhone").value = "";
    closeCart();
  } catch (err) {
    showToast(err.message, "error");
  }
});

renderCart();

// Reservation form -> Python Flask backend (/api/reservations)
const bookingDate = document.getElementById("bookingDate");
const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
bookingDate.min = localToday;

const bookingForm = document.getElementById("bookingForm");
const submitBtn = document.getElementById("submitBtn");
const formMessage = document.getElementById("formMessage");

bookingForm.addEventListener("submit", async event => {
  event.preventDefault();
  const payload = {
    name: bookingForm.querySelector("[name='name']").value.trim(),
    phone: bookingForm.querySelector("[name='phone']").value.trim(),
    date: bookingForm.querySelector("[name='date']").value.trim(),
    time: bookingForm.querySelector("[name='time']").value.trim(),
    guests: bookingForm.querySelector("[name='guests']").value.trim(),
    message: bookingForm.querySelector("[name='message']").value.trim()
  };

  const originalHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  try {
    const res = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not submit reservation.");
    formMessage.textContent = data.message;
    formMessage.style.color = "#1b5e20";
    showToast(data.message, "success");
    bookingForm.reset();
    bookingDate.min = localToday;
  } catch (err) {
    formMessage.textContent = err.message;
    formMessage.style.color = "#b71c1c";
    showToast(err.message, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;
    if (window.lucide) lucide.createIcons();
  }
});

// Back-to-top button
const backTop = document.getElementById("backTop");
window.addEventListener("scroll", () => {
  backTop.classList.toggle("visible", window.scrollY > 450);
});
backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

document.getElementById("year").textContent = new Date().getFullYear();
if (window.lucide) lucide.createIcons();
