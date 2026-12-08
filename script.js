"use strict";

(function () {
    const USERS_KEY = "titanFitnessUsers";
    const MEMBERSHIPS_KEY = "titanFitnessMemberships";
    const CURRENT_USER_KEY = "titanCurrentUserEmail";
    const ACTIVE_MEMBER_KEY = "titanActiveMemberEmail";
    const THEME_KEY = "titanFitnessTheme";
    const MEMBERSHIP_PLANS = {
        Basic: { monthlyPrice: 999, benefits: ["Gym Access", "Cardio"] },
        Standard: { monthlyPrice: 1499, benefits: ["Gym Access", "Cardio", "Personal Training"] },
        Premium: { monthlyPrice: 2499, benefits: ["Gym Access", "Cardio", "Personal Training", "Diet Guidance"] }
    };

    function showMessage(container, text, type) {
        let message = container.querySelector(".js-message");
        if (!message) {
            message = document.createElement("div");
            message.className = "js-message";
            message.setAttribute("role", "status");
            container.appendChild(message);
        }
        message.className = "js-message is-" + type;
        message.textContent = text;
    }

    function redirectToHome(status) {
        window.location.href = "index.html?welcome=" + status;
    }

    function showHomeWelcome() {
        const status = new URLSearchParams(window.location.search).get("welcome");
        const hero = document.querySelector(".hero");
        if (!hero) {
            return;
        }
        if (status === "login") {
            showMessage(hero, "Login successful! Welcome to Titan Fitness Club.", "success");
        } else if (status === "registration") {
            let user;
            try {
                user = getCurrentUser();
            } catch (error) {
                showMessage(hero, "Registration successful! Welcome to Titan Fitness Club.", "success");
                return;
            }
            showMessage(
                hero,
                user && user.membership
                    ? "Registration successful! Your " + user.membership + " membership is active."
                    : "Registration successful! Welcome to Titan Fitness Club.",
                "success"
            );
        } else if (status === "logout") {
            showMessage(hero, "You have been logged out.", "info");
        }
    }

    function readUsers() {
        const savedUsers = localStorage.getItem(USERS_KEY);
        if (!savedUsers) {
            return [];
        }

        const users = JSON.parse(savedUsers);
        if (!Array.isArray(users)) {
            throw new Error("Saved account data is invalid. Clear this site's saved data and try again.");
        }
        return users;
    }

    function saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function readMemberships() {
        const savedMemberships = localStorage.getItem(MEMBERSHIPS_KEY);
        if (!savedMemberships) {
            return [];
        }
        const memberships = JSON.parse(savedMemberships);
        if (!Array.isArray(memberships)) {
            throw new Error("Saved membership data is invalid. Clear this site's saved data and try again.");
        }
        return memberships;
    }

    function saveMemberships(memberships) {
        localStorage.setItem(MEMBERSHIPS_KEY, JSON.stringify(memberships));
    }

    function getActiveMembership() {
        const user = getCurrentUser();
        const email = user ? user.email : localStorage.getItem(ACTIVE_MEMBER_KEY);
        if (!email) {
            return null;
        }

        const memberships = readMemberships();
        const membership = memberships.find(function (item) {
            return item.email === email;
        });
        if (membership) {
            return membership;
        }
        if (user && MEMBERSHIP_PLANS[user.membership]) {
            return {
                email: user.email,
                plan: user.membership,
                startDate: user.membershipStartedAt || ""
            };
        }
        return null;
    }

    function getCurrentUser() {
        const email = localStorage.getItem(CURRENT_USER_KEY);
        if (!email) {
            return null;
        }
        const user = readUsers().find(function (savedUser) {
            return savedUser.email === email;
        });
        if (!user) {
            localStorage.removeItem(CURRENT_USER_KEY);
            return null;
        }
        return user;
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function isValidPhone(phone) {
        const digits = phone.replace(/\D/g, "");
        return /^\+?[0-9\s().-]{7,20}$/.test(phone) && digits.length >= 7 && digits.length <= 15;
    }

    function isValidPassword(password) {
        return password.length >= 8 && /[a-z]/i.test(password) && /\d/.test(password);
    }

    function addPasswordToggles() {
        document.querySelectorAll('input[type="password"]').forEach(function (input) {
            if (input.nextElementSibling && input.nextElementSibling.classList.contains("password-toggle")) {
                return;
            }
            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "password-toggle";
            toggle.textContent = "Show password";
            toggle.setAttribute("aria-controls", input.id);
            toggle.setAttribute("aria-pressed", "false");
            toggle.addEventListener("click", function () {
                const isVisible = input.type === "text";
                input.type = isVisible ? "password" : "text";
                toggle.textContent = isVisible ? "Show password" : "Hide password";
                toggle.setAttribute("aria-pressed", String(!isVisible));
            });
            input.insertAdjacentElement("afterend", toggle);
        });
    }

    function setupThemeToggle(navbar) {
        const savedTheme = localStorage.getItem(THEME_KEY);
        const activeTheme = savedTheme === "light" ? "light" : "dark";
        const controls = document.createElement("div");
        controls.className = "theme-toggle";
        controls.setAttribute("role", "group");
        controls.setAttribute("aria-label", "Choose color theme");

        ["dark", "light"].forEach(function (theme) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = theme === "dark" ? "Dark mode" : "Light mode";
            button.setAttribute("aria-label", "Switch to " + theme + " mode");
            button.setAttribute("aria-pressed", String(theme === activeTheme));
            button.classList.toggle("is-active", theme === activeTheme);
            button.addEventListener("click", function () {
                document.documentElement.dataset.theme = theme;
                localStorage.setItem(THEME_KEY, theme);
                controls.querySelectorAll("button").forEach(function (item) {
                    const isActive = item === button;
                    item.classList.toggle("is-active", isActive);
                    item.setAttribute("aria-pressed", String(isActive));
                });
            });
            controls.appendChild(button);
        });

        document.documentElement.dataset.theme = activeTheme;
        navbar.appendChild(controls);
    }

    function setupPageSearch(navbar) {
        const form = document.createElement("form");
        form.className = "site-search";
        form.setAttribute("role", "search");

        const input = document.createElement("input");
        input.type = "search";
        input.placeholder = "Search pages";
        input.setAttribute("aria-label", "Search pages");
        input.required = true;

        const button = document.createElement("button");
        button.type = "submit";
        button.textContent = "Search";

        const status = document.createElement("span");
        status.className = "visually-hidden";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");

        form.appendChild(input);
        form.appendChild(button);
        form.appendChild(status);
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const query = input.value.trim().toLowerCase();
            const pageRoutes = {
                "home": "index.html",
                "home page": "index.html",
                "homepage": "index.html",
                "index": "index.html",
                "about": "about.html",
                "trainers": "trainers.html",
                "membership": "membership.html",
                "facilities": "facilities.html",
                "contact": "contact.html",
                "login": "login.html",
                "register": "register.html",
                "join": "join.html",
                "account": "account.html"
            };

            if (pageRoutes[query]) {
                window.location.href = pageRoutes[query];
                return;
            }

            const content = document.querySelector("main");
            if (!query || !content) {
                return;
            }

            const matches = [];
            const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
            let textNode;
            while ((textNode = walker.nextNode())) {
                const text = textNode.textContent.toLowerCase();
                let position = text.indexOf(query);
                while (position !== -1) {
                    const range = document.createRange();
                    range.setStart(textNode, position);
                    range.setEnd(textNode, position + query.length);
                    matches.push(range);
                    position = text.indexOf(query, position + query.length);
                }
            }

            if (matches.length === 0) {
                status.textContent = "No matches found on this page.";
                return;
            }

            const activeIndex = input.dataset.query === query
                ? (Number(input.dataset.matchIndex) + 1) % matches.length
                : 0;
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(matches[activeIndex]);
            matches[activeIndex].startContainer.parentElement.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
            input.dataset.query = query;
            input.dataset.matchIndex = String(activeIndex);
            status.textContent = "Match " + (activeIndex + 1) + " of " + matches.length + ".";
        });

        navbar.appendChild(form);
    }

    function setupNavigation() {
        const navbar = document.querySelector(".navbar");
        const links = document.querySelector(".nav-links");
        if (!navbar || !links) {
            return;
        }

        setupThemeToggle(navbar);
        setupPageSearch(navbar);

        const menuButton = document.createElement("button");
        menuButton.type = "button";
        menuButton.className = "mobile-menu-toggle";
        menuButton.textContent = "Menu";
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-controls", "site-navigation");
        links.id = "site-navigation";
        navbar.insertBefore(menuButton, links);
        menuButton.addEventListener("click", function () {
            const isOpen = links.classList.toggle("is-open");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });

        const currentPage = window.location.pathname.split("/").pop() || "index.html";
        links.querySelectorAll("a[href]").forEach(function (link) {
            const target = new URL(link.href, window.location.href);
            if (target.pathname.split("/").pop() === currentPage && !target.hash) {
                links.querySelectorAll("a").forEach(function (item) {
                    item.classList.remove("active");
                });
                link.classList.add("active");
            }

            link.addEventListener("click", function (event) {
                if (target.pathname === window.location.pathname && target.hash) {
                    const section = document.querySelector(target.hash);
                    if (section) {
                        event.preventDefault();
                        section.scrollIntoView({ behavior: "smooth" });
                    }
                }
                links.classList.remove("is-open");
                menuButton.setAttribute("aria-expanded", "false");
            });
        });

        document.querySelectorAll('a[href^="#"]').forEach(function (link) {
            link.addEventListener("click", function (event) {
                const selector = link.getAttribute("href");
                if (selector && selector.length > 1) {
                    const section = document.querySelector(selector);
                    if (section) {
                        event.preventDefault();
                        section.scrollIntoView({ behavior: "smooth" });
                    }
                }
            });
        });

        const topButton = document.createElement("button");
        topButton.type = "button";
        topButton.className = "scroll-top";
        topButton.textContent = "↑";
        topButton.setAttribute("aria-label", "Scroll to top");
        topButton.hidden = true;
        document.body.appendChild(topButton);
        topButton.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
        window.addEventListener("scroll", function () {
            topButton.hidden = window.scrollY < 300;
        });

        let currentUser;
        try {
            currentUser = getCurrentUser();
        } catch (error) {
            showMessage(navbar, error.message || "Account information could not be loaded.", "error");
            return;
        }
        if (currentUser) {
            document.querySelectorAll('main a[href="register.html"]').forEach(function (link) {
                link.href = "membership.html";
            });
            links.querySelectorAll('a[href="login.html"], a[href="register.html"]').forEach(function (link) {
                link.hidden = true;
            });

            const accountLink = document.createElement("a");
            accountLink.href = "account.html";
            accountLink.className = "js-account-link";
            accountLink.classList.toggle("active", currentPage === "account.html");
            accountLink.textContent = currentUser.membership
                ? "My Plan: " + currentUser.membership
                : "My Membership";
            links.appendChild(accountLink);

            const logoutLink = document.createElement("a");
            logoutLink.href = "#";
            logoutLink.textContent = "Logout";
            logoutLink.addEventListener("click", function (event) {
                event.preventDefault();
                try {
                    localStorage.removeItem(CURRENT_USER_KEY);
                    window.location.href = "index.html?welcome=logout";
                } catch (error) {
                    showMessage(navbar, "You could not be logged out because browser storage is unavailable.", "error");
                }
            });
            links.appendChild(logoutLink);
        } else {
            const accountLink = document.createElement("a");
            accountLink.href = "account.html";
            accountLink.className = "js-account-link";
            accountLink.classList.toggle("active", currentPage === "account.html");
            accountLink.textContent = "Account";
            links.appendChild(accountLink);
        }
    }

    function setupRegistration() {
        const form = document.querySelector(".register-card form");
        if (!form) {
            return;
        }
        form.noValidate = true;
        try {
            if (getCurrentUser()) {
                redirectToHome("login");
                return;
            }
        } catch (error) {
            showMessage(form, error.message || "Account information could not be loaded.", "error");
        }

        const selectedPlan = new URLSearchParams(window.location.search).get("plan") || "";
        if (selectedPlan) {
            showMessage(form, "Selected membership: " + selectedPlan + ". Complete registration to continue.", "info");
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const name = document.getElementById("full-name").value.trim();
            const email = document.getElementById("email").value.trim().toLowerCase();
            const phone = document.getElementById("phone").value.trim();
            const password = document.getElementById("password").value;
            const confirmation = document.getElementById("confirm-password").value;

            if (name.length < 2) {
                showMessage(form, "Please enter your full name (at least 2 characters).", "error");
                return;
            }
            if (!isValidEmail(email)) {
                showMessage(form, "Please enter a valid email address.", "error");
                return;
            }
            if (!isValidPhone(phone)) {
                showMessage(form, "Please enter a valid phone number with 7 to 15 digits.", "error");
                return;
            }
            if (!isValidPassword(password)) {
                showMessage(form, "Password must be at least 8 characters and include a letter and a number.", "error");
                return;
            }
            if (password !== confirmation) {
                showMessage(form, "The passwords do not match.", "error");
                return;
            }

            try {
                const users = readUsers();
                if (users.some(function (user) { return user.email === email; })) {
                    showMessage(form, "An account with this email already exists. Please log in instead.", "error");
                    return;
                }
                users.push({
                    name: name,
                    email: email,
                    phone: phone,
                    password: password,
                    membership: "",
                    membershipStartedAt: ""
                });
                saveUsers(users);
                localStorage.setItem(CURRENT_USER_KEY, email);
                localStorage.setItem(ACTIVE_MEMBER_KEY, email);
                if (selectedPlan) {
                    window.location.href = "join.html?plan=" + encodeURIComponent(selectedPlan);
                } else {
                    redirectToHome("registration");
                }
            } catch (error) {
                showMessage(form, error.message || "Registration could not be saved in this browser.", "error");
            }
        });
    }

    function setupLogin() {
        const form = document.querySelector(".form-page .form-card form");
        if (!form || document.querySelector(".register-card")) {
            return;
        }
        form.noValidate = true;
        try {
            if (getCurrentUser()) {
                redirectToHome("login");
                return;
            }
        } catch (error) {
            showMessage(form, error.message || "Account information could not be loaded.", "error");
        }
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const email = document.getElementById("email").value.trim().toLowerCase();
            const password = document.getElementById("password").value;
            if (!isValidEmail(email) || !password) {
                showMessage(form, "Enter a valid email address and your password.", "error");
                return;
            }
            try {
                const users = readUsers();
                const user = users.find(function (savedUser) {
                    return savedUser.email === email && savedUser.password === password;
                });
                if (!user) {
                    showMessage(form, "We couldn't find an account with those details. Check your email and password or register.", "error");
                    return;
                }
                const savedMembership = readMemberships().find(function (membership) {
                    return membership.email === email;
                });
                if (savedMembership) {
                    user.membership = savedMembership.plan;
                    user.membershipDetails = savedMembership;
                    user.membershipStartedAt = new Date(savedMembership.startDate + "T12:00:00").toISOString();
                    saveUsers(users);
                }
                localStorage.setItem(CURRENT_USER_KEY, email);
                localStorage.setItem(ACTIVE_MEMBER_KEY, email);
                const selectedPlan = new URLSearchParams(window.location.search).get("plan");
                if (selectedPlan) {
                    window.location.href = "join.html?plan=" + encodeURIComponent(selectedPlan);
                } else {
                    redirectToHome("login");
                }
            } catch (error) {
                showMessage(form, error.message || "Login could not be completed.", "error");
            }
        });
    }

    function setupForgotPassword() {
        const link = document.querySelector('.form-page .form-link a[href="#"]');
        if (!link || document.querySelector(".register-card")) {
            return;
        }
        link.addEventListener("click", function (event) {
            event.preventDefault();
            let form = document.getElementById("forgot-password-form");
            if (form) {
                form.hidden = !form.hidden;
                return;
            }

            form = document.createElement("form");
            form.id = "forgot-password-form";
            form.className = "forgot-password-form";
            form.noValidate = true;
            form.innerHTML =
                '<label for="reset-email">Account email</label>' +
                '<input id="reset-email" type="email" autocomplete="email" required>' +
                '<label for="reset-password">New password</label>' +
                '<input id="reset-password" type="password" autocomplete="new-password" required>' +
                '<label for="reset-confirm-password">Confirm new password</label>' +
                '<input id="reset-confirm-password" type="password" autocomplete="new-password" required>' +
                '<button class="button full-width" type="submit">Reset Password</button>';
            link.closest(".form-link").insertAdjacentElement("afterend", form);
            addPasswordToggles();
            form.addEventListener("submit", function (submitEvent) {
                submitEvent.preventDefault();
                const email = document.getElementById("reset-email").value.trim().toLowerCase();
                const password = document.getElementById("reset-password").value;
                const confirmation = document.getElementById("reset-confirm-password").value;
                if (!isValidEmail(email)) {
                    showMessage(form, "Please enter a valid email address.", "error");
                    return;
                }
                if (!isValidPassword(password)) {
                    showMessage(form, "Password must be at least 8 characters and include a letter and a number.", "error");
                    return;
                }
                if (password !== confirmation) {
                    showMessage(form, "The passwords do not match.", "error");
                    return;
                }
                try {
                    const users = readUsers();
                    const user = users.find(function (savedUser) { return savedUser.email === email; });
                    if (!user) {
                        showMessage(form, "No demo account was found with that email address.", "error");
                        return;
                    }
                    user.password = password;
                    saveUsers(users);
                    showMessage(form, "Password reset successfully for this demo account. You can now log in.", "success");
                    form.reset();
                } catch (error) {
                    showMessage(form, error.message || "Password could not be reset.", "error");
                }
            });
        });
    }

    function setupContactForm() {
        const form = document.querySelector(".contact-layout form");
        if (!form) {
            return;
        }
        form.noValidate = true;
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const name = document.getElementById("name").value.trim();
            const email = document.getElementById("email").value.trim();
            const phone = document.getElementById("phone").value.trim();
            const message = document.getElementById("message").value.trim();
            if (name.length < 2) {
                showMessage(form, "Please enter your name (at least 2 characters).", "error");
                return;
            }
            if (!isValidEmail(email)) {
                showMessage(form, "Please enter a valid email address.", "error");
                return;
            }
            if (!isValidPhone(phone)) {
                showMessage(form, "Please enter a valid phone number with 7 to 15 digits.", "error");
                return;
            }
            if (!message) {
                showMessage(form, "Please enter a message before submitting.", "error");
                return;
            }
            showMessage(form, "Thank you, " + name + "! Your message has been submitted successfully. We will get back to you soon.", "success");
            form.reset();
        });
    }

    function setupMembershipPlans() {
        const cards = Array.from(document.querySelectorAll(".plan-card"));
        if (!cards.length) {
            return;
        }

        let activeMembership;
        try {
            activeMembership = getActiveMembership();
        } catch (error) {
            showMessage(cards[0].parentElement, error.message || "Account information could not be loaded.", "error");
            return;
        }

        const grid = cards[0].parentElement;
        const status = document.createElement("div");
        status.className = "js-message is-info";
        status.setAttribute("role", "status");
        grid.parentElement.insertBefore(status, grid);

        const activationPlan = new URLSearchParams(window.location.search).get("activated");
        const confirmation = MEMBERSHIP_PLANS[activationPlan];
        if (confirmation) {
            status.className = "js-message is-success";
            status.textContent = "Congratulations! Your " + activationPlan + " Membership is Successfully Activated.";
        } else if (activeMembership) {
            status.textContent = "Your " + activeMembership.plan + " membership is active.";
        } else {
            status.remove();
        }

        function updateMembershipStatus() {
            const hasActivePlan = Boolean(activeMembership);
            cards.forEach(function (card) {
                const button = card.querySelector(".button");
                const heading = card.querySelector("h2");
                const isCurrent = activeMembership && activeMembership.plan === heading.textContent.trim();
                if (hasActivePlan) {
                    card.classList.remove("featured");
                }
                card.classList.toggle("active-plan", Boolean(isCurrent));
                button.textContent = isCurrent ? "Current Plan" : "Join Now";
                button.setAttribute("aria-current", isCurrent ? "true" : "false");
            });
        }
        updateMembershipStatus();

        cards.forEach(function (card) {
            const button = card.querySelector(".button");
            const heading = card.querySelector("h2");
            if (!button || !heading) {
                return;
            }
            button.addEventListener("click", function (event) {
                event.preventDefault();
                window.location.href = "join.html?plan=" + encodeURIComponent(heading.textContent.trim());
            });
        });
    }

    function setupJoinPage() {
        const form = document.getElementById("membership-join-form");
        if (!form) {
            return;
        }
        form.noValidate = true;

        let user;
        let previousMembership;
        try {
            user = getCurrentUser();
            previousMembership = getActiveMembership();
        } catch (error) {
            showMessage(form, error.message || "Your account or selected plan could not be loaded.", "error");
            return;
        }

        const planSelect = document.getElementById("join-plan");
        const requestedPlan = new URLSearchParams(window.location.search).get("plan");
        const selectedPlan = MEMBERSHIP_PLANS[requestedPlan]
            ? requestedPlan
            : previousMembership && MEMBERSHIP_PLANS[previousMembership.plan]
                ? previousMembership.plan
                : "Basic";
        planSelect.value = selectedPlan;

        const durationSelect = document.getElementById("join-duration");
        const monthlyPrice = document.getElementById("join-monthly-price");
        const totalAmount = document.getElementById("join-total-amount");
        const benefitsList = document.getElementById("join-plan-benefits");
        function updatePlanDetails() {
            const planName = planSelect.value;
            const plan = MEMBERSHIP_PLANS[planName];
            document.getElementById("join-plan-name").textContent = planName + " Membership";
            monthlyPrice.textContent = "₹" + plan.monthlyPrice;
            totalAmount.textContent = "₹" +
                (plan.monthlyPrice * Number(durationSelect.value)).toLocaleString("en-IN");
            while (benefitsList.firstChild) {
                benefitsList.removeChild(benefitsList.firstChild);
            }
            plan.benefits.forEach(function (benefit) {
                const item = document.createElement("li");
                item.textContent = benefit;
                benefitsList.appendChild(item);
            });
        }
        planSelect.addEventListener("change", updatePlanDetails);
        durationSelect.addEventListener("change", updatePlanDetails);
        updatePlanDetails();

        const today = new Date();
        const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10);
        const existingDetails = previousMembership || {};
        document.getElementById("join-name").value = user ? user.name : (existingDetails.name || "");
        document.getElementById("join-email").value = user ? user.email : (existingDetails.email || "");
        document.getElementById("join-phone").value = user ? user.phone : (existingDetails.phone || "");
        document.getElementById("join-age").value = existingDetails.age || "";
        document.getElementById("join-gender").value = existingDetails.gender || "";
        durationSelect.value = String(existingDetails.durationMonths || 1);
        document.getElementById("join-start-date").value = localToday;
        document.getElementById("join-goal").value = existingDetails.fitnessGoal || "";
        document.getElementById("join-address").value = existingDetails.address || "";
        document.getElementById("join-emergency-phone").value = existingDetails.emergencyPhone || "";
        document.getElementById("join-health").value = existingDetails.healthInformation || "";
        updatePlanDetails();

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const name = document.getElementById("join-name").value.trim();
            const email = document.getElementById("join-email").value.trim().toLowerCase();
            const phone = document.getElementById("join-phone").value.trim();
            const age = Number(document.getElementById("join-age").value);
            const gender = document.getElementById("join-gender").value;
            const planName = planSelect.value;
            const durationMonths = Number(durationSelect.value);
            const startDate = document.getElementById("join-start-date").value;
            const fitnessGoal = document.getElementById("join-goal").value;
            const address = document.getElementById("join-address").value.trim();
            const emergencyPhone = document.getElementById("join-emergency-phone").value.trim();
            const healthInformation = document.getElementById("join-health").value.trim();

            if (name.length < 2) {
                showMessage(form, "Please enter your full name (at least 2 characters).", "error");
                return;
            }
            if (!isValidEmail(email)) {
                showMessage(form, "Please enter a valid email address.", "error");
                return;
            }
            if (!isValidPhone(phone)) {
                showMessage(form, "Please enter a valid phone number with 7 to 15 digits.", "error");
                return;
            }
            if (!Number.isInteger(age) || age < 1 || age > 120) {
                showMessage(form, "Please enter a valid age between 1 and 120.", "error");
                return;
            }
            if (!["Male", "Female", "Other"].includes(gender)) {
                showMessage(form, "Please select your gender.", "error");
                return;
            }
            if (!MEMBERSHIP_PLANS[planName]) {
                showMessage(form, "Please select a valid membership plan.", "error");
                return;
            }
            if (![1, 3, 6, 12].includes(durationMonths)) {
                showMessage(form, "Please select a valid membership duration.", "error");
                return;
            }
            if (!startDate || Number.isNaN(new Date(startDate).getTime())) {
                showMessage(form, "Please select a valid membership start date.", "error");
                return;
            }
            if (!["Weight Loss", "Muscle Gain", "Fitness", "Bodybuilding"].includes(fitnessGoal)) {
                showMessage(form, "Please select your fitness goal.", "error");
                return;
            }
            if (!address) {
                showMessage(form, "Please enter your address.", "error");
                return;
            }
            if (!isValidPhone(emergencyPhone)) {
                showMessage(form, "Please enter a valid emergency contact number.", "error");
                return;
            }

            try {
                let users = [];
                let savedUser = null;
                if (user) {
                    users = readUsers();
                    savedUser = users.find(function (account) {
                        return account.email === user.email;
                    });
                    if (!savedUser) {
                        throw new Error("Your account could not be found. Please log in again.");
                    }
                    if (users.some(function (account) {
                        return account.email === email && account.email !== user.email;
                    })) {
                        showMessage(form, "Another account already uses this email address.", "error");
                        return;
                    }
                }

                const plan = MEMBERSHIP_PLANS[planName];
                const membership = {
                    name: name,
                    email: email,
                    phone: phone,
                    age: age,
                    gender: gender,
                    plan: planName,
                    monthlyPrice: plan.monthlyPrice,
                    durationMonths: durationMonths,
                    totalAmount: plan.monthlyPrice * durationMonths,
                    startDate: startDate,
                    fitnessGoal: fitnessGoal,
                    address: address,
                    emergencyPhone: emergencyPhone,
                    healthInformation: healthInformation,
                    status: "Active",
                    submittedAt: new Date().toISOString()
                };
                const memberships = readMemberships();
                const membershipIndex = memberships.findIndex(function (item) {
                    return item.email === email;
                });
                if (membershipIndex === -1) {
                    memberships.push(membership);
                } else {
                    memberships[membershipIndex] = membership;
                }
                saveMemberships(memberships);

                if (savedUser) {
                    savedUser.name = name;
                    savedUser.email = email;
                    savedUser.phone = phone;
                    savedUser.membership = planName;
                    savedUser.membershipStartedAt = new Date(startDate + "T12:00:00").toISOString();
                    savedUser.membershipDetails = membership;
                    saveUsers(users);
                    localStorage.setItem(CURRENT_USER_KEY, email);
                }
                localStorage.setItem(ACTIVE_MEMBER_KEY, email);
                window.location.href = "membership.html?activated=" + encodeURIComponent(planName);
            } catch (error) {
                showMessage(form, error.message || "Your membership could not be submitted.", "error");
            }
        });
    }

    function setupAccountPage() {
        const page = document.querySelector(".member-account");
        if (!page) {
            return;
        }

        let user;
        try {
            user = getCurrentUser();
        } catch (error) {
            showMessage(page, error.message || "Account information could not be loaded.", "error");
            return;
        }
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        const plans = {
            Basic: {
                price: "₹999/month",
                benefits: "Gym access and cardio."
            },
            Standard: {
                price: "₹1499/month",
                benefits: "Gym access, cardio, and personal training."
            },
            Premium: {
                price: "₹2499/month",
                benefits: "Gym access, cardio, personal training, and diet guidance."
            }
        };
        const plan = plans[user.membership];
        document.getElementById("member-welcome").textContent = "Welcome, " + user.name + ". Here are your membership details.";
        document.getElementById("member-name").textContent = user.name;
        document.getElementById("member-email").textContent = user.email;
        document.getElementById("member-phone").textContent = user.phone;
        document.getElementById("member-plan").textContent = plan ? user.membership : "No active membership";
        document.getElementById("member-price").textContent = plan ? plan.price : "Choose a plan to get started";
        document.getElementById("member-status").textContent = plan ? "Active" : "Not active";
        document.getElementById("member-benefits").textContent = plan
            ? plan.benefits
            : "Select a membership plan to see its benefits.";

        const startDate = user.membershipStartedAt ? new Date(user.membershipStartedAt) : null;
        document.getElementById("member-start-date").textContent = startDate && !Number.isNaN(startDate.getTime())
            ? startDate.toLocaleDateString()
            : "Not available";
    }

    function setupTrainerProfiles() {
        document.querySelectorAll(".trainer-card").forEach(function (card) {
            const content = card.querySelector(".card-content");
            const name = content && content.querySelector("h2");
            const specialty = content && content.querySelector(".accent-text");
            const experience = content && content.querySelector("p:not(.accent-text)");
            if (!content || !name || !specialty || !experience) {
                return;
            }

            const button = document.createElement("button");
            button.type = "button";
            button.className = "button trainer-profile-toggle";
            button.textContent = "View Profile";
            const details = document.createElement("div");
            details.className = "trainer-profile-details";
            details.hidden = true;
            details.textContent = name.textContent.trim() + " specializes in " +
                specialty.textContent.trim().toLowerCase() + " and has " +
                experience.textContent.replace("Experience:", "").trim() + " of experience.";
            button.addEventListener("click", function () {
                details.hidden = !details.hidden;
                button.textContent = details.hidden ? "View Profile" : "Hide Profile";
                button.setAttribute("aria-expanded", String(!details.hidden));
            });
            button.setAttribute("aria-expanded", "false");
            content.appendChild(button);
            content.appendChild(details);
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        showHomeWelcome();
        setupNavigation();
        addPasswordToggles();
        setupRegistration();
        setupLogin();
        setupForgotPassword();
        setupContactForm();
        setupMembershipPlans();
        setupJoinPage();
        setupAccountPage();
        setupTrainerProfiles();
    });
})();
