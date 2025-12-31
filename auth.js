document.addEventListener("DOMContentLoaded", () => {
    
    // --- HANDLE REGISTER ---
    const regForm = document.getElementById("register-form");
    if (regForm) {
        regForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = regForm.querySelector("button");
            const inputs = regForm.querySelectorAll("input");
            const msgBox = document.getElementById("msg-box");
            
            const username = inputs[0].value;
            const password = inputs[1].value;

            btn.disabled = true;
            btn.innerText = "Memproses...";

            try {
                const res = await fetch("register.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();
                
                msgBox.classList.remove("hidden");
                msgBox.innerText = data.message;
                
                if (data.status === "success") {
                    msgBox.className = "mt-4 p-3 bg-green-500/20 text-green-400 rounded text-center text-sm border border-green-500";
                    setTimeout(() => window.location.href = "login.html", 1500);
                } else {
                    msgBox.className = "mt-4 p-3 bg-red-500/20 text-red-400 rounded text-center text-sm border border-red-500";
                    btn.disabled = false;
                    btn.innerText = "Daftar Sekarang";
                }
            } catch (err) {
                console.error(err);
                msgBox.innerText = "Terjadi kesalahan server.";
                msgBox.className = "mt-4 p-3 bg-red-500/20 text-red-400 rounded text-center text-sm border border-red-500";
                msgBox.classList.remove("hidden");
                btn.disabled = false;
                btn.innerText = "Coba Lagi";
            }
        });
    }

    // --- HANDLE LOGIN ---
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector("button");
            const inputs = loginForm.querySelectorAll("input");
            const msgBox = document.getElementById("msg-box");
            
            const username = inputs[0].value;
            const password = inputs[1].value;

            btn.disabled = true;
            btn.innerText = "Masuk...";

            try {
                const res = await fetch("login.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();
                
                msgBox.classList.remove("hidden");
                msgBox.innerText = data.message;

                if (data.status === "success") {
                    msgBox.className = "mt-4 p-3 bg-green-500/20 text-green-400 rounded text-center text-sm border border-green-500";
                    // REDIRECT KE UTAMA
                    setTimeout(() => window.location.href = data.redirect, 1000);
                } else {
                    msgBox.className = "mt-4 p-3 bg-red-500/20 text-red-400 rounded text-center text-sm border border-red-500";
                    btn.disabled = false;
                    btn.innerText = "Masuk";
                }
            } catch (err) {
                console.error(err);
                msgBox.innerText = "Error Koneksi / Server";
                msgBox.className = "mt-4 p-3 bg-red-500/20 text-red-400 rounded text-center text-sm border border-red-500";
                msgBox.classList.remove("hidden");
                btn.disabled = false;
                btn.innerText = "Error Koneksi";
            }
        });
    }
});