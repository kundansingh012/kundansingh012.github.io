(function () {
// Ball-beam model and cascaded PID controller.
// Equations and parameters from the MTRN8066 final report (sections 3, 4 and 6);
// controller structure, rates, limits and gains from Arduino/5_ball_beam_controller.ino.
// Sign convention: a positive beam angle rolls the ball toward +x, as the firmware assumes.

const PARAMS = {
  g: 9.81,
  mBall: 0.080,          // kg (report table 1)
  bBall: 2.0,            // rolling friction b = 2 from the report, applied as ẍ -= b·ẋ (this reproduces its 69 mm peak)
  Kt: 0.36, Ke: 0.36,    // N·m/A, V·s/rad
  R: 1.3,                // ohm
  L: 8.7e-4,             // H
  B: 1.0,                // N·m·s/rad, viscous damping fitted to the open-loop test
  tauF: 0.6,             // N·m, effective friction torque
  Jc: 0.025 + 4.23e-4 + 5.83e-6, // kg·m², motor (gearbox) + beam + ball rolling inertia
  vSupply: 12,           // V at PWM 255 (PWM 100 = 4.71 V in the report)
  halfBeam: 0.0685,      // m, ball travel
  thetaMax: 18 * Math.PI / 180, // the bench stops the beam
};

const GAINS = { KpOut: 0.22, KdOut: 0.001, KpIn: 65 };
const LIM = { maxAngle: 10, maxPwm: 200, deadband: 50 };
const DT = 1e-4;          // s, Euler step from the report
const OUTER_EVERY = 200;  // 20 ms
const INNER_EVERY = 50;   // 5 ms

function createSim(p = PARAMS) {
  const s = { x: 0, v: 0, th: 0, w: 0, I: 0, t: 0, n: 0, target: 0, thTarget: 0, prevX: 0, pwm: 0, gains: { ...GAINS } };

  function drive(out) {
    const total = Math.max(-LIM.maxPwm, Math.min(LIM.maxPwm, out));
    if (total === 0) return 0;
    const mag = LIM.deadband + (Math.min(Math.abs(Math.round(total)), LIM.maxPwm) - 1) * (255 - LIM.deadband) / (LIM.maxPwm - 1);
    return Math.sign(total) * mag;
  }

  function step() {
    // controllers, on the firmware's schedule
    if (s.n % OUTER_EVERY === 0) {
      const xmm = s.x * 1000, err = s.target - xmm;
      const dMeas = (xmm - s.prevX) / 0.02; s.prevX = xmm;
      s.thTarget = Math.max(-LIM.maxAngle, Math.min(LIM.maxAngle, s.gains.KpOut * err - s.gains.KdOut * dMeas));
    }
    if (s.n % INNER_EVERY === 0) {
      const thDeg = s.th * 180 / Math.PI;
      s.pwm = drive(Math.trunc(s.gains.KpIn * (s.thTarget - thDeg)));
    }
    // plant
    const V = s.pwm / 255 * p.vSupply;
    const dI = (V - p.R * s.I - p.Ke * s.w) / p.L;
    const J = p.Jc + p.mBall * s.x * s.x;
    const drivingTorque = p.Kt * s.I + p.mBall * p.g * s.x * Math.cos(s.th);
    let dw;
    if (Math.abs(s.w) < 1e-3 && Math.abs(drivingTorque) <= p.tauF) { s.w = 0; dw = 0; }
    else dw = (drivingTorque - p.tauF * Math.sign(s.w || drivingTorque) - p.B * s.w) / J;
    const dv = (5 / 7) * p.g * Math.sin(s.th) - p.bBall * s.v;

    s.I += dI * DT;
    s.w += dw * DT;
    s.th += s.w * DT;
    s.v += dv * DT;
    s.x += s.v * DT;
    if (Math.abs(s.th) > p.thetaMax) { s.th = Math.sign(s.th) * p.thetaMax; s.w = 0; }
    if (Math.abs(s.x) > p.halfBeam) { s.x = Math.sign(s.x) * p.halfBeam; s.v = 0; }
    s.t += DT; s.n++;
  }

  return {
    state: s,
    advance(seconds) { const k = Math.round(seconds / DT); for (let i = 0; i < k; i++) step(); },
    reset() { Object.assign(s, { x: 0, v: 0, th: 0, w: 0, I: 0, t: 0, n: 0, thTarget: 0, prevX: 0, pwm: 0 }); },
  };
}

// Measured run, Data/closed_loop_data.csv from row 213: ball position in mm every 50 ms,
// the 40 mm setpoint applied at sample 10.
const MEASURED_STEP = [-8.90,-8.90,-9.07,-9.07,-9.07,-8.90,-9.07,-9.07,-8.90,-8.90,-9.07,-9.88,-8.25,-0.08,9.23,20.50,34.22,44.52,40.11,69.67,67.22,70.00,63.47,61.34,56.28,49.09,41.41,37.33,31.45,28.83,25.24,24.10,23.93,24.75,27.20,29.98,35.20,39.29,45.33,48.93,53.83,59.87,61.67,61.34,60.53,59.71,51.38,47.46,43.05,39.78,35.86,33.57,31.28,30.47,30.79,31.61,33.73,35.86,40.76,43.21,47.13,49.74,52.85,53.34,54.64,58.07,59.54,53.34,50.56,47.95,44.35,42.39,39.78,38.31,36.35,35.69,34.88,34.22,34.22,34.55,35.37,35.04,36.02,36.18,37.82,36.67,39.29,39.78,40.92,41.25,41.74,42.72,42.72,43.21,44.03,44.68,44.52,45.01,45.33,45.33,44.68,44.52,44.52,44.52,44.35,44.52,44.84,44.52,44.52,44.35,44.35,44.35,44.35,44.68,44.35,44.19,43.86,43.21,43.21,43.21,43.21,43.21,43.37,43.37,43.37,43.37,43.37,43.37,43.37,43.37,44.35,43.37,43.37,43.37,43.37,43.37,43.37,44.52,43.37,43.54,43.70,43.37,43.37,43.37,43.37,43.37,43.37,43.86,43.70,43.37,43.54,43.54,44.19,44.03,43.54,43.21,43.37,43.70,43.54,43.54,43.70,43.70,43.70,43.70];
const MEASURED_DT = 0.05;
const MEASURED_STEP_AT = 10;

window.BallBeam = { PARAMS, GAINS, createSim, MEASURED_STEP, MEASURED_DT, MEASURED_STEP_AT };
})();
