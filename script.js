
/* =====================================
   SHORTLET BY ZARA
   BOOKING MANAGEMENT SYSTEM
===================================== */

const STORAGE = {
  bookings: "zara_bookings",
  apartments: "zara_apartments",
  settings: "zara_settings"
};

let bookings = JSON.parse(localStorage.getItem(STORAGE.bookings) || "[]");
let apartments = JSON.parse(localStorage.getItem(STORAGE.apartments) || "[]");
let settings = JSON.parse(localStorage.getItem(STORAGE.settings) || "{}");

let currentDocumentId = null;
let currentDocumentType = "invoice";

const houseRules = [
  "No smoking in the apartment.",
  "No large gatherings.",
  "No pets allowed.",
  "Kindly adhere to the check-in and check-out times.",
  "Return key / card before check-out.",
  "No loud music or other activities that may disturb other residents.",
  "Any guest that damages or spoils any apartment facilities will be charged for it."
];

const $ = id => document.getElementById(id);

function saveData() {
  localStorage.setItem(STORAGE.bookings, JSON.stringify(bookings));
  localStorage.setItem(STORAGE.apartments, JSON.stringify(apartments));
  localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
}

function money(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function formatDate(date) {
  if (!date) return "—";

  const parts = date.split("-");
  if (parts.length !== 3) return date;

  return new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  ).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatTime(time) {
  if (!time) return "—";

  const [hour, minute] = time.split(":");
  const date = new Date();
  date.setHours(Number(hour), Number(minute));

  return date.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(checkIn + "T00:00:00");
  const end = new Date(checkOut + "T00:00:00");

  return Math.round((end - start) / 86400000);
}

function getBooking(id) {
  return bookings.find(item => item.id === id);
}

/* NAVIGATION */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const page = $(pageId);
  if (page) page.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  const titles = {
    dashboard: "Dashboard",
    "new-booking": "New Reservation",
    bookings: "Guest Bookings",
    apartments: "Apartment Listings",
    settings: "Business Settings",
    "document-page": "Guest Document"
  };

  $("pageTitle").textContent = titles[pageId] || "Dashboard";
  $("sidebar").classList.remove("open");

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "bookings") renderBookings();
  if (pageId === "apartments") renderApartments();
  if (pageId === "new-booking") populateApartmentSelect();
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

$("menuButton").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

/* DATE AND PAYMENT CALCULATIONS */

function updateNights() {
  const nights = calculateNights(
    $("checkInDate").value,
    $("checkOutDate").value
  );

  $("numberOfNights").value =
    nights > 0 ? nights + (nights === 1 ? " night" : " nights") : "";

  return nights;
}

/* ACCOMMODATION FEE IS THE NIGHTLY RATE */

function updatePaymentTotals() {
  const nights = calculateNights(
    $("checkInDate").value,
    $("checkOutDate").value
  );

  const nightlyRate = Number($("accommodationFee").value) || 0;
  const caution = Number($("cautionFee").value) || 0;
  const paid = Number($("amountPaid").value) || 0;

  const accommodation = nights > 0
    ? nightlyRate * nights
    : 0;

  const total = accommodation + caution;
  const balance = Math.max(0, total - paid);

  $("totalAmount").value = money(total);
  $("outstandingBalance").value = money(balance);
}

["checkInDate", "checkOutDate"].forEach(id => {
  $(id).addEventListener("change", () => {
    updateNights();
    updatePaymentTotals();
  });
});

["accommodationFee", "cautionFee", "amountPaid"].forEach(id => {
  $(id).addEventListener("input", updatePaymentTotals);
});

/* APARTMENT LISTINGS */

function populateApartmentSelect() {
  const select = $("apartmentSelect");
  const previousValue = select.value;

  select.innerHTML = '<option value="">Select an apartment</option>';

  apartments.forEach(apartment => {
    const option = document.createElement("option");
    option.value = apartment.id;
    option.textContent = apartment.type + " — " + apartment.address;
    select.appendChild(option);
  });

  if (apartments.some(item => item.id === previousValue)) {
    select.value = previousValue;
  }
}

/* SAVE APARTMENT */

$("apartmentForm").addEventListener("submit", event => {
  event.preventDefault();

  const apartment = {
    id: createId(),
    type: $("apartmentType").value,
    address: $("apartmentAddress").value.trim(),
    price: Number($("defaultPrice").value),
    caution: Number($("defaultCaution").value) || 0,
    instructions: $("arrivalInstructions").value.trim(),
    createdAt: new Date().toISOString()
  };

  if (!apartment.type || !apartment.address) {
    showToast("Please complete the apartment details.");
    return;
  }

  if (
    !Number.isFinite(apartment.price) ||
    apartment.price < 0 ||
    !Number.isFinite(apartment.caution) ||
    apartment.caution < 0
  ) {
    showToast("Please enter valid apartment prices.");
    return;
  }

  apartments.push(apartment);
  saveData();

  $("apartmentForm").reset();
  $("defaultCaution").value = 0;

  renderApartments();
  populateApartmentSelect();
  renderDashboard();

  showToast("Apartment saved successfully.");
});

function renderApartments() {
  const container = $("apartmentList");

  if (!apartments.length) {
    container.innerHTML = `
      <div class="empty-icon">⌂</div>
      <h3>No apartments added</h3>
      <p>Your apartment listings will appear here.</p>
    `;
    return;
  }

  container.innerHTML = apartments.map(apartment => `
    <div class="apartment-card">
      <h4>${escapeHTML(apartment.type)}</h4>
      <p>
        Address: ${escapeHTML(apartment.address)}<br>
        Accommodation: ${money(apartment.price)}<br>
        Caution fee: ${money(apartment.caution)}
      </p>
      <div class="card-actions">
        <button onclick="deleteApartment('${apartment.id}')" class="danger-button">
          Delete Listing
        </button>
      </div>
    </div>
  `).join("");
}

function deleteApartment(id) {
  if (!confirm("Delete this apartment listing? Existing bookings will remain saved.")) {
    return;
  }

  apartments = apartments.filter(item => item.id !== id);

  saveData();
  renderApartments();
  populateApartmentSelect();
  renderDashboard();

  showToast("Apartment listing deleted.");
}

/* CREATE RESERVATION */

$("bookingForm").addEventListener("submit", event => {
  event.preventDefault();

  const apartment = apartments.find(
    item => item.id === $("apartmentSelect").value
  );

  if (!apartment) {
    showToast("Please select an apartment listing first.");
    return;
  }

  const guestName = $("guestName").value.trim();
  const guestPhone = $("guestPhone").value.trim();
  const checkIn = $("checkInDate").value;
  const checkOut = $("checkOutDate").value;
  const nights = calculateNights(checkIn, checkOut);

  /* READ NIGHTLY RATE AND MULTIPLY BY NIGHTS */

  const nightlyRate = Number($("accommodationFee").value);
  const caution = Number($("cautionFee").value);
  const paid = Number($("amountPaid").value);

  const accommodation = nightlyRate * nights;
  const total = accommodation + caution;

  if (!guestName || !guestPhone) {
    showToast("Enter the guest's name and phone number.");
    return;
  }

  if (nights <= 0) {
    showToast("Check-out must be after check-in.");
    return;
  }

  if (
    $("accommodationFee").value.trim() === "" ||
    !Number.isFinite(nightlyRate) ||
    nightlyRate < 0 ||
    !Number.isFinite(caution) ||
    caution < 0 ||
    !Number.isFinite(paid) ||
    paid < 0 ||
    paid > total ||
    total <= 0
  ) {
    showToast("Please check the payment amounts.");
    return;
  }

  const booking = {
    id: createId(),
    reference: "ZARA-" + Date.now().toString().slice(-7),
    guestName,
    guestPhone,
    apartmentId: apartment.id,
    apartmentType: apartment.type,
    apartmentAddress: apartment.address,
    arrivalInstructions: apartment.instructions || "",
    checkIn,
    checkInTime: $("checkInTime").value,
    checkOut,
    checkOutTime: $("checkOutTime").value,
    nights,
    accommodationRate: nightlyRate,
    accommodation,
    caution,
    total,
    amountPaid: paid,
    balance: Math.max(0, total - paid),
    createdAt: new Date().toISOString()
  };

  bookings.unshift(booking);
  saveData();

  $("bookingForm").reset();
  $("numberOfNights").value = "";
  $("checkInTime").value = "13:00";
  $("checkOutTime").value = "12:00";
  updatePaymentTotals();

  renderDashboard();
  renderBookings();

  // ALWAYS OPEN THE RESERVATION INVOICE FIRST
  openDocument(booking.id, "invoice");

  showToast("Reservation saved successfully.");
});

/* DASHBOARD */

function renderDashboard() {
  $("totalBookings").textContent = bookings.length;

  $("paidBookings").textContent = bookings.filter(
    booking => Number(booking.balance) <= 0
  ).length;

  $("outstandingBookings").textContent = bookings.filter(
    booking => Number(booking.balance) > 0
  ).length;

  $("totalApartments").textContent = apartments.length;

  const recent = $("recentBookings");

  if (!bookings.length) {
    recent.innerHTML = `
      <div class="empty-icon">▤</div>
      <h3>No bookings yet</h3>
      <p>Your reservations will appear here.</p>
    `;
    return;
  }

  recent.innerHTML = bookings.slice(0, 5).map(booking => {
    const fullyPaid = Number(booking.balance) <= 0;

    return `
      <div class="booking-card">
        <h4>${escapeHTML(booking.guestName)}</h4>
        <p>
          Apartment Type: ${escapeHTML(booking.apartmentType || "—")}<br>
          ${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}<br>
          Total: ${money(booking.total)}
        </p>
        <span class="payment-status ${fullyPaid ? "paid" : "pending"}">
          ${fullyPaid ? "Fully Paid" : "Balance Due"}
        </span>
        <div class="card-actions">
          <button onclick="openDocument('${booking.id}', 'invoice')">
            Reservation Invoice
          </button>
          ${fullyPaid
            ? `<button onclick="openDocument('${booking.id}', 'confirmation')">
                Booking Confirmation
              </button>`
            : ""
          }
        </div>
      </div>
    `;
  }).join("");
}

/* GUEST BOOKINGS */

function renderBookings() {
  const container = $("allBookings");
  const search = $("bookingSearch").value.toLowerCase().trim();

  const filtered = bookings.filter(booking =>
    String(booking.guestName || "").toLowerCase().includes(search) ||
    String(booking.guestPhone || "").toLowerCase().includes(search) ||
    String(booking.reference || "").toLowerCase().includes(search) ||
    String(booking.apartmentType || "").toLowerCase().includes(search) ||
    String(booking.apartmentAddress || "").toLowerCase().includes(search)
  );

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-icon">▤</div>
      <h3>No reservations found</h3>
      <p>Create a reservation to see it here.</p>
    `;
    return;
  }

  container.innerHTML = filtered.map(booking => {
    const fullyPaid = Number(booking.balance) <= 0;

    return `
      <div class="booking-card">
        <h4>${escapeHTML(booking.guestName)}</h4>

        <p>
          Booking reference: ${escapeHTML(booking.reference)}<br>
          Phone: ${escapeHTML(booking.guestPhone)}<br>
          Apartment Type: ${escapeHTML(booking.apartmentType || "—")}<br>
          Stay: ${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}<br>
          Number of nights: ${booking.nights}<br>
          Total: ${money(booking.total)}<br>
          Amount paid: ${money(booking.amountPaid)}<br>
          Outstanding: ${money(booking.balance)}
        </p>

        <span class="payment-status ${fullyPaid ? "paid" : "pending"}">
          ${fullyPaid ? "Fully Paid" : "Payment Outstanding"}
        </span>

        <div class="card-actions">
          <button onclick="openDocument('${booking.id}', 'invoice')">
            Reservation Invoice
          </button>

          ${fullyPaid
            ? `<button onclick="openDocument('${booking.id}', 'confirmation')">
                Booking Confirmation
              </button>`
            : `<button onclick="recordPayment('${booking.id}')">
                Record Payment
              </button>`
          }

          <button onclick="deleteBooking('${booking.id}')" class="danger-button">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");
}

$("bookingSearch").addEventListener("input", renderBookings);

/* RECORD ADDITIONAL PAYMENT */

function recordPayment(id) {
  const booking = getBooking(id);
  if (!booking) return;

  if (booking.balance <= 0) {
    showToast("This booking is already fully paid.");
    return;
  }

  const answer = prompt(
    "Outstanding balance: " + money(booking.balance) +
    "\n\nEnter the additional payment received (NGN):"
  );

  if (answer === null) return;

  const payment = Number(answer);

  if (!Number.isFinite(payment) || payment <= 0) {
    showToast("Enter a valid payment amount.");
    return;
  }

  if (payment > booking.balance) {
    showToast("Payment cannot exceed the outstanding balance.");
    return;
  }

  booking.amountPaid += payment;
  booking.balance = Math.max(0, booking.total - booking.amountPaid);

  saveData();
  renderBookings();
  renderDashboard();

  if (booking.balance === 0) {
    showToast("Full payment received! Booking confirmation is now available.");
  } else {
    showToast("Payment recorded. Balance: " + money(booking.balance));
  }
}

/* DELETE BOOKING */

function deleteBooking(id) {
  if (!confirm("Are you sure you want to delete this booking?")) return;

  bookings = bookings.filter(item => item.id !== id);

  saveData();
  renderBookings();
  renderDashboard();

  showToast("Booking deleted.");
}

/* DOCUMENT GENERATION */

function openDocument(id, type) {
  const booking = getBooking(id);
  if (!booking) return;

  if (type === "confirmation" && Number(booking.balance) > 0) {
    alert(
      "Booking confirmation is locked until the guest completes full payment.\n\nOutstanding balance: " +
      money(booking.balance)
    );
    return;
  }

  currentDocumentId = id;
  currentDocumentType = type;

  $("documentPageTitle").textContent =
    type === "invoice" ? "Reservation Invoice" : "Booking Confirmation";

  $("documentPageDescription").textContent =
    type === "invoice"
      ? "Reservation payment document for the guest."
      : "Final booking confirmation for the guest.";

  renderDocument(booking, type);
  showPage("document-page");
}

function renderDocument(booking, type) {
  const businessName = settings.businessName || "SHORTLET BY ZARA";
  const businessPhone = settings.businessPhone || "";
  const businessEmail = settings.businessEmail || "";

  const isInvoice = type === "invoice";

  const ruleHTML = houseRules.map(rule =>
    `<li>${escapeHTML(rule)}</li>`
  ).join("");

  const arrivalHTML = booking.arrivalInstructions
    ? escapeHTML(booking.arrivalInstructions)
    : "Upon arrival, kindly submit your name at the reception and let them know you are checking in through Shortlet by Zara. If you experience any difficulty locating the apartment, please feel free to call or send a message.";

  const noticeHTML = isInvoice ? `
    <div class="document-notice">
      Outstanding balances must be settled before check-in.
    </div>
  ` : `
    <div class="document-notice">
      Your booking is confirmed. Thank you for choosing ${escapeHTML(businessName)}.
    </div>
  `;

  const arrivalSection = isInvoice ? "" : `
    <div class="document-section">
      <h3>ARRIVAL INSTRUCTIONS</h3>
      <p>${arrivalHTML}</p>
    </div>
  `;

// HOUSE RULES APPEAR ON BOTH DOCUMENTS
const rulesSection = `
  <div class="document-section">
    <h3>HOUSE RULES & REGULATIONS</h3>
    <ol>${ruleHTML}</ol>
  </div>
`;

  $("documentPreview").innerHTML = `
    <div class="invoice-document">
      <div class="doc-header">
        <div>
          <div class="doc-brand-mark">Z</div>
          <h2>${escapeHTML(businessName)}</h2>
          <p>SHORTLET ACCOMMODATION SERVICES</p>
        </div>
        <div class="doc-heading">
          <span>${isInvoice ? "RESERVATION INVOICE" : "BOOKING CONFIRMATION"}</span>
          <small>${escapeHTML(booking.reference)}</small>
        </div>
      </div>

      <div class="doc-gold-line"></div>

      <div class="doc-contact">
        ${businessPhone ? `<span>Phone: ${escapeHTML(businessPhone)}</span>` : ""}
        ${businessEmail ? `<span>Email: ${escapeHTML(businessEmail)}</span>` : ""}
      </div>

      <div class="doc-section">
        <h3>GUEST INFORMATION</h3>
        <div class="doc-grid">
          <div><small>GUEST NAME</small><strong>${escapeHTML(booking.guestName)}</strong></div>
          <div><small>PHONE NUMBER</small><strong>${escapeHTML(booking.guestPhone)}</strong></div>
          <div><small>APARTMENT TYPE</small><strong>${escapeHTML(booking.apartmentType || "—")}</strong></div>
        </div>
      </div>

      <div class="document-section">
        <h3>APARTMENT ADDRESS</h3>
        <p>${escapeHTML(booking.apartmentAddress || "Address not provided")}</p>
      </div>

      <div class="document-section">
        <h3>RESERVATION DETAILS</h3>
        <div class="doc-grid">
          <div><small>CHECK-IN DATE</small><strong>${formatDate(booking.checkIn)}</strong></div>
          <div><small>CHECK-IN TIME</small><strong>${formatTime(booking.checkInTime)}</strong></div>
          <div><small>CHECK-OUT DATE</small><strong>${formatDate(booking.checkOut)}</strong></div>
          <div><small>CHECK-OUT TIME</small><strong>${formatTime(booking.checkOutTime)}</strong></div>
          <div><small>NUMBER OF NIGHTS</small><strong>${booking.nights} ${booking.nights === 1 ? "Night" : "Nights"}</strong></div>
        </div>
      </div>

      <div class="document-section">
        <h3>PAYMENT SUMMARY</h3>
        <div class="doc-payment-row">
          <span>Accommodation Fee</span>
          <strong>${money(booking.accommodation)}</strong>
        </div>
        <div class="doc-payment-row">
          <span>Refundable Caution Fee</span>
          <strong>${money(booking.caution)}</strong>
        </div>
        <div class="doc-payment-row doc-total">
          <span>Total Booking Amount</span>
          <strong>${money(booking.total)}</strong>
        </div>
        <div class="doc-payment-row">
          <span>Amount Paid</span>
          <strong>${money(booking.amountPaid)}</strong>
        </div>
        <div class="doc-payment-row doc-balance">
          <span>Outstanding Balance</span>
          <strong>${money(booking.balance)}</strong>
        </div>
      </div>

      ${noticeHTML}
      ${rulesSection}
      ${arrivalSection}

      <div class="doc-footer">
        <strong>Thank you for choosing ${escapeHTML(businessName)}.</strong>
        <p>We appreciate your reservation and look forward to hosting you.</p>
        <small>Document generated on ${new Date().toLocaleDateString("en-NG", {
          day: "numeric",
          month: "long",
          year: "numeric"
        })}</small>
      </div>
    </div>
  `;
}

/* DOCUMENT ACTIONS */

$("backToBookings").addEventListener("click", () => showPage("bookings"));

$("printDocument").addEventListener("click", () => window.print());

function getDocumentText() {
  return $("documentPreview").innerText;
}

$("copyDocument").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getDocumentText());
    showToast("Document details copied.");
  } catch (error) {
    const textArea = document.createElement("textarea");
    textArea.value = getDocumentText();
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    textArea.remove();
    showToast("Document details copied.");
  }
});

function getPDFFileName() {
  const booking = getBooking(currentDocumentId);

  if (!booking) return "Shortlet-By-Zara.pdf";

  const type = currentDocumentType === "invoice"
    ? "Reservation-Invoice"
    : "Booking-Confirmation";

  const guest = booking.guestName
    .trim()
    .replace(/[^a-z0-9]+/gi, "-");

  return `${type}-${guest}.pdf`;
}

/* PDF GENERATION */

function createBookingPDF() {
  const booking = getBooking(currentDocumentId);

  if (!booking) throw new Error("Please open a booking document first.");

  const isInvoice = currentDocumentType === "invoice";

  if (!isInvoice && Number(booking.balance) > 0) {
    throw new Error("Full payment is required before creating a booking confirmation.");
  }

  const PDF = window.jspdf && window.jspdf.jsPDF;
  if (!PDF) throw new Error("PDF library not loaded. Check your internet connection.");

  const pdf = new PDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 16;
  const CW = W - M * 2;

  const navy = [16, 28, 53];
  const gold = [201, 164, 92];
  const muted = [105, 114, 130];
  const ink = [40, 49, 64];
  const pale = [248, 246, 240];

  const businessName = settings.businessName || "SHORTLET BY ZARA";
  let y = 0;

  function safe(value) {
    return String(value ?? "")
      .replace(/₦/g, "NGN ")
      .replace(/[–—]/g, "-");
  }

  function newPage() {
    pdf.addPage();
    y = 19;
  }

  function ensure(height = 8) {
    if (y + height > H - 20) newPage();
  }

  function text(value, x, options = {}) {
    const {
      size = 9,
      bold = false,
      color = ink,
      width = CW,
      gap = 4
    } = options;

    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);

    const lines = pdf.splitTextToSize(safe(value), width);

    lines.forEach(line => {
      ensure(gap + 2);
      pdf.text(line, x, y);
      y += gap;
    });
  }

  function section(title) {
    ensure(12);
    y += 2;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...navy);
    pdf.text(title.toUpperCase(), M, y);

    y += 3;
    pdf.setDrawColor(...gold);
    pdf.setLineWidth(0.45);
    pdf.line(M, y, W - M, y);
    y += 4;
  }

  function row(label, value, options = {}) {
    const { bold = false, color = ink } = options;

    ensure(8);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(...muted);
    pdf.text(safe(label), M + 2, y);

    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setTextColor(...color);
    pdf.text(safe(value), W - M - 2, y, { align: "right" });

    y += 6;

    pdf.setDrawColor(232, 233, 236);
    pdf.setLineWidth(0.2);
    pdf.line(M + 2, y - 2, W - M - 2, y - 2);
  }

  // PROFESSIONAL HEADER

  pdf.setFillColor(...navy);
  pdf.rect(0, 0, W, 43, "F");

  pdf.setFillColor(...gold);
  pdf.circle(M + 7, 15, 7, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(...navy);
  pdf.text("Z", M + 7, 20, { align: "center" });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.setTextColor(255, 255, 255);
  pdf.text(safe(businessName), M + 18, 14);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(220, 225, 235);
  pdf.text("SHORTLET ACCOMMODATION SERVICES", M + 18, 20);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(...gold);
  pdf.text(
    isInvoice ? "RESERVATION INVOICE" : "BOOKING CONFIRMATION",
    M,
    34
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(255, 255, 255);
  pdf.text("REF: " + safe(booking.reference), W - M, 34, { align: "right" });

  pdf.setFillColor(...gold);
  pdf.rect(0, 43, W, 2, "F");

  y = 55;

  // BUSINESS CONTACT

  if (settings.businessPhone || settings.businessEmail) {
    const contact = [
      settings.businessPhone ? "Phone: " + settings.businessPhone : "",
      settings.businessEmail ? "Email: " + settings.businessEmail : ""
    ].filter(Boolean).join("  |  ");

    text(contact, M, { size: 8, color: muted, gap: 4 });
    y += 2;
  }

  // GUEST INFORMATION

  section("Guest Information");
  row("Guest Name", booking.guestName);
  row("Phone Number", booking.guestPhone);
  row("Apartment Type", booking.apartmentType || "—");

  // APARTMENT ADDRESS

  section("Apartment Address");
  text(booking.apartmentAddress || "Address not provided", M + 2, {
    size: 9,
    width: CW - 4,
    gap: 4
  });
  y += 2;

  // RESERVATION DETAILS

  section("Reservation Details");
  row("Check-in Date", formatDate(booking.checkIn));
  row("Check-in Time", formatTime(booking.checkInTime));
  row("Check-out Date", formatDate(booking.checkOut));
  row("Check-out Time", formatTime(booking.checkOutTime));

  row(
    "Number of Nights",
    booking.nights + (booking.nights === 1 ? " Night" : " Nights")
  );

  // PAYMENT SUMMARY

  section("Payment Summary");
  row("Accommodation Fee", money(booking.accommodation));
  row("Refundable Caution Deposit", money(booking.caution));

  ensure(14);
  pdf.setFillColor(...navy);
  pdf.roundedRect(M, y - 2, CW, 12, 2, 2, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  pdf.text("TOTAL BOOKING AMOUNT", M + 4, y + 5.5);

  pdf.setTextColor(...gold);
  pdf.text(safe(money(booking.total)), W - M - 4, y + 5.5, {
    align: "right"
  });

  y += 15;

  row("Amount Paid", money(booking.amountPaid), {
    bold: true,
    color: navy
  });

  row("Outstanding Balance", money(booking.balance), {
    bold: true,
    color: booking.balance > 0 ? [160, 85, 45] : [22, 132, 93]
  });


  // INVOICE NOTICE

  if (isInvoice) {
    y += 2;
    ensure(16);

    pdf.setFillColor(...pale);
    pdf.roundedRect(M, y - 2, CW, 13, 2, 2, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...navy);
    pdf.text("IMPORTANT PAYMENT NOTICE", M + 4, y + 4);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...ink);
    pdf.text(
      "Outstanding balances must be settled before check-in.",
      M + 4,
      y + 9
    );

    y += 15;
  } else {
    // BOOKING CONFIRMATION NOTICE

    y += 2;

    text(
      "Your booking is confirmed. Thank you for choosing " + businessName + ".",
      M,
      {
        size: 9,
        bold: true,
        color: [22, 132, 93],
        gap: 4
      }
    );

    section("Arrival Instructions");

    text(
      booking.arrivalInstructions ||
      "Upon arrival, kindly submit your name at the reception and let them know you are checking in through Shortlet by Zara. If you experience any difficulty locating the apartment, please call or send a message.",
      M + 2,
      { size: 8.5, width: CW - 4, gap: 4 }
    );
  }

  // HOUSE RULES ON BOTH DOCUMENTS

  section("House Rules & Regulations");

  houseRules.forEach((rule, index) => {
    text((index + 1) + ". " + rule, M + 2, {
      size: 8,
      width: CW - 4,
      gap: 3.5
    });
  });

  // FOOTER ON EVERY PAGE

  const pages = pdf.internal.getNumberOfPages();

  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);

    pdf.setDrawColor(...gold);
    pdf.setLineWidth(0.6);
    pdf.line(M, H - 15, W - M, H - 15);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...navy);
    pdf.text("THANK YOU FOR CHOOSING " + safe(businessName), M, H - 10);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...muted);
    pdf.text(
      "Generated " + new Date().toLocaleDateString("en-NG") +
      "  |  Page " + page + " of " + pages,
      W - M,
      H - 10,
      { align: "right" }
    );
  }

  return pdf.output("blob");
}

/* DOWNLOAD PDF */

$("downloadPDF").addEventListener("click", () => {
  const button = $("downloadPDF");

  try {
    button.disabled = true;
    button.textContent = "Creating PDF...";

    const blob = createBookingPDF();
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = getPDFFileName();

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);

    showToast("PDF created successfully.");
  } catch (error) {
    alert(error.message || "PDF download failed.");
  } finally {
    button.disabled = false;
    button.textContent = "↓ Download PDF";
  }
});

/* SHARE PDF */

const shareButton = $("shareDocument");
const freshShareButton = shareButton.cloneNode(true);

shareButton.parentNode.replaceChild(freshShareButton, shareButton);

freshShareButton.addEventListener("click", async () => {
  try {
    freshShareButton.disabled = true;
    freshShareButton.textContent = "Creating PDF...";

    const blob = createBookingPDF();
    const file = new File(
      [blob],
      getPDFFileName(),
      { type: "application/pdf" }
    );

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: "SHORTLET BY ZARA",
        text: "Please find your booking document attached.",
        files: [file]
      });
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = getPDFFileName();

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 60000);

      alert(
        "Your PDF has been created. Open it from your downloads and use your phone's Share button to send it."
      );
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      alert(error.message || "PDF sharing failed.");
    }
  } finally {
    freshShareButton.disabled = false;
    freshShareButton.textContent = "↗ Share PDF";
  }
});

/* BUSINESS SETTINGS */

function loadSettings() {
  if ($("businessName")) {
    $("businessName").value =
      settings.businessName || "SHORTLET BY ZARA";
  }

  if ($("businessEmail")) {
    $("businessEmail").value =
      settings.businessEmail || "";
  }
}

$("settingsForm").addEventListener("submit", function(event) {
  event.preventDefault();

  settings.businessName =
    $("businessName").value.trim() || "SHORTLET BY ZARA";

  settings.businessEmail =
    $("businessEmail").value.trim();

  saveData();
  renderDashboard();
  showToast("Business settings saved.");
});

/* INITIAL STARTUP */

function startApp() {
  $("todayDate").textContent = new Date().toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  loadSettings();
  populateApartmentSelect();
  updateNights();
  updatePaymentTotals();
  renderDashboard();
  renderBookings();
  renderApartments();

  showPage("dashboard");
}

startApp();
