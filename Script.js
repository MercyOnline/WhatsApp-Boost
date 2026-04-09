// --- SETUP REQUIRED: Fill your Firebase & EmailJS config here --- //

// 1. EmailJS Configuration
const EMAILJS_PUBLIC_KEY = "YOUR_EMAILJS_PUBLIC_KEY"; 
const EMAILJS_SERVICE_ID = "YOUR_EMAILJS_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "YOUR_EMAILJS_TEMPLATE_ID";

// Initialize EmailJS
emailjs.init(EMAILJS_PUBLIC_KEY);

// 2. Firebase Configuration (Importing Modular SDKs)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// --- 1. SPA ROUTING --- //
window.navigate = function(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo(0, 0);
    if(pageId === 'admin' && adminLoggedIn) loadOrders();
}

// --- 2. RENDER PACKAGES --- //
const packages = [
    { title: "Trial", reach: "40K", price: "1500", desc: "Basic push" },
    { title: "Startup", reach: "50K", price: "2000", desc: "Good for new biz" },
    { title: "Pro", reach: "100K", price: "3700", desc: "High engagement" },
    { title: "Popular", reach: "150K", price: "5400", desc: "Best value", bonus: true },
    { title: "Hyper", reach: "200K", price: "7200", desc: "Massive reach", bonus: true },
    { title: "Max | Boom", reach: "300K", price: "9900", desc: "Ultimate exposure", bonus: true }
];

const packageGrid = document.getElementById('packageGrid');
packages.forEach(pkg => {
    const bonusHtml = pkg.bonus ? `<div class="pkg-bonus">🎁 Free Poster Design</div>` : '';
    packageGrid.innerHTML += `
        <div class="pkg-card">
            ${bonusHtml}
            <h3>${pkg.reach} Reach</h3>
            <div class="pkg-price">Rs ${pkg.price}</div>
            <p>${pkg.title} - ${pkg.desc}</p>
            <button class="btn btn-primary mt-2" onclick="navigate('order')">Boost Now</button>
        </div>
    `;
});

// --- 3. UI UTILITIES --- //
window.copyAcc = function() {
    const acc = document.getElementById('accNo').innerText;
    navigator.clipboard.writeText(acc);
    showToast("✅ Account Number Copied!");
}

window.showToast = function(msg) {
    const toast = document.getElementById("toast");
    toast.innerText = msg;
    toast.className = "show";
    setTimeout(() => { toast.className = toast.className.replace("show", ""); }, 3000);
}

// Modal for Proofs
window.openModal = function(src) {
    document.getElementById("imageModal").style.display = "block";
    document.getElementById("modalImg").src = src;
}
window.closeModal = function() {
    document.getElementById("imageModal").style.display = "none";
}

// WhatsApp redirect
window.chatWhatsApp = function() {
    const text = encodeURIComponent("I have submitted my order");
    window.open(`https://wa.me/94712831346?text=${text}`, '_blank');
}

// --- 4. LIVE SALES POPUP --- //
function startLiveSales() {
    const popup = document.getElementById('salesPopup');
    const reaches = ["100K", "150K", "200K", "300K", "50K"];
    
    setInterval(() => {
        const randNum = `+947${Math.floor(Math.random() * 9)}${Math.floor(Math.random() * 9)}XXXXX`;
        const randPkg = reaches[Math.floor(Math.random() * reaches.length)];
        
        popup.innerHTML = `<strong>🔥 Sale!</strong><br>${randNum} just bought ${randPkg} Reach`;
        popup.classList.remove('hidden');
        
        setTimeout(() => popup.classList.add('hidden'), 4000);
    }, 8000); // Shows every 8 seconds
}
startLiveSales();

// --- 5. ORDER WORKFLOW (FILE UPLOAD -> FIRESTORE -> EMAILJS) --- //
document.getElementById('orderForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    document.getElementById('loader').classList.remove('hidden');

    try {
        const name = document.getElementById('custName').value;
        const wa = document.getElementById('custWa').value;
        const pkg = document.getElementById('custPackage').value;
        const promoText = document.getElementById('promoText').value;
        const caption = document.getElementById('captionText').value;
        const posterFile = document.getElementById('posterFile').files[0];
        const paymentFile = document.getElementById('paymentFile').files[0];

        // Step 1: Upload Files to Firebase Storage
        const posterRef = ref(storage, `orders/${Date.now()}_poster_${posterFile.name}`);
        const paymentRef = ref(storage, `orders/${Date.now()}_payment_${paymentFile.name}`);

        await uploadBytes(posterRef, posterFile);
        const posterUrl = await getDownloadURL(posterRef);

        await uploadBytes(paymentRef, paymentFile);
        const paymentUrl = await getDownloadURL(paymentRef);

        // Step 2: Save to Firestore
        const orderData = {
            name, wa, pkg, promoText, caption, posterUrl, paymentUrl,
            timestamp: new Date().toISOString()
        };
        await addDoc(collection(db, "orders"), orderData);

        // Step 3: Trigger EmailJS to admin
        const emailParams = {
            customer_name: name,
            customer_wa: wa,
            package: pkg,
            promo_text: promoText,
            caption: caption,
            poster_link: posterUrl,
            payment_link: paymentUrl,
            to_email: "nidhaaulgareeb1@gmail.com"
        };
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, emailParams);

        // Step 4: Show Success
        document.getElementById('loader').classList.add('hidden');
        document.getElementById('orderForm').classList.add('hidden');
        document.getElementById('successState').classList.remove('hidden');

    } catch (error) {
        console.error(error);
        document.getElementById('loader').classList.add('hidden');
        alert("An error occurred. Please try again.");
    }
});

// --- 6. ADMIN SYSTEM --- //
let adminLoggedIn = false;

window.checkAdmin = function() {
    const pwd = document.getElementById('adminPwd').value;
    if(pwd === 'W#4vKz$9yPGT') {
        adminLoggedIn = true;
        document.getElementById('adminLogin').classList.add('hidden');
        document.getElementById('adminDashboard').classList.remove('hidden');
        loadOrders();
    } else {
        alert("Incorrect Password");
    }
}

async function loadOrders() {
    const tbody = document.getElementById('adminTableBody');
    tbody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';
    
    const q = query(collection(db, "orders"), orderBy("timestamp", "desc"));
    const querySnapshot = await getDocs(q);
    
    tbody.innerHTML = '';
    querySnapshot.forEach((doc) => {
        const data = doc.data();
        const date = new Date(data.timestamp).toLocaleDateString();
        tbody.innerHTML += `
            <tr class="order-row">
                <td>${date}</td>
                <td class="search-target">${data.name}</td>
                <td class="search-target">${data.wa}</td>
                <td>${data.pkg}</td>
                <td>
                    <a href="${data.posterUrl}" target="_blank" class="btn btn-outline" style="padding: 5px 10px; font-size:12px;">Poster</a>
                    <a href="${data.paymentUrl}" target="_blank" class="btn btn-outline" style="padding: 5px 10px; font-size:12px;">Payment</a>
                </td>
            </tr>
        `;
    });
}

window.filterOrders = function() {
    const input = document.getElementById("searchOrders").value.toLowerCase();
    const rows = document.querySelectorAll(".order-row");
    
    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(input) ? "" : "none";
    });
}