// --- CONFIGURATION ---
const KEY_USERS = 'ecp_users';
const KEY_VOTES = 'ecp_votes';
const KEY_CANDIDATES = 'ecp_candidates';
const KEY_ADMIN_SESSION = 'ecp_admin_logged_in';

const ADMINS = [
    { id: "K253081", pass: "Miss Tehreem" },
    { id: "K253043", pass: "Miss Tehreem" }
];

const DEFAULT_CANDIDATES = [
    { id: 'pti', name: 'Imran Khan', party: 'PTI', img: 'imrankhan.jpeg' },
    { id: 'jui', name: 'Fazul ur Rehman', party: 'JUI-F', img: 'fazulrehman.jpeg' },
    { id: 'ppp', name: 'Bilawal Bhutto', party: 'PPP', img: 'bilawalbhutto.jpeg' },
    { id: 'pmln', name: 'Nawaz Sharif', party: 'PML-N', img: 'nawazsharif.jpeg' }
];

// --- GLOBAL FUNCTIONS (Available to all buttons) ---

// 1. Get Candidate Data (or load default)
function getCandidates() {
    const stored = localStorage.getItem(KEY_CANDIDATES);
    if (stored) return JSON.parse(stored);
    localStorage.setItem(KEY_CANDIDATES, JSON.stringify(DEFAULT_CANDIDATES));
    return DEFAULT_CANDIDATES;
}

// 2. Toggle Password Visibility
function togglePass(fieldId) {
    const input = document.getElementById(fieldId);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

// 3. Admin Security Check (redirects if not logged in)
function checkAdminAccess() {
    if (!sessionStorage.getItem(KEY_ADMIN_SESSION)) {
        alert("Access Denied: Admin Login Required.");
        window.location.href = 'index.html';
    }
}

// 4. Index Page: Show Admin Login Modal
function requestAdminAccess(destination) {
    const home = document.getElementById('homeScreen');
    const adminModal = document.getElementById('adminLoginScreen');
    const actionText = document.getElementById('adminActionText');

    if(home && adminModal) {
        home.classList.add('hidden');
        adminModal.classList.remove('hidden');
        // Store where to go after login
        adminModal.dataset.dest = destination;
        
        if (destination === 'reset') {
            actionText.innerText = "Login to Reset System";
        } else {
            actionText.innerText = "Admin Login";
        }
    } else {
        console.error("Admin elements not found!");
    }
}

// 5. Index Page: Show Voter Login Modal
function showVoterLogin() {
    document.getElementById('homeScreen').classList.add('hidden');
    document.getElementById('voterLoginScreen').classList.remove('hidden');
}

// 6. Index Page: Render the Ballot (After voter login)
function renderBallot() {
    const list = document.getElementById('candidatesList');
    list.innerHTML = '';
    
    getCandidates().forEach(cand => {
        const item = document.createElement('div');
        item.className = 'ballot-item';
        item.onclick = function() {
            document.getElementById('radio_' + cand.id).checked = true;
        };
        
        item.innerHTML = `
            <div class="candidate-info">
                <img src="${cand.img}" class="candidate-img" onerror="this.src='images.png'">
                <div class="candidate-details">
                    <span class="candidate-name">${cand.name}</span>
                    <span class="candidate-party">${cand.party}</span>
                </div>
            </div>
            <input type="radio" name="vote" id="radio_${cand.id}" value="${cand.name}" class="vote-checkbox">
        `;
        list.appendChild(item);
    });
    
    document.getElementById('ballotScreen').classList.remove('hidden');
}

// 7. Index Page: Submit Vote
function submitVote() {
    const selected = document.querySelector('input[name="vote"]:checked');
    if (!selected) {
        alert("Please select a candidate.");
        return;
    }

    const cnic = sessionStorage.getItem('current_voter_cnic');
    const users = JSON.parse(localStorage.getItem(KEY_USERS) || "[]");
    const votes = JSON.parse(localStorage.getItem(KEY_VOTES) || "{}");

    // Count Vote
    votes[selected.value] = (votes[selected.value] || 0) + 1;
    
    // Mark User as Voted
    const userIdx = users.findIndex(u => u.cnic === cnic);
    if(userIdx > -1) {
        users[userIdx].hasVoted = true;
    }

    localStorage.setItem(KEY_VOTES, JSON.stringify(votes));
    localStorage.setItem(KEY_USERS, JSON.stringify(users));

    alert("Vote Cast Successfully!");
    window.location.reload();
}

// --- PAGE SPECIFIC INITIALIZATION ---

document.addEventListener('DOMContentLoaded', function() {

    // A. Handle Admin Login Form Submission (Index Page)
    const adminForm = document.getElementById('adminLoginForm');
    if (adminForm) {
        adminForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const id = document.getElementById('adminId').value.trim();
            const pass = document.getElementById('adminPass').value;
            const errorMsg = document.getElementById('adminError');
            const destination = document.getElementById('adminLoginScreen').dataset.dest;

            const valid = ADMINS.find(a => a.id === id && a.pass === pass);

            if (valid) {
                sessionStorage.setItem(KEY_ADMIN_SESSION, 'true');
                if (destination === 'reset') {
                    if(confirm("WARNING: This will delete ALL data. Continue?")) {
                        localStorage.clear();
                        alert("System Reset.");
                        location.reload();
                    } else {
                        location.reload();
                    }
                } else {
                    window.location.href = destination;
                }
            } else {
                errorMsg.style.display = 'block';
                errorMsg.innerText = "Invalid Admin ID or Password";
            }
        });
    }

    // B. Handle Voter Login Form Submission (Index Page)
    const voterForm = document.getElementById('voterLoginForm');
    if (voterForm) {
        voterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const cnic = document.getElementById('voterCnic').value.trim();
            const pass = document.getElementById('voterPass').value;
            const errorMsg = document.getElementById('voterError');

            const users = JSON.parse(localStorage.getItem(KEY_USERS) || "[]");
            const user = users.find(u => u.cnic === cnic && u.password === pass);

            if (!user) {
                errorMsg.innerText = "Invalid CNIC or Password";
                errorMsg.style.display = 'block';
                return;
            }
            if (user.hasVoted) {
                errorMsg.innerText = "You have already voted!";
                errorMsg.style.display = 'block';
                return;
            }

            // Login Success
            sessionStorage.setItem('current_voter_cnic', cnic);
            document.getElementById('voterLoginScreen').classList.add('hidden');
            renderBallot();
        });
    }

    // C. Register Voter Page Logic
    const regForm = document.getElementById('registerForm');
    if (regForm) {
        regForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('regName').value.trim();
            const cnic = document.getElementById('regCnic').value.trim();
            const age = parseInt(document.getElementById('regAge').value);
            const pass = document.getElementById('regPass').value;
            const confirmPass = document.getElementById('regConfirmPass').value;

            if (pass !== confirmPass) { alert("Passwords do not match!"); return; }
            if (age < 18) { alert("Must be 18+ to register."); return; }

            const users = JSON.parse(localStorage.getItem(KEY_USERS) || "[]");
            if (users.find(u => u.cnic === cnic)) { alert("CNIC already registered."); return; }

            users.push({ name, cnic, age, password: pass, hasVoted: false });
            localStorage.setItem(KEY_USERS, JSON.stringify(users));

            alert("Registration Successful!");
            window.location.href = 'index.html';
        });
    }

    // D. Register Candidate Page Logic
    const candForm = document.getElementById('candidateRegForm');
    if (candForm) {
        checkAdminAccess(); // Protect Page
        candForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('candName').value;
            const party = document.getElementById('candParty').value;
            const img = document.getElementById('candImg').value || 'images.png';
            const cnic = document.getElementById('candCnic').value;
            const age = document.getElementById('candAge').value;
            
            const candidates = getCandidates();
            candidates.push({ id: 'cand_' + Date.now(), name, party, img, cnic, age });
            localStorage.setItem(KEY_CANDIDATES, JSON.stringify(candidates));

            if(confirm("Candidate Added! Add another?")) {
                e.target.reset();
            } else {
                window.location.href = 'index.html';
            }
        });
    }

    // E. Results Page Logic
    const resultsList = document.getElementById('resultsList');
    if (resultsList) {
        checkAdminAccess(); // Protect Page
        const votes = JSON.parse(localStorage.getItem(KEY_VOTES) || "{}");
        
        getCandidates().forEach(cand => {
            const count = votes[cand.name] || 0;
            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <div class="candidate-info">
                    <img src="${cand.img}" class="candidate-img" onerror="this.src='images.png'">
                    <div class="candidate-details">
                        <span class="candidate-name">${cand.name}</span>
                        <span class="candidate-party">${cand.party}</span>
                    </div>
                </div>
                <div class="vote-count">${count} Votes</div>
            `;
            resultsList.appendChild(item);
        });
    }
});