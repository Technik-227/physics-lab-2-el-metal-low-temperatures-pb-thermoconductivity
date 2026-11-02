import { useRef, useCallback, useEffect } from "react";
import { useSimStore, isRemoteActive, sendRemote, setLocalOwner } from "../store";
import { createSweepState, resumeSweepState, stepSweep, advanceDiscreteStep, snapshotFrame } from "../physicsEngine";
import { PHYSICS_DT, MAX_SUBSTEPS_PER_FRAME, PHASE, SWEEP_MODE, CMD } from "../constants";

export function usePhysicsEngine() {
  const sweepRef = useRef(null);
  const accumulatorRef = useRef(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(null);

  const loop = useCallback((ts) => {
    const sweep = sweepRef.current;
    if (!sweep) {
      rafRef.current = null;
      return;
    }

    if (lastTsRef.current == null) lastTsRef.current = ts;
    const delta = Math.min((ts - lastTsRef.current) / 1000, 0.25);
    lastTsRef.current = ts;

    sweep.fieldH = useSimStore.getState().fieldH;

    const stepping =
      sweep.phase === PHASE.LOWERING_SAMPLE || (sweep.phase === PHASE.MEASURING && sweep.mode === SWEEP_MODE.CONTINUOUS);
    if (stepping) {
      accumulatorRef.current += delta;
      let substeps = 0;
      while (accumulatorRef.current >= PHYSICS_DT && substeps < MAX_SUBSTEPS_PER_FRAME) {
        stepSweep(sweep, PHYSICS_DT);
        accumulatorRef.current -= PHYSICS_DT;
        substeps++;
      }
    }

    useSimStore.getState().tick(snapshotFrame(sweep));
    const waiting = sweep.phase === PHASE.COMPLETED || (sweep.phase === PHASE.MEASURING && sweep.mode === SWEEP_MODE.DISCRETE);
    rafRef.current = waiting ? null : requestAnimationFrame(loop);
  }, []);

  const kick = useCallback(() => {
    accumulatorRef.current = 0;
    lastTsRef.current = null;
    if (rafRef.current == null) rafRef.current = requestAnimationFrame(loop);
  }, [loop]);

  const stopLocal = useCallback(() => {
    sweepRef.current = null;
    accumulatorRef.current = 0;
    setLocalOwner(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startSweep = useCallback(
    (params) => {
      stopLocal();
      if (isRemoteActive() && sendRemote(CMD.START_SWEEP, params)) return;

      sweepRef.current = createSweepState(params);
      setLocalOwner(true);
      kick();
    },
    [stopLocal, kick],
  );

  const runDiscreteStep = useCallback(() => {
    const sweep = sweepRef.current;
    if (sweep) {
      if (sweep.mode !== SWEEP_MODE.DISCRETE) return;
      sweep.fieldH = useSimStore.getState().fieldH;
      advanceDiscreteStep(sweep);
      useSimStore.getState().tick(snapshotFrame(sweep));
      return;
    }
    if (isRemoteActive()) sendRemote(CMD.STEP, {});
  }, []);

  const stopSim = useCallback(() => {
    stopLocal();
    sendRemote(CMD.RESET, {});
  }, [stopLocal]);

  useEffect(() => {
    const adopt = () => {
      if (sweepRef.current || isRemoteActive()) return;
      const s = useSimStore.getState();
      if (s.phase !== PHASE.LOWERING_SAMPLE && s.phase !== PHASE.MEASURING) return;
      sweepRef.current = resumeSweepState({
        curve: s.curve,
        mode: s.sweepMode,
        fieldH: s.fieldH,
        phase: s.phase,
        temperatureK: s.temperatureK,
        lowerProgress: s.lowerProgress,
        t: s.elapsedTime,
      });
      setLocalOwner(true);
      kick();
    };
    const release = () => {
      const sweep = sweepRef.current;
      if (sweep && sweep.phase !== PHASE.COMPLETED) return;
      stopLocal();
    };
    return useSimStore.subscribe((state, prev) => {
      if (state.connectionStatus === prev.connectionStatus) return;
      if (state.connectionStatus === "open") release();
      else adopt();
    });
  }, [kick, stopLocal]);

  useEffect(() => stopLocal, [stopLocal]);

  return { startSweep, runDiscreteStep, stopSim };
}
