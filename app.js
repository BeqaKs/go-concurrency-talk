(() => {
  "use strict";

  const slides = [...document.querySelectorAll(".slide")];
  const total = slides.length;
  const progressBar = document.getElementById("progressBar");
  const slideNum = document.getElementById("slideNum");
  const slideTotal = document.getElementById("slideTotal");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const hint = document.getElementById("hint");
  const deck = document.getElementById("deck");

  let index = 0;
  let transitioning = false;

  slideTotal.textContent = String(total);

  function setProgress() {
    progressBar.style.width = `${((index + 1) / total) * 100}%`;
    slideNum.textContent = String(index + 1);
  }

  function goTo(next) {
    if (transitioning) return;
    const clamped = Math.max(0, Math.min(total - 1, next));
    if (clamped === index) return;
    transitioning = true;

    const prev = slides[index];
    const incoming = slides[clamped];
    prev.classList.remove("is-active");
    prev.classList.add("is-exit");
    incoming.classList.add("is-active");

    window.setTimeout(() => {
      prev.classList.remove("is-exit");
      index = clamped;
      setProgress();
      onEnterSlide(index);
      transitioning = false;
    }, 280);
  }

  function next() {
    goTo(index + 1);
  }

  function prev() {
    goTo(index - 1);
  }

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      prev();
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(total - 1);
    }
  });

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  window.setTimeout(() => hint?.classList.add("is-fade"), 4500);

  /* ---------- slide enter hooks ---------- */
  const hooks = {
    2: () => scheduler.ensureRunning(),
    4: () => selectDemo.reset(),
    7: () => deadlock.reset(),
  };

  function onEnterSlide(i) {
    hooks[i]?.();
  }

  /* ---------- Scheduler canvas ---------- */
  const scheduler = (() => {
    const canvas = document.getElementById("schedCanvas");
    if (!canvas) return { ensureRunning() {}, reset() {} };
    const ctx = canvas.getContext("2d");
    const P = 3;
    const M = 2;
    let queues = Array.from({ length: P }, () => []);
    let machines = Array.from({ length: M }, (_, i) => ({ p: i % P, g: null, stealCooldown: 0 }));
    let nextId = 1;
    let raf = 0;
    let last = 0;
    let running = false;

    function spawn(n = 12) {
      for (let i = 0; i < n; i++) {
        const p = Math.floor(Math.random() * P);
        queues[p].push({
          id: nextId++,
          hue: (nextId * 47) % 360,
          x: 0,
          y: 0,
        });
      }
    }

    function reset() {
      queues = Array.from({ length: P }, () => []);
      machines = Array.from({ length: M }, (_, i) => ({ p: i % P, g: null, stealCooldown: 0 }));
      nextId = 1;
      spawn(9);
    }

    function step(dt) {
      for (const m of machines) {
        m.stealCooldown = Math.max(0, m.stealCooldown - dt);
        if (!m.g) {
          if (queues[m.p].length) {
            m.g = queues[m.p].shift();
            m.g.workLeft = 0.55 + Math.random() * 0.9;
          } else if (m.stealCooldown <= 0) {
            let richest = -1;
            let richestLen = 0;
            for (let i = 0; i < P; i++) {
              if (queues[i].length > richestLen) {
                richestLen = queues[i].length;
                richest = i;
              }
            }
            if (richest >= 0 && richestLen > 1) {
              m.g = queues[richest].pop();
              m.g.workLeft = 0.55 + Math.random() * 0.9;
              m.p = richest;
              m.stealCooldown = 0.8;
            }
          }
        } else {
          m.g.workLeft -= dt;
          if (m.g.workLeft <= 0) m.g = null;
        }
      }
    }

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(16, 16, w - 32, h - 32);

      const colW = (w - 80) / P;
      for (let i = 0; i < P; i++) {
        const x = 40 + i * colW;
        ctx.fillStyle = "rgba(61,255,192,0.08)";
        ctx.strokeStyle = "rgba(61,255,192,0.28)";
        roundRect(ctx, x, 70, colW - 18, h - 160, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8b9bb8";
        ctx.font = "600 16px Outfit, sans-serif";
        ctx.fillText(`P${i}`, x + 12, 58);

        queues[i].forEach((g, qi) => {
          const gx = x + 22 + (qi % 5) * 28;
          const gy = 95 + Math.floor(qi / 5) * 28;
          drawG(gx, gy, g);
        });
      }

      for (let i = 0; i < M; i++) {
        const m = machines[i];
        const x = 40 + m.p * colW + (colW - 18) / 2 - 28 + i * 8;
        const y = h - 70;
        ctx.fillStyle = "#152033";
        ctx.strokeStyle = "#5b9dff";
        roundRect(ctx, x, y, 56, 36, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#5b9dff";
        ctx.font = "700 13px Outfit, sans-serif";
        ctx.fillText(`M${i}`, x + 14, y + 23);
        if (m.g) drawG(x + 42, y - 18, m.g, 1.15);
      }

      ctx.fillStyle = "#8b9bb8";
      ctx.font = "12px Outfit, sans-serif";
      ctx.fillText("work steal when a P queue empties", 40, h - 18);
    }

    function drawG(x, y, g, scale = 1) {
      ctx.beginPath();
      ctx.fillStyle = `hsl(${g.hue} 80% 60%)`;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.arc(x, y, 8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function loop(ts) {
      if (!running) return;
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }

    function ensureRunning() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    }

    reset();
    return {
      ensureRunning,
      reset,
      spawn,
    };
  })();

  /* ---------- Channels ---------- */
  const channelDemo = (() => {
    let buffered = false;
    let capacity = 3;
    let buffer = [];
    let pendingSend = null;
    let pendingRecv = false;
    let tokenSeq = 1;

    const sendState = document.getElementById("chSendState");
    const recvState = document.getElementById("chRecvState");
    const sender = document.getElementById("chSender");
    const receiver = document.getElementById("chReceiver");
    const slots = document.getElementById("chSlots");
    const pipeLabel = document.getElementById("chPipeLabel");
    const bufferedToggle = document.getElementById("chBuffered");

    function render() {
      slots.innerHTML = "";
      buffer.forEach((v) => {
        const el = document.createElement("div");
        el.className = "token";
        el.textContent = String(v);
        slots.appendChild(el);
      });
      pipeLabel.textContent = buffered ? `buffered · ${buffer.length}/${capacity}` : "unbuffered";
      sendState.textContent = pendingSend != null ? "blocked" : "ready";
      recvState.textContent = pendingRecv ? "blocked" : "ready";
      sender.classList.toggle("is-blocked", pendingSend != null);
      receiver.classList.toggle("is-blocked", pendingRecv);
      sender.classList.toggle("is-active", pendingSend == null && !pendingRecv);
      receiver.classList.toggle("is-active", pendingRecv);
    }

    function handoff(value) {
      const token = document.createElement("div");
      token.className = "token is-flying";
      token.textContent = String(value);
      const pipe = document.getElementById("chPipe");
      pipe.appendChild(token);
      const from = sender.getBoundingClientRect();
      const to = receiver.getBoundingClientRect();
      const pipeBox = pipe.getBoundingClientRect();
      token.style.left = `${from.left + from.width / 2 - pipeBox.left - 17}px`;
      token.style.top = `${from.top + from.height / 2 - pipeBox.top - 17}px`;
      requestAnimationFrame(() => {
        token.style.left = `${to.left + to.width / 2 - pipeBox.left - 17}px`;
        token.style.top = `${to.top + to.height / 2 - pipeBox.top - 17}px`;
      });
      window.setTimeout(() => token.remove(), 480);
    }

    function send() {
      const value = tokenSeq++;
      if (!buffered) {
        if (pendingRecv) {
          pendingRecv = false;
          handoff(value);
        } else if (pendingSend == null) {
          pendingSend = value;
        }
      } else if (buffer.length < capacity) {
        buffer.push(value);
        if (pendingRecv) {
          pendingRecv = false;
          const v = buffer.shift();
          handoff(v);
        }
      } else if (pendingSend == null) {
        pendingSend = value;
      }
      render();
    }

    function recv() {
      if (!buffered) {
        if (pendingSend != null) {
          const v = pendingSend;
          pendingSend = null;
          handoff(v);
        } else {
          pendingRecv = true;
        }
      } else if (buffer.length) {
        const v = buffer.shift();
        handoff(v);
        if (pendingSend != null && buffer.length < capacity) {
          buffer.push(pendingSend);
          pendingSend = null;
        }
      } else if (pendingSend != null) {
        const v = pendingSend;
        pendingSend = null;
        handoff(v);
      } else {
        pendingRecv = true;
      }
      render();
    }

    function reset() {
      buffered = !!bufferedToggle?.checked;
      buffer = [];
      pendingSend = null;
      pendingRecv = false;
      tokenSeq = 1;
      render();
    }

    bufferedToggle?.addEventListener("change", () => {
      reset();
    });

    reset();
    return { send, recv, reset };
  })();

  /* ---------- select ---------- */
  const selectDemo = (() => {
    const status = document.getElementById("selStatus");
    const g = document.getElementById("selectG");
    const a = document.getElementById("selA");
    const b = document.getElementById("selB");
    const t = document.getElementById("selT");
    const timer = document.getElementById("selTimer");
    let done = false;
    let timeoutId = 0;

    function clearHot() {
      [a, b, t].forEach((el) => el.classList.remove("is-hot"));
    }

    function finish(which, message) {
      if (done) return;
      done = true;
      clearHot();
      which.classList.add("is-hot");
      g.classList.add("is-done");
      g.querySelector("span").textContent = "selected";
      status.textContent = message;
      timer.classList.remove("is-running");
      window.clearTimeout(timeoutId);
    }

    function reset() {
      done = false;
      clearHot();
      g.classList.remove("is-done");
      g.querySelector("span").textContent = "waiting…";
      status.textContent = "Listening on A, B, and timeout…";
      timer.classList.remove("is-running");
      void timer.offsetWidth;
      timer.classList.add("is-running");
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        finish(t, "case <-time.After(...): timeout");
      }, 2200);
    }

    function fireA() {
      finish(a, "case v := <-a: got from A");
    }

    function fireB() {
      finish(b, "case v := <-b: got from B");
    }

    return { reset, fireA, fireB };
  })();

  /* ---------- WaitGroup / Mutex ---------- */
  const syncDemo = (() => {
    const nEl = document.getElementById("syncN");
    const lockEl = document.getElementById("syncLock");
    const lockLabel = document.getElementById("syncLockLabel");
    const workersEl = document.getElementById("syncWorkers");
    const fill = document.getElementById("syncWgFill");
    const wgText = document.getElementById("syncWgText");
    const N = 5;
    let running = false;

    function reset() {
      running = false;
      nEl.textContent = "0";
      lockEl.classList.remove("is-locked");
      lockLabel.textContent = "unlocked";
      fill.style.width = "0%";
      wgText.textContent = `0 / ${N}`;
      workersEl.innerHTML = "";
      for (let i = 0; i < N; i++) {
        const g = document.createElement("div");
        g.className = "sync-g";
        g.textContent = `G${i + 1}`;
        g.dataset.i = String(i);
        workersEl.appendChild(g);
      }
    }

    async function run() {
      if (running) return;
      running = true;
      reset();
      running = true;
      let n = 0;
      let done = 0;
      const nodes = [...workersEl.children];
      const tasks = nodes.map((node, i) =>
        delay(120 + i * 90).then(async () => {
          if (!running) return;
          node.classList.add("is-working");
          lockEl.classList.add("is-locked");
          lockLabel.textContent = "locked";
          await delay(220);
          if (!running) return;
          n += 1;
          nEl.textContent = String(n);
          lockEl.classList.remove("is-locked");
          lockLabel.textContent = "unlocked";
          node.classList.remove("is-working");
          node.classList.add("is-done");
          done += 1;
          fill.style.width = `${(done / N) * 100}%`;
          wgText.textContent = `${done} / ${N}`;
        })
      );
      await Promise.all(tasks);
      running = false;
    }

    function delay(ms) {
      return new Promise((r) => setTimeout(r, ms));
    }

    reset();
    return { run, reset };
  })();

  /* ---------- Race ---------- */
  const raceDemo = (() => {
    const val = document.getElementById("raceVal");
    const tag = document.getElementById("raceTag");
    const warn = document.getElementById("raceWarn");
    const mutexToggle = document.getElementById("raceMutex");
    let timer = 0;

    function reset() {
      window.clearInterval(timer);
      val.textContent = "0";
      tag.textContent = "—";
      tag.className = "race-meter__tag";
      warn.hidden = true;
    }

    function run() {
      reset();
      const useMutex = !!mutexToggle?.checked;
      const target = 1000;
      let counter = 0;
      let i = 0;
      const steps = 40;

      timer = window.setInterval(() => {
        i += 1;
        if (useMutex) {
          counter = Math.round((i / steps) * target);
        } else {
          const progress = i / steps;
          const lost = Math.floor(180 + Math.random() * 220);
          counter = Math.round(progress * (target - lost));
        }
        val.textContent = String(counter);
        if (i >= steps) {
          window.clearInterval(timer);
          if (useMutex) {
            val.textContent = "1000";
            tag.textContent = "correct";
            tag.classList.add("is-good");
            warn.hidden = true;
          } else {
            const final = 1000 - (180 + Math.floor(Math.random() * 220));
            val.textContent = String(final);
            tag.textContent = "lost updates";
            tag.classList.add("is-bad");
            warn.hidden = false;
          }
        }
      }, 28);
    }

    reset();
    return { run, reset };
  })();

  /* ---------- Deadlock ---------- */
  const deadlock = (() => {
    const g1 = document.getElementById("dlG1");
    const g2 = document.getElementById("dlG2");
    const chA = document.getElementById("dlChA");
    const chB = document.getElementById("dlChB");
    const fatal = document.getElementById("dlFatal");
    let timers = [];

    function clearTimers() {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
    }

    function reset() {
      clearTimers();
      [g1, g2].forEach((g) => {
        g.classList.remove("is-blocked", "is-sending");
      });
      [chA, chB].forEach((c) => c.classList.remove("is-held"));
      fatal.hidden = true;
    }

    function run() {
      reset();
      timers.push(
        window.setTimeout(() => {
          g1.classList.add("is-sending");
          chA.classList.add("is-held");
        }, 200)
      );
      timers.push(
        window.setTimeout(() => {
          g2.classList.add("is-sending");
          chB.classList.add("is-held");
        }, 500)
      );
      timers.push(
        window.setTimeout(() => {
          g1.classList.add("is-blocked");
          g2.classList.add("is-blocked");
          g1.classList.remove("is-sending");
          g2.classList.remove("is-sending");
          fatal.hidden = false;
        }, 1100)
      );
    }

    reset();
    return { run, reset };
  })();

  /* ---------- Worker pool ---------- */
  const poolDemo = (() => {
    const jobsEl = document.getElementById("wpJobs");
    const resultsEl = document.getElementById("wpResults");
    const row = document.getElementById("wpWorkerRow");
    const slider = document.getElementById("wpWorkers");
    const label = document.getElementById("wpWorkerLabel");
    let jobId = 1;
    let workers = [];
    let jobs = [];
    let ticking = false;

    function setWorkerCount(n) {
      label.textContent = String(n);
      row.innerHTML = "";
      workers = Array.from({ length: n }, (_, i) => {
        const el = document.createElement("div");
        el.className = "wp-worker";
        el.innerHTML = `<div class="wp-worker__badge">W${i + 1}</div><div class="wp-worker__task">idle</div>`;
        row.appendChild(el);
        return { el, busy: false, taskEl: el.querySelector(".wp-worker__task") };
      });
      pump();
    }

    function renderJobs() {
      jobsEl.innerHTML = "";
      jobs.forEach((j) => {
        const chip = document.createElement("div");
        chip.className = "job-chip";
        chip.textContent = `job ${j}`;
        jobsEl.appendChild(chip);
      });
    }

    function addJob(count = 1) {
      for (let i = 0; i < count; i++) jobs.push(jobId++);
      renderJobs();
      pump();
    }

    function pump() {
      if (ticking) return;
      ticking = true;
      const tick = () => {
        let assigned = false;
        for (const w of workers) {
          if (w.busy || !jobs.length) continue;
          const job = jobs.shift();
          renderJobs();
          w.busy = true;
          w.el.classList.add("is-busy");
          w.taskEl.textContent = `job ${job}`;
          assigned = true;
          window.setTimeout(() => {
            w.busy = false;
            w.el.classList.remove("is-busy");
            w.taskEl.textContent = "idle";
            const chip = document.createElement("div");
            chip.className = "res-chip";
            chip.textContent = `res ${job * 2}`;
            resultsEl.prepend(chip);
            while (resultsEl.children.length > 8) resultsEl.lastChild.remove();
            pump();
          }, 450 + Math.random() * 500);
        }
        ticking = false;
        if (assigned && jobs.length) {
          ticking = true;
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    }

    function reset() {
      jobs = [];
      jobId = 1;
      resultsEl.innerHTML = "";
      renderJobs();
      setWorkerCount(Number(slider.value));
    }

    slider?.addEventListener("input", () => setWorkerCount(Number(slider.value)));
    reset();
    return { addJob, reset };
  })();

  /* ---------- actions ---------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const map = {
      "sched-spawn": () => scheduler.spawn(10),
      "sched-reset": () => scheduler.reset(),
      "ch-send": () => channelDemo.send(),
      "ch-recv": () => channelDemo.recv(),
      "ch-reset": () => channelDemo.reset(),
      "sel-a": () => selectDemo.fireA(),
      "sel-b": () => selectDemo.fireB(),
      "sel-reset": () => selectDemo.reset(),
      "sync-run": () => syncDemo.run(),
      "sync-reset": () => syncDemo.reset(),
      "race-run": () => raceDemo.run(),
      "race-reset": () => raceDemo.reset(),
      "dl-run": () => deadlock.run(),
      "dl-reset": () => deadlock.reset(),
      "wp-job": () => poolDemo.addJob(1),
      "wp-burst": () => poolDemo.addJob(5),
      "wp-reset": () => poolDemo.reset(),
    };
    map[action]?.();
  });

  setProgress();
  deck.focus();
  onEnterSlide(0);
})();
