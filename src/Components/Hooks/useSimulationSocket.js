import { useRef, useCallback, useEffect } from "react";
import { useSimStore } from "../store";
import {
  createSweepState,
  stepSweep,
  advanceDiscreteStep,
  triggerQuench as triggerQuenchState,
  snapshotFrame,
} from "../physicsEngine";
import { PHYSICS_DT, MAX_SUBSTEPS_PER_FRAME, PHASE, SWEEP_MODE } from "../constants";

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

    if (sweep.phase !== PHASE.QUENCH_WARNING && sweep.mode === SWEEP_MODE.CONTINUOUS) {
      accumulatorRef.current += delta;

      let substeps = 0;
      while (accumulatorRef.current >= PHYSICS_DT && substeps < MAX_SUBSTEPS_PER_FRAME) {
        stepSweep(sweep, PHYSICS_DT);
        accumulatorRef.current -= PHYSICS_DT;
        substeps++;
      }
    }

    useSimStore.getState().tick(snapshotFrame(sweep));

    if (sweep.phase === PHASE.QUENCH_WARNING) {
      sweepRef.current = null;
      rafRef.current = null;
      return;
    }

    rafRef.current = requestAnimationFrame(loop);
  }, []);

  const startSweep = useCallback(
    (params) => {
      sweepRef.current = createSweepState(params);
      accumulatorRef.current = 0;
      lastTsRef.current = null;
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(loop);
      }
    },
    [loop],
  );

  const runDiscreteStep = useCallback(() => {
    const sweep = sweepRef.current;
    if (!sweep || sweep.mode !== SWEEP_MODE.DISCRETE) return;
    advanceDiscreteStep(sweep);
    useSimStore.getState().tick(snapshotFrame(sweep));
  }, []);

  const forceQuench = useCallback(() => {
    const sweep = sweepRef.current;
    if (!sweep) return;
    triggerQuenchState(sweep);
    useSimStore.getState().tick(snapshotFrame(sweep));
    useSimStore.getState().triggerQuenchWarning();
    sweepRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopSim = useCallback(() => {
    sweepRef.current = null;
    accumulatorRef.current = 0;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => stopSim, [stopSim]);

  return { startSweep, runDiscreteStep, forceQuench, stopSim };
}