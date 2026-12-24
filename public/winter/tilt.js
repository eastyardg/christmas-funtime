export function createTilt(onValue, onStatus) {
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const RANGE = 24;       // degrees of tilt for full steering
  const TAU = 0.08;       // smoothing time constant (seconds)
  const WAIT_MS = 2000;   // time allowed for the first sensor event

  let status = null;
  let listening = false;
  let started = false;
  let startPromise = null;
  let timer = 0;
  let generation = 0;

  let pendingCal = true;
  let neutral = 0;
  let orientation;
  let current = 0;
  let smooth = 0;
  let lastTime = null;

  const clamp = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);
  const emit = (v) => { if (onValue) onValue(v); };

  function setStatus(s) {
    if (status === s) return;
    status = s;
    if (onStatus) onStatus(s);
  }

  function screenAngle() {
    const o = typeof screen !== "undefined" && screen.orientation;
    const raw = o && typeof o.angle === "number" ? o.angle : window.orientation;
    return ((((Number(raw) || 0) % 360) + 360) % 360) * DEG;
  }

  function steeringAngle(beta, gamma) {
    const b = beta * DEG;
    const g = gamma * DEG;
    const t = screenAngle();

    // Gravity direction in the device frame.
    const gx = Math.sin(g) * Math.cos(b);
    const gy = -Math.sin(b);

    // Gravity component along screen-right; asin gives its dip below level.
    const a = gx * Math.cos(t) - gy * Math.sin(t);
    return Math.asin(clamp(a)) * RAD;
  }

  function onOrientation(e) {
    if (!listening) return;
    const beta = e.beta;
    const gamma = e.gamma;
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return;

    const angle = steeringAngle(beta, gamma);
    if (orientation !== screenAngle()) {
      orientation = screenAngle()
      neutral = angle
      smooth = 0
    }
    const now = performance.now() / 1000;
    current = angle;

    if (!started) {
      started = true;
      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }
      if (pendingCal) {
        neutral = angle;
        pendingCal = false;
      }
      smooth = clamp((angle - neutral) / RANGE);
      lastTime = now;
      setStatus("active");
      emit(smooth);
      return;
    }

    const diff = angle - neutral
    const target = clamp(Math.sign(diff)*Math.max(0,Math.abs(diff)-2)/(RANGE-2))
    if (lastTime === null) {
      smooth = target;
    } else {
      const dt = Math.min(Math.max(now - lastTime, 0), 0.1);
      smooth += (target - smooth) * (1 - Math.exp(-dt / TAU));
    }
    lastTime = now;
    emit(smooth);
  }

  async function start(gen) {
    if (typeof window === "undefined" || !window.DeviceOrientationEvent) {
      if (gen === generation) setStatus("unavailable");
      return false;
    }

    setStatus("waiting");
    const DOE = window.DeviceOrientationEvent;

    if (typeof DOE.requestPermission === "function") {
      let result;
      try {
        result = await DOE.requestPermission();
      } catch (_) {
        result = "denied";
      }
      if (gen !== generation) return false;
      if (result !== "granted") {
        setStatus("denied");
        return false;
      }
    }

    if (gen !== generation) return false;

    listening = true;
    pendingCal = true;
    started = false;
    lastTime = null;
    window.addEventListener("deviceorientation", onOrientation, true);

    timer = setTimeout(() => {
      if (gen !== generation || started) return;
      stop();
      setStatus("unavailable");
    }, WAIT_MS);

    return true;
  }

  async function enable() {
    if (listening) return true;
    if (startPromise) return startPromise;

    const gen = ++generation;
    const p = start(gen);
    startPromise = p;
    try {
      return await p;
    } finally {
      if (startPromise === p) startPromise = null;
    }
  }

  function calibrate() {
    if (listening && started) {
      neutral = current;
      pendingCal = false;
      smooth = 0;
      lastTime = performance.now() / 1000;
      emit(0);
    } else {
      pendingCal = true;
    }
  }

  function stop() {
    generation++;
    listening = false;
    started = false;
    startPromise = null;
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("deviceorientation", onOrientation, true);
    }
    lastTime = null;
    smooth = 0;
    status = null;
  }

  return { enable, calibrate, stop };
}
