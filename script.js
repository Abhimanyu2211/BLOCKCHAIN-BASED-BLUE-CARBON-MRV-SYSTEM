// --- Global Utilities & State ---

// Simple SHA-256 Hash simulation using Web Crypto API
async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Toast Notifications
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- LocalStorage Database Functions ---

const DB = {
    getUsers: () => JSON.parse(localStorage.getItem('mrv_users')) || [],
    saveUsers: (users) => localStorage.setItem('mrv_users', JSON.stringify(users)),
    
    getBlockchain: () => {
        const chain = JSON.parse(localStorage.getItem('mrv_blockchain'));
        if (!chain || chain.length === 0) {
            // Genesis block
            const genesis = [{
                index: 0,
                timestamp: new Date().toISOString(),
                data: "Genesis Block",
                previousHash: "0",
                hash: "0000000000000000000000000000000000000000000000000000000000000000"
            }];
            localStorage.setItem('mrv_blockchain', JSON.stringify(genesis));
            return genesis;
        }
        return chain;
    },
    saveBlockchain: (chain) => localStorage.setItem('mrv_blockchain', JSON.stringify(chain)),

    getTransactions: () => JSON.parse(localStorage.getItem('mrv_transactions')) || [],
    saveTransactions: (txs) => localStorage.setItem('mrv_transactions', JSON.stringify(txs)),
    
    getCurrentUser: () => JSON.parse(localStorage.getItem('mrv_currentUser')),
    setCurrentUser: (user) => localStorage.setItem('mrv_currentUser', JSON.stringify(user)),
    logout: () => localStorage.removeItem('mrv_currentUser')
};

// --- Blockchain Logic ---

async function addBlockToChain(data) {
    const chain = DB.getBlockchain();
    const previousBlock = chain[chain.length - 1];
    const index = previousBlock.index + 1;
    const timestamp = new Date().toISOString();
    const previousHash = previousBlock.hash;
    
    // Create hash based on data, previousHash, and timestamp
    const dataString = JSON.stringify(data);
    const hashInput = `${index}${timestamp}${dataString}${previousHash}`;
    const hash = await sha256(hashInput);

    const newBlock = {
        index,
        timestamp,
        data,
        previousHash,
        hash
    };

    chain.push(newBlock);
    DB.saveBlockchain(chain);
    return newBlock;
}

// --- App Initialization & Routing ---

document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const currentUser = DB.getCurrentUser();

    // Dark mode toggle setup if exists
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.body.getAttribute('data-theme') || 'dark';
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.body.setAttribute('data-theme', newTheme);
            themeToggle.innerHTML = newTheme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        });
    }

    // Auth Protection
    if (path.includes('seller.html') && (!currentUser || currentUser.role !== 'seller')) {
        window.location.href = 'login.html';
        return;
    }
    if (path.includes('buyer.html') && (!currentUser || currentUser.role !== 'buyer')) {
        window.location.href = 'login.html';
        return;
    }

    // Logout handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            DB.logout();
            window.location.href = 'login.html';
        });
    }

    // Page Specific Logic
    if (path.includes('login.html') || path === '/' || path.endsWith('/')) {
        // If on login page but already logged in
        if (currentUser && path.includes('login.html')) {
            window.location.href = currentUser.role === 'seller' ? 'seller.html' : 'buyer.html';
        }
        initLogin();
    }
    
    if (path.includes('seller.html')) {
        initSellerDashboard();
    }

    if (path.includes('buyer.html')) {
        initBuyerDashboard();
    }
});

// --- Page Logics ---

function initLogin() {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;

        if (!email || !password) {
            showToast('Please fill all fields', 'error');
            return;
        }

        // Mock authentication: Auto-register user if they don't exist
        const users = DB.getUsers();
        let user = users.find(u => u.email === email);
        
        if (!user) {
            user = { email, password, role };
            users.push(user);
            DB.saveUsers(users);
        } else if (user.password !== password) {
            showToast('Invalid credentials', 'error');
            return;
        }

        if (user.role !== role) {
            showToast(`User registered as ${user.role}, please select correct role.`, 'error');
            return;
        }

        DB.setCurrentUser(user);
        showToast('Login successful!');
        
        setTimeout(() => {
            window.location.href = user.role === 'seller' ? 'seller.html' : 'buyer.html';
        }, 1000);
    });
}

function initSellerDashboard() {
    const currentUser = DB.getCurrentUser();
    document.getElementById('seller-email').textContent = currentUser.email;
    
    let currentSimulatedData = null;

    // Simulate NDVI
    document.getElementById('btn-simulate-ndvi').addEventListener('click', () => {
        const type = document.getElementById('ecosystem-type').value;
        const location = document.getElementById('location').value;
        const area = document.getElementById('area').value;

        if (!location || !area) {
            showToast('Please fill location and area first', 'error');
            return;
        }

        // Mock random carbon formula based on ecosystem
        const baseMultiplier = type === 'mangrove' ? 1.5 : (type === 'seagrass' ? 1.2 : 0.8);
        const randomFactor = 0.8 + (Math.random() * 0.4); // 0.8 to 1.2
        const carbonTons = (area * baseMultiplier * randomFactor).toFixed(2);

        currentSimulatedData = {
            ecosystem: type,
            location: location,
            area: area,
            carbonTons: parseFloat(carbonTons),
            status: 'unverified',
            sellerId: currentUser.email
        };

        const resultDiv = document.getElementById('simulation-result');
        resultDiv.innerHTML = `
            <div class="glass" style="padding: 16px; margin-top: 16px; border-left: 4px solid var(--primary);">
                <h4>Analysis Results</h4>
                <p><strong>NDVI Index:</strong> ${(0.4 + Math.random()*0.4).toFixed(3)}</p>
                <p><strong>Estimated Carbon:</strong> ${carbonTons} Tons CO₂</p>
                <p><strong>Status:</strong> <span class="badge unverified">Unverified</span></p>
                <div style="margin-top: 16px; display: flex; gap: 10px;">
                    <button class="btn btn-secondary" id="btn-verify">Verify Data</button>
                    <button class="btn btn-primary" id="btn-add-chain" style="display:none;">Add to Blockchain</button>
                </div>
            </div>
        `;

        document.getElementById('btn-verify').addEventListener('click', () => {
            showToast('Data verified successfully using simulated satellite imagery.');
            currentSimulatedData.status = 'verified';
            document.querySelector('.badge.unverified').className = 'badge verified';
            document.querySelector('.badge.verified').textContent = 'Verified';
            document.getElementById('btn-verify').style.display = 'none';
            document.getElementById('btn-add-chain').style.display = 'inline-flex';
        });

        document.getElementById('btn-add-chain').addEventListener('click', async () => {
            currentSimulatedData.status = 'listed';
            currentSimulatedData.price = parseFloat(document.getElementById('price').value) || 10;
            
            const block = await addBlockToChain(currentSimulatedData);
            showToast('Record added to Blockchain securely!');
            document.getElementById('simulation-result').innerHTML = '';
            document.getElementById('ecosystem-form').reset();
            currentSimulatedData = null;
            renderSellerCredits();
        });
    });

    renderSellerCredits();
}

function renderSellerCredits() {
    const chain = DB.getBlockchain();
    const currentUser = DB.getCurrentUser();
    const tbody = document.getElementById('seller-credits-body');
    
    const sellerCredits = chain.filter(b => b.index > 0 && b.data.sellerId === currentUser.email);
    
    document.getElementById('total-credits').textContent = sellerCredits.length;
    document.getElementById('total-carbon').textContent = sellerCredits.reduce((acc, b) => acc + b.data.carbonTons, 0).toFixed(2);

    if (sellerCredits.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No credits generated yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = sellerCredits.map(b => `
        <tr>
            <td><span title="${b.hash}">${b.hash.substring(0, 8)}...</span></td>
            <td>${b.data.ecosystem.charAt(0).toUpperCase() + b.data.ecosystem.slice(1)}</td>
            <td>${b.data.carbonTons} Tons</td>
            <td>$${b.data.price || 10}/ton</td>
            <td><span class="badge ${b.data.status}">${b.data.status}</span></td>
        </tr>
    `).join('');
}

function initBuyerDashboard() {
    const currentUser = DB.getCurrentUser();
    document.getElementById('buyer-email').textContent = currentUser.email;
    
    renderMarketplace();
    renderPurchasedCredits();
}

function renderMarketplace() {
    const chain = DB.getBlockchain();
    const txs = DB.getTransactions();
    const marketplaceGrid = document.getElementById('marketplace-grid');
    
    // Filter out genesis block, only show 'listed' status that haven't been purchased
    const purchasedHashes = txs.map(tx => tx.creditHash);
    const availableCredits = chain.filter(b => 
        b.index > 0 && 
        b.data.status === 'listed' && 
        !purchasedHashes.includes(b.hash)
    );

    if (availableCredits.length === 0) {
        marketplaceGrid.innerHTML = `<p style="grid-column: 1/-1; text-align:center;">No credits available in the marketplace right now.</p>`;
        return;
    }

    marketplaceGrid.innerHTML = availableCredits.map(b => `
        <div class="card glass">
            <div class="card-icon"><i class="fas fa-leaf"></i></div>
            <h3 class="card-title">${b.data.ecosystem.charAt(0).toUpperCase() + b.data.ecosystem.slice(1)} Credit</h3>
            <p style="font-size:0.875rem; color:var(--text-muted);"><i class="fas fa-map-marker-alt"></i> ${b.data.location}</p>
            <div style="margin: 16px 0; border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); padding: 16px 0;">
                <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                    <span>Carbon Saved:</span>
                    <strong>${b.data.carbonTons} Tons CO₂</strong>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                    <span>Price/Ton:</span>
                    <strong>$${b.data.price}</strong>
                </div>
                <div style="display:flex; justify-content:space-between;">
                    <span>Total Value:</span>
                    <strong style="color:var(--success);">$${(b.data.carbonTons * b.data.price).toFixed(2)}</strong>
                </div>
            </div>
            <p style="font-size:0.75rem; color:var(--text-muted); margin-bottom: 16px; word-break: break-all;">
                Hash: ${b.hash.substring(0, 16)}...
            </p>
            <button class="btn btn-primary" style="width:100%;" onclick="buyCredit('${b.hash}')">Buy Credit</button>
        </div>
    `).join('');
}

window.buyCredit = function(hash) {
    const currentUser = DB.getCurrentUser();
    const txs = DB.getTransactions();
    
    txs.push({
        buyerId: currentUser.email,
        creditHash: hash,
        purchaseDate: new Date().toISOString()
    });
    
    DB.saveTransactions(txs);
    
    // In a real blockchain, we'd add a new transaction block. 
    // Here we just update local transaction records for simulation.
    showToast('Credit purchased successfully!');
    
    renderMarketplace();
    renderPurchasedCredits();
};

function renderPurchasedCredits() {
    const chain = DB.getBlockchain();
    const txs = DB.getTransactions();
    const currentUser = DB.getCurrentUser();
    const tbody = document.getElementById('buyer-credits-body');
    
    const myTxs = txs.filter(tx => tx.buyerId === currentUser.email);
    const myCredits = myTxs.map(tx => {
        const block = chain.find(b => b.hash === tx.creditHash);
        return { ...block, purchaseDate: tx.purchaseDate };
    });

    document.getElementById('total-purchased').textContent = myCredits.length;
    document.getElementById('total-carbon-offset').textContent = myCredits.reduce((acc, c) => acc + c.data.carbonTons, 0).toFixed(2);

    if (myCredits.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">You haven't purchased any credits yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = myCredits.map(c => `
        <tr>
            <td><span title="${c.hash}">${c.hash.substring(0, 8)}...</span></td>
            <td>${c.data.ecosystem.charAt(0).toUpperCase() + c.data.ecosystem.slice(1)}</td>
            <td>${c.data.carbonTons} Tons</td>
            <td>${new Date(c.purchaseDate).toLocaleDateString()}</td>
            <td><a href="#" style="color:var(--primary);"><i class="fas fa-certificate"></i> View Cert</a></td>
        </tr>
    `).join('');
}
