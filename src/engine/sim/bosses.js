// What the big bosses do besides walking and biting: a slam that knocks out nearby towers, and rage below half their life
(function (DH) {
  const U = DH.UTIL;
  const P = DH.ENGINE.SimParts = DH.ENGINE.SimParts || {}; // functions shared between the files in this folder

  const WINDUP = 0.9; // seconds in which the player sees it coming

  function worthASlam(state, e, radius) {
    return state.towers.some(function (t) { return !(t.buildTimer > 0) && U.dist(e.x, e.y, t.x, t.y) <= radius; });
  }

  function hitAround(state, e, slam) {
    state.towers.forEach(function (t) {
      if (t.buildTimer > 0 || U.dist(e.x, e.y, t.x, t.y) > slam.radius) return;
      t.stunTimer = Math.max(t.stunTimer || 0, slam.towerStun);
      P.addParticles(state, t.x, t.y - 20, 10, "#ffd447", 30, 100, 2, 4.5, 0.5);
    });
    state.soldiers.slice().forEach(function (s) {
      if (s.alive && U.dist(e.x, e.y, s.x, s.y) <= slam.radius * 0.7) P.damageFriendly(state, s, slam.damage, false, e.x);
    });
    if (state.hero.alive && U.dist(e.x, e.y, state.hero.x, state.hero.y) <= slam.radius * 0.7) {
      P.damageFriendly(state, state.hero, slam.damage, true, e.x);
    }
    P.addShockwave(state, e.x, e.y, slam.radius, "#ff6a3d");
    P.addParticles(state, e.x, e.y, 26, "#b8a88a", 60, 190, 3, 7, 0.6);
    state.screenShake = Math.max(state.screenShake, 10);
    DH.ENGINE.Audio.play("explosion");
  }

  /** Returns true while the boss stands still for its slam. */
  function updateBoss(state, e, step) {
    if (e.def.isBoss && !e.enraged && e.hp < e.maxHp * 0.5) {
      e.enraged = true;
      P.addShockwave(state, e.x, e.y, 90, "#ff3d2e");
      DH.ENGINE.Audio.play("horde");
      if (DH.UI.showAlert) DH.UI.showAlert("💢 " + e.def.name + " wird wütend und schneller!", "horde", 3.5);
    }
    const slam = e.def.slam;
    if (!slam) return false;
    if (e.slamWindup > 0) {
      e.slamWindup -= step;
      if (e.slamWindup <= 0) hitAround(state, e, slam);
      return true;
    }
    if (e.slamTimer === undefined) e.slamTimer = slam.interval * 0.5;
    e.slamTimer -= step * (e.enraged ? 1.4 : 1);
    if (e.slamTimer > 0 || !worthASlam(state, e, slam.radius)) return false;
    e.slamTimer = slam.interval;
    e.slamWindup = WINDUP;
    P.addFloatingText(state, e.x, e.y - 70, slam.text, "#ff8a5c", 16);
    return true;
  }

  Object.assign(P, { updateBoss: updateBoss, BOSS_WINDUP: WINDUP });
})(window.Deadhold);
