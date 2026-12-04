document.documentElement.classList.add("reveal-ready");
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector("[data-menu-toggle]"),
    nav = document.querySelector("#site-navigation");
  if (toggle && nav)
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  if (nav && toggle) {
    const closeMenu = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        closeMenu();
        toggle.focus();
      }
    });
  }
  setUpEnquiryForm();
  // Links to the enquiry form land on it directly, even if the page is still loading.
  const enquiry = document.getElementById("enquiry");
  if (enquiry && location.hash === "#enquiry")
    addEventListener("load", () => enquiry.scrollIntoView({ behavior: "instant" }));
  setUpEmiCalculator();
  setUpShowcase();
  setUpServiceNav();
  const items = document.querySelectorAll("[data-reveal]");
  if (
    "IntersectionObserver" in window &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    items.forEach((x) => io.observe(x));
  } else items.forEach((x) => x.classList.add("is-visible"));
  // Statistics come from company-stats.js; a figure without a value stays hidden.
  if (window.COMPANY_STATS)
    document.querySelectorAll("[data-stat]").forEach((item) => {
      const value = Number(window.COMPANY_STATS[item.dataset.stat]),
        counter = item.querySelector("[data-count-up]");
      item.hidden = !(Number.isInteger(value) && value > 0);
      if (item.hidden) return;
      counter.dataset.target = value;
      counter.setAttribute("aria-label", value + (counter.dataset.suffix || ""));
    });
  const counters = document.querySelectorAll("[data-count-up]");
  const animateCounter = (el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = "true";
    const target = Number(el.dataset.target) || 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = target + (el.dataset.suffix || "");
      return;
    }
    const duration = 1150,
      start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1),
        ease = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * ease) + (el.dataset.suffix || "");
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            animateCounter(e.target);
            counterObserver.unobserve(e.target);
          }
        }),
      { threshold: 0.45 },
    );
    counters.forEach((el) => counterObserver.observe(el));
  } else counters.forEach(animateCounter);
});

function setUpEnquiryForm() {
  const status = document.querySelector("[data-form-status]");
  if (!status) return;
  const messages = {
    success:
      "Thank you. Your enquiry has been sent, and a confirmation email is on its way to you.",
    received:
      "Thank you. Your enquiry has been sent, but we could not email you a confirmation.",
    invalid: "Please review the form details and try again.",
    processing:
      "This enquiry is already being sent. Please wait a moment before trying again.",
    limited:
      "Too many enquiries were sent recently. Please try later, or use the phone or email details.",
    error:
      "We could not send your message just now. Please use the phone or email details.",
    unknown:
      "We could not confirm that your message was sent. Please try again, or use the phone or email details.",
  };
  const show = (key) => {
    const ok = key === "success" || key === "received";
    status.textContent = messages[key] || "";
    status.classList.toggle("is-success", ok);
    status.classList.toggle("is-error", !ok && key !== "sending");
  };
  // Result of a submission made without this script (server redirect).
  const result = new URLSearchParams(location.search).get("status");
  if (messages[result]) show(result);

  const form = document.querySelector(".enquiry-form");
  if (!form) return;
  // Pre-select the service when arriving from a "Request A Call-Back" button.
  const wanted = new URLSearchParams(location.search).get("service");
  const match = [...form.elements.subject.options].find(
    (option) => wanted && option.dataset.service === wanted,
  );
  if (match) match.selected = true;
  if (!window.fetch) return;
  const button = form.querySelector('[type="submit"]');
  const checks = {
    name: (value) =>
      !value
        ? "Please enter your full name."
        : value.length < 2 || !/\p{L}/u.test(value)
          ? "Please enter a valid name."
          : "",
    number: (value) => {
      const digits = value.replace(/\D/g, "").length;
      return !value
        ? "Please enter your mobile number."
        : !/^[0-9+()\-. ]+$/.test(value) || digits < 10 || digits > 15
          ? "Please enter a valid mobile number (at least 10 digits)."
          : "";
    },
    email: (value) =>
      !value
        ? "Please enter your email address."
        : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
          ? "Please enter a valid email address."
          : "",
    subject: (value) => (value ? "" : "Please select an enquiry type."),
  };
  const validate = (name) => {
    const field = form.elements[name];
    const message = checks[name](field.value.trim());
    document.getElementById(field.id + "-error").textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    field.setAttribute("aria-describedby", field.id + "-error");
    return !message;
  };
  Object.keys(checks).forEach((name) => {
    const field = form.elements[name];
    const recheck = () => {
      if (field.getAttribute("aria-invalid") === "true") validate(name);
    };
    field.addEventListener("input", recheck);
    field.addEventListener("change", () => validate(name));
    field.addEventListener("blur", () => {
      if (field.value) validate(name);
    });
  });
  form.noValidate = true;
  let busy = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    const invalid = Object.keys(checks).filter((name) => !validate(name));
    if (invalid.length) {
      form.elements[invalid[0]].focus();
      return;
    }

    busy = true;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Sending…";
    button.classList.add("is-loading");
    form.setAttribute("aria-busy", "true");
    status.textContent = "";
    status.classList.remove("is-success", "is-error");
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 60000);
    let key = "unknown";
    try {
      const response = await fetch(form.getAttribute("action"), {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams(new FormData(form)),
        signal: abort.signal,
      });
      const data = await response.json();
      const ok = data.status === "success" || data.status === "received";
      // Success is only reported when the server confirms it.
      if (messages[data.status] && ok === response.ok) key = data.status;
    } catch (error) {
      key = "unknown";
    } finally {
      clearTimeout(timer);
      busy = false;
      button.disabled = false;
      button.textContent = label;
      button.classList.remove("is-loading");
      form.removeAttribute("aria-busy");
    }
    if (key === "success" || key === "received") {
      form.reset();
      form
        .querySelectorAll("[aria-invalid]")
        .forEach((field) => field.removeAttribute("aria-invalid"));
    }
    show(key);
    status.scrollIntoView({ block: "center" });
  });
}

// Monthly instalment on a reducing-balance loan.
function monthlyInstalment(principal, annualRate, years) {
  const months = years * 12,
    rate = annualRate / 1200;
  if (rate === 0) return principal / months;
  const growth = Math.pow(1 + rate, months);
  return (principal * rate * growth) / (growth - 1);
}

// Principal, interest and remaining balance for each month or each loan year.
function repaymentSchedule(principal, annualRate, years, yearly) {
  const emi = monthlyInstalment(principal, annualRate, years),
    rows = [];
  let balance = principal;
  for (let month = 1; month <= years * 12; month++) {
    const interest = (balance * annualRate) / 1200,
      paid = Math.min(emi - interest, balance);
    balance = month === years * 12 ? 0 : balance - paid;
    const period = yearly ? Math.ceil(month / 12) : month;
    if (!rows[period - 1]) rows[period - 1] = { period, principal: 0, interest: 0 };
    const row = rows[period - 1];
    row.principal += paid;
    row.interest += interest;
    row.balance = balance;
  }
  return rows;
}

function setUpEmiCalculator() {
  const box = document.querySelector("[data-emi-calculator]");
  if (!box) return;
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
  const fields = [
    ["emi-amount", "Enter an amount from ₹10,000 to ₹10,00,00,000."],
    ["emi-rate", "Enter a rate from 1% to 30%."],
    ["emi-years", "Enter whole years from 1 to 30."],
  ].map(([id, message]) => {
    const input = document.getElementById(id);
    return {
      id,
      message,
      input,
      range: box.querySelector('[data-emi-range="' + id + '"]'),
      initial: input.value,
    };
  });
  const output = (name) => box.querySelector('[data-emi="' + name + '"]');
  const arc = box.querySelector(".emi-donut__interest"),
    chart = box.querySelector(".emi-donut"),
    toggle = box.querySelector(".emi-schedule__toggle"),
    panel = box.querySelector("#emi-schedule-panel"),
    rows = box.querySelector("[data-emi-rows]"),
    tabs = box.querySelectorAll("[data-emi-period]");
  let values = null,
    yearly = true;
  const paint = (range) => {
    const share = ((range.value - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty("--fill", share + "%");
  };
  const renderSchedule = () => {
    if (panel.hidden) return;
    box.querySelector("[data-emi-heading]").textContent = yearly ? "Year" : "Month";
    rows.textContent = "";
    if (!values) return;
    const fragment = document.createDocumentFragment();
    repaymentSchedule(...values, yearly).forEach((row) => {
      const line = document.createElement("tr");
      [row.period, money.format(row.principal), money.format(row.interest), money.format(row.balance)].forEach((text) => {
        const cell = document.createElement("td");
        cell.textContent = text;
        line.append(cell);
      });
      fragment.append(line);
    });
    rows.append(fragment);
  };
  const update = () => {
    const read = fields.map(({ id, message, input, range }) => {
      const value = input.value.trim() === "" ? NaN : Number(input.value),
        ok =
          value >= Number(input.min) &&
          value <= Number(input.max) &&
          (id !== "emi-years" || Number.isInteger(value));
      document.getElementById(id + "-error").textContent = ok ? "" : message;
      if (ok) input.removeAttribute("aria-invalid");
      else input.setAttribute("aria-invalid", "true");
      if (ok) range.value = value;
      paint(range);
      return ok ? value : null;
    });
    values = read.includes(null) ? null : read;
    if (!values) {
      ["monthly", "principal", "interest", "total"].forEach((name) => (output(name).textContent = "₹—"));
      arc.setAttribute("stroke-dasharray", "0 100");
      chart.setAttribute("aria-label", "Share of principal and interest");
    } else {
      const [principal, rate, years] = values,
        emi = monthlyInstalment(principal, rate, years),
        total = emi * years * 12,
        share = ((total - principal) / total) * 100;
      output("monthly").textContent = money.format(emi);
      output("principal").textContent = money.format(principal);
      output("interest").textContent = money.format(total - principal);
      output("total").textContent = money.format(total);
      arc.setAttribute("stroke-dasharray", share + " " + (100 - share));
      arc.setAttribute("stroke-dashoffset", String(share - 100));
      chart.setAttribute("aria-label", "Principal " + Math.round(100 - share) + "%, interest " + Math.round(share) + "%");
    }
    renderSchedule();
  };
  fields.forEach(({ input, range }) => {
    input.addEventListener("input", update);
    range.addEventListener("input", () => {
      input.value = range.value;
      update();
    });
  });
  box.querySelector("[data-emi-reset]").addEventListener("click", () => {
    fields.forEach((field) => (field.input.value = field.initial));
    update();
  });
  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
    renderSchedule();
  });
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      yearly = tab.dataset.emiPeriod === "yearly";
      tabs.forEach((other) => other.setAttribute("aria-pressed", String(other === tab)));
      renderSchedule();
    }),
  );
  update();
}

// Services on the home page: a list that switches the panel beside it.
// Without JavaScript every panel is simply shown one after another.
function setUpShowcase() {
  const box = document.querySelector("[data-showcase]");
  if (!box) return;
  const list = box.querySelector(".showcase__list"),
    tabs = [...list.querySelectorAll("[data-panel]")],
    panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));
  const select = (index) =>
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i].classList.toggle("is-active", on);
    });
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-orientation", "vertical");
  tabs.forEach((tab, index) => {
    let hover;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => select(index));
    // A short pause stops panels flickering as the pointer crosses the list.
    tab.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") hover = setTimeout(() => select(index), 120);
    });
    tab.addEventListener("pointerleave", () => clearTimeout(hover));
    tab.addEventListener("keydown", (event) => {
      const last = tabs.length - 1,
        next = {
          ArrowDown: index === last ? 0 : index + 1,
          ArrowRight: index === last ? 0 : index + 1,
          ArrowUp: index === 0 ? last : index - 1,
          ArrowLeft: index === 0 ? last : index - 1,
          Home: 0,
          End: last,
        }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  box.classList.add("is-enhanced");
  select(0);
}

function setUpServiceNav() {
  const bar = document.querySelector("[data-service-nav]");
  if (!bar) return;
  const scroller = bar.querySelector(".service-nav__scroller"),
    pills = [...bar.querySelectorAll('a[href^="#"]')],
    sections = pills.map((pill) => document.querySelector(pill.getAttribute("href"))),
    calm = matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.querySelector(".site-header");
  // Sit flush under the header, whose height differs between screen sizes.
  const fit = () => {
    if (header)
      document.documentElement.style.setProperty("--header-edge", Math.floor(header.getBoundingClientRect().height) - 1 + "px");
  };
  fit();
  let active = -1,
    queued = false;
  const update = () => {
    queued = false;
    // The current service is the last one whose top has passed just under the bar.
    const line = bar.getBoundingClientRect().bottom + 80;
    let next = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) next = i;
    });
    if (next === active) return;
    active = next;
    pills.forEach((pill, i) => {
      if (i === active) pill.setAttribute("aria-current", "true");
      else pill.removeAttribute("aria-current");
    });
    // Keep the highlighted pill in view on narrow screens without moving the page.
    const pill = pills[Math.max(active, 0)];
    scroller.scrollTo({
      left: pill.offsetLeft - (scroller.clientWidth - pill.offsetWidth) / 2,
      behavior: calm.matches ? "auto" : "smooth",
    });
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", () => {
    fit();
    queue();
  });
  // Links such as service.html#home-loans land below the bar once the page has loaded.
  const linked = sections.find((section) => "#" + section.id === location.hash);
  if (linked) addEventListener("load", () => linked.scrollIntoView({ behavior: "instant" }));
  update();
}
