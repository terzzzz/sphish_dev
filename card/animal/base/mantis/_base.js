export const MANTIS_MAJOR = {
  category: "Mantis",
  baseHp: 500,
  majorDesc: "Hungry after 50% time; lunges at targets directly in front.",
  onTick(sphish, state, dt) {
    sphish.isHungry = state.progress >= 0.5;
  }
};
