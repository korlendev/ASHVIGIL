import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_SKILLS_CONFIG } from './heroSkills';
import {
  SKILL_AIM_ASSIST_DEG,
  SKILL_AIM_DEAD_ZONE,
  SKILL_AIM_ZERO_LEN_PX,
  applyMobileConeAimAssist,
  computeAimFromDrag,
  computeCancelRadius,
  computeDragRadius,
  computeRangerVolleyAngles,
  computeReaperUltLanes,
  getAimReachRadius,
  getSkillAimSpec,
  isPointOnCancelButton,
  resolveSkillCastAim,
  simulateVoltDashPath,
} from './skillAim';
import type { HeroId, HeroSkillSlot } from './types';

test('All 15 hero skills define complete aim specs across all 6 canonical shapes', () => {
  const heroes: HeroId[] = ['volt', 'paladin', 'ranger', 'pyro', 'reaper'];
  const slots: HeroSkillSlot[] = ['skill1', 'skill2', 'ultimate'];
  const expectedShapes: Record<HeroId, Record<HeroSkillSlot, string>> = {
    volt: { skill1: 'cone', skill2: 'line', ultimate: 'point' },
    paladin: { skill1: 'cone', skill2: 'self', ultimate: 'self' },
    ranger: { skill1: 'cone', skill2: 'point', ultimate: 'point' },
    pyro: { skill1: 'cone', skill2: 'self', ultimate: 'self' },
    reaper: { skill1: 'point', skill2: 'pullFront', ultimate: 'lanes' },
  };

  for (const hero of heroes) {
    for (const slot of slots) {
      const rank = slot === 'skill1' ? 3 : 2;
      const spec = getSkillAimSpec(hero, slot, rank);
      assert.equal(spec.shape, expectedShapes[hero][slot], `${hero}.${slot} shape mismatch`);
      assert.ok(spec.range > 0, `${hero}.${slot} range must be positive`);
      assert.ok(getAimReachRadius(spec) >= spec.range);
    }
  }

  assert.equal(HERO_SKILLS_CONFIG.volt.ultimate.aim.zoneRadius, 170);
  assert.equal(HERO_SKILLS_CONFIG.reaper.skill2.aim.frontOffset, 110);
  assert.equal(HERO_SKILLS_CONFIG.reaper.ultimate.aim.forwardSpan, 480);
  assert.equal(HERO_SKILLS_CONFIG.reaper.ultimate.aim.backSpan, 140);
  assert.equal(HERO_SKILLS_CONFIG.reaper.ultimate.aim.laneSpacing, 120);
});

test('computeDragRadius, computeCancelRadius, and computeAimFromDrag handle deadzone, clamping, cancel, and rotation', () => {
  assert.equal(computeDragRadius(640, 360), Math.max(56, Math.min(88, 360 * 0.17)));
  assert.equal(computeDragRadius(300, 200), 56);
  assert.equal(computeDragRadius(1920, 1080), 88);

  const dragR = 70;
  const cancelR = computeCancelRadius(dragR);
  assert.ok(Math.abs(cancelR - dragR * 2.4) < 0.001);

  // Deadzone (< 0.22 * 70 = 15.4)
  const deadRes = computeAimFromDrag(8, 6, dragR, SKILL_AIM_DEAD_ZONE, cancelR, false);
  assert.equal(deadRes.zone, 'deadzone');
  assert.ok(deadRes.mag < SKILL_AIM_DEAD_ZONE);

  // Manual zone stretched past dragRadius: mag clamps at 1, direction remains exact unit vector
  const stretchRes = computeAimFromDrag(90, 120, dragR, SKILL_AIM_DEAD_ZONE, cancelR, false);
  assert.equal(stretchRes.zone, 'manual');
  assert.equal(stretchRes.mag, 1);
  assert.ok(Math.abs(stretchRes.dirX - 0.6) < 0.001);
  assert.ok(Math.abs(stretchRes.dirY - 0.8) < 0.001);

  // Beyond cancelRadius -> cancel zone
  const cancelRes = computeAimFromDrag(cancelR + 5, 0, dragR, SKILL_AIM_DEAD_ZONE, cancelR, false);
  assert.equal(cancelRes.zone, 'cancel');

  // isRotated: 90deg CSS portrait transform maps (dx, dy) -> (dy, -dx)
  const rotRes = computeAimFromDrag(0, 50, dragR, SKILL_AIM_DEAD_ZONE, cancelR, true);
  assert.equal(rotRes.zone, 'manual');
  assert.ok(Math.abs(rotRes.dirX - 1) < 0.001);
  assert.ok(Math.abs(rotRes.dirY) < 0.001);
});

test('isPointOnCancelButton respects button radius plus touch slop', () => {
  assert.equal(isPointOnCancelButton(100, 100, 100, 100, 24, 12), true);
  assert.equal(isPointOnCancelButton(135, 100, 100, 100, 24, 12), true); // dist 35 <= 36
  assert.equal(isPointOnCancelButton(137, 100, 100, 100, 24, 12), false); // dist 37 > 36
});

test('resolveSkillCastAim handles auto-aim, PC cursor coords, zero-length guard, and mobile lerp for all 6 shapes', () => {
  // Cone: manual PC world coords
  const coneSpec = getSkillAimSpec('volt', 'skill1', 2);
  const coneManual = resolveSkillCastAim(
    coneSpec,
    2,
    100,
    200,
    { manual: true, dirX: 0, dirY: 0, mag: 1, worldX: 100, worldY: 50 },
    { x: 500, y: 200 },
    1,
    0
  );
  assert.equal(coneManual.manual, true);
  assert.ok(Math.abs(coneManual.dirX) < 0.001);
  assert.ok(Math.abs(coneManual.dirY + 1) < 0.001);

  // Zero-length mouse delta (< 12px) falls back to facing direction instead of (0,0)
  const zeroLenRes = resolveSkillCastAim(
    coneSpec,
    2,
    100,
    200,
    { manual: true, dirX: 0, dirY: 0, mag: 0, worldX: 103, worldY: 204 },
    null,
    0,
    1
  );
  assert.ok(Math.hypot(zeroLenRes.dirX, zeroLenRes.dirY) > 0.99);
  assert.ok(Math.abs(zeroLenRes.dirY - 1) < 0.001);

  // Point: PC cursor clamps between [70, maxRange]
  const voltUltSpec = getSkillAimSpec('volt', 'ultimate', 1); // min 70, max 380
  const tooClose = resolveSkillCastAim(
    voltUltSpec,
    1,
    0,
    0,
    { manual: true, dirX: 1, dirY: 0, mag: 1, worldX: 25, worldY: 0 },
    null,
    1,
    0
  );
  assert.equal(Math.round(Math.hypot(tooClose.targetX, tooClose.targetY)), 70);
  assert.ok(SKILL_AIM_ZERO_LEN_PX === 12);

  const tooFar = resolveSkillCastAim(
    voltUltSpec,
    1,
    0,
    0,
    { manual: true, dirX: 1, dirY: 0, mag: 1, worldX: 900, worldY: 0 },
    null,
    1,
    0
  );
  assert.equal(Math.round(Math.hypot(tooFar.targetX, tooFar.targetY)), 380);

  // Point: Mobile drag magnitude lerps cleanly between minRange (70) and range (360)
  const snareSpec = getSkillAimSpec('ranger', 'skill2', 1);
  const midMag = (SKILL_AIM_DEAD_ZONE + 1) * 0.5;
  const mobilePointMid = resolveSkillCastAim(
    snareSpec,
    1,
    0,
    0,
    { manual: true, dirX: 0, dirY: -1, mag: midMag },
    null,
    1,
    0
  );
  const expectedMidDist = 70 + (360 - 70) * 0.5;
  assert.ok(Math.abs(mobilePointMid.targetY + expectedMidDist) < 0.01);

  // Self: ignores directional displacement, stays centered on player
  const pyroUltSpec = getSkillAimSpec('pyro', 'ultimate', 2);
  const selfRes = resolveSkillCastAim(
    pyroUltSpec,
    2,
    42,
    -18,
    { manual: true, dirX: -1, dirY: 0, mag: 1, worldX: 999, worldY: 999 },
    null,
    1,
    0
  );
  assert.equal(selfRes.isSelf, true);
  assert.equal(selfRes.targetX, 42);
  assert.equal(selfRes.targetY, -18);

  // PullFront: target anchored at player + dir * frontOffset (110)
  const reaperC2Spec = getSkillAimSpec('reaper', 'skill2', 1);
  const pullRes = resolveSkillCastAim(
    reaperC2Spec,
    1,
    10,
    20,
    { manual: true, dirX: 0, dirY: 1, mag: 0.8 },
    null,
    1,
    0
  );
  assert.ok(Math.abs(pullRes.targetX - 10) < 0.001);
  assert.ok(Math.abs(pullRes.targetY - 130) < 0.001);

  // Lanes: preserves normalized aim direction
  const reaperUltSpec = getSkillAimSpec('reaper', 'ultimate', 2);
  const lanesRes = resolveSkillCastAim(
    reaperUltSpec,
    2,
    0,
    0,
    { manual: true, dirX: -0.6, dirY: -0.8, mag: 1 },
    null,
    1,
    0
  );
  assert.ok(Math.abs(lanesRes.dirX + 0.6) < 0.001);
  assert.ok(Math.abs(lanesRes.dirY + 0.8) < 0.001);
});

test('applyMobileConeAimAssist snaps gently <= 7 deg toward Boss/Elite within reach', () => {
  // Elite 4 deg away vs Boss 6 deg away -> Boss wins within 7 deg cone
  const rad4 = (4 * Math.PI) / 180;
  const rad6 = (6 * Math.PI) / 180;
  const rad15 = (15 * Math.PI) / 180;

  const snapped = applyMobileConeAimAssist(
    1,
    0,
    0,
    0,
    220,
    [
      { x: Math.cos(rad4) * 140, y: Math.sin(rad4) * 140, isElite: true },
      { x: Math.cos(-rad6) * 180, y: Math.sin(-rad6) * 180, isBoss: true },
      { x: Math.cos(rad15) * 100, y: Math.sin(rad15) * 100, isBoss: true },
    ],
    SKILL_AIM_ASSIST_DEG
  );
  const snappedAngle = Math.atan2(snapped.dirY, snapped.dirX);
  assert.ok(Math.abs(snappedAngle + rad6) < 0.001);

  // Target outside 7 deg cone or only regular enemy -> no snap
  const unchanged = applyMobileConeAimAssist(
    1,
    0,
    0,
    0,
    220,
    [
      { x: Math.cos(rad15) * 150, y: Math.sin(rad15) * 150, isBoss: true },
      { x: 120, y: 2, isBoss: false, isElite: false },
    ],
    SKILL_AIM_ASSIST_DEG
  );
  assert.equal(unchanged.dirX, 1);
  assert.equal(unchanged.dirY, 0);
});

test('computeRangerVolleyAngles and computeReaperUltLanes stay geometrically symmetric and consistent', () => {
  const angles3 = computeRangerVolleyAngles(0, 3);
  assert.equal(angles3.length, 3);
  assert.ok(Math.abs(angles3[1]) < 0.0001);
  assert.ok(Math.abs(angles3[0] + angles3[2]) < 0.0001);

  const angles7 = computeRangerVolleyAngles(Math.PI * 0.5, 7);
  assert.equal(angles7.length, 7);
  assert.ok(Math.abs(angles7[3] - Math.PI * 0.5) < 0.0001);

  // Diagonal Reaper Ult lanes: 3 parallel lanes spaced 120px orthogonally, span 140+480=620px
  const invSqrt2 = Math.SQRT1_2;
  const lanes = computeReaperUltLanes(100, 100, invSqrt2, invSqrt2, 480, 140, 120);
  assert.equal(lanes.length, 3);
  for (const lane of lanes) {
    const len = Math.hypot(lane.x2 - lane.x1, lane.y2 - lane.y1);
    assert.ok(Math.abs(len - 620) < 0.01);
  }
  const midCenterX = (lanes[0].x1 + lanes[0].x2) * 0.5;
  const side1CenterX = (lanes[1].x1 + lanes[1].x2) * 0.5;
  const midCenterY = (lanes[0].y1 + lanes[0].y2) * 0.5;
  const side1CenterY = (lanes[1].y1 + lanes[1].y2) * 0.5;
  const spacing = Math.hypot(side1CenterX - midCenterX, side1CenterY - midCenterY);
  assert.ok(Math.abs(spacing - 120) < 0.01);
});

test('simulateVoltDashPath clamps to arena walls and deflects around obstacle pillars', () => {
  // Clamp against right wall
  const wallRes = simulateVoltDashPath(1180, 0, 1, 0, 260, 1280, 960, []);
  assert.ok(wallRes.endX <= 1280 - 32 + 0.001);

  // Deflect around pillar directly in front
  const pillarRes = simulateVoltDashPath(0, 10, 1, 0, 260, 1280, 960, [{ x: 100, y: 0, radius: 24 }]);
  for (const pt of pillarRes.points) {
    const d = Math.hypot(pt.x - 100, pt.y - 0);
    assert.ok(d >= 36.9, `Point (${pt.x}, ${pt.y}) penetrated pillar radius+13 (d=${d})`);
  }
});

test('getAimReachRadius stays finite, positive, and non-decreasing across all 15 skills and ranks', () => {
  const heroes: HeroId[] = ['volt', 'paladin', 'ranger', 'pyro', 'reaper'];
  const slotMaxRanks: Record<HeroSkillSlot, number> = {
    skill1: 3,
    skill2: 2,
    ultimate: 2,
  };

  for (const hero of heroes) {
    for (const slot of ['skill1', 'skill2', 'ultimate'] as HeroSkillSlot[]) {
      let prevReach = 0;
      for (let rank = 1; rank <= slotMaxRanks[slot]; rank++) {
        const spec = getSkillAimSpec(hero, slot, rank);
        const reach = getAimReachRadius(spec);
        assert.ok(Number.isFinite(reach) && reach > 0, `${hero}.${slot} r${rank} reach=${reach}`);
        assert.ok(
          reach >= prevReach,
          `${hero}.${slot} reach decreased from r${rank - 1} (${prevReach}) to r${rank} (${reach})`
        );
        prevReach = reach;
      }
    }
  }
});

test('computeDragRadius and computeAimFromDrag guard NaN, Infinity, and dragRadius <= 0 safely', () => {
  for (const [vw, vh] of [
    [NaN, 360],
    [640, NaN],
    [Infinity, 360],
    [-100, 360],
    [0, 0],
  ]) {
    const r = computeDragRadius(vw, vh);
    assert.ok(Number.isFinite(r) && r >= 56 && r <= 88, `computeDragRadius(${vw}, ${vh}) = ${r}`);
  }

  const badCases = [
    computeAimFromDrag(NaN, 10, 70),
    computeAimFromDrag(10, NaN, 70),
    computeAimFromDrag(Infinity, 0, 70),
    computeAimFromDrag(20, -Infinity, 70),
    computeAimFromDrag(30, 40, 0),
    computeAimFromDrag(30, 40, -15),
    computeAimFromDrag(30, 40, NaN),
    computeAimFromDrag(30, 40, Infinity),
  ];

  for (const res of badCases) {
    assert.equal(res.zone, 'deadzone');
    assert.equal(res.mag, 0);
    assert.ok(Number.isFinite(res.dx));
    assert.ok(Number.isFinite(res.dy));
    assert.ok(Number.isFinite(res.dist));
    assert.ok(Number.isFinite(res.dirX));
    assert.ok(Number.isFinite(res.dirY));
  }
});

test('Reaper Ult, Reaper C2, and Ranger C1 indicators share exact geometry with real hitboxes and projectile flight', () => {
  const reaperUltCfg = HERO_SKILLS_CONFIG.reaper.ultimate;
  for (let rank = 1; rank <= 2; rank++) {
    const ultSpec = getSkillAimSpec('reaper', 'ultimate', rank);
    assert.equal(ultSpec.width, reaperUltCfg.sweepHalfWidth * 2);
    assert.equal(ultSpec.forwardSpan, reaperUltCfg.aim.forwardSpan);
    assert.equal(ultSpec.backSpan, reaperUltCfg.aim.backSpan);
    assert.equal(ultSpec.laneSpacing, reaperUltCfg.aim.laneSpacing);
  }

  const reaperC2Cfg = HERO_SKILLS_CONFIG.reaper.skill2;
  for (let rank = 1; rank <= 2; rank++) {
    const c2Spec = getSkillAimSpec('reaper', 'skill2', rank);
    const expectedReach = Math.max(
      reaperC2Cfg.pullRadius[rank - 1],
      (reaperC2Cfg.aim.frontOffset ?? 110) + reaperC2Cfg.slashRadius
    );
    assert.equal(getAimReachRadius(c2Spec), expectedReach);
    assert.equal(expectedReach, 260);
  }

  const rangerC1Cfg = HERO_SKILLS_CONFIG.ranger.skill1;
  for (let rank = 1; rank <= 3; rank++) {
    const c1Spec = getSkillAimSpec('ranger', 'skill1', rank);
    assert.equal(c1Spec.range, rangerC1Cfg.arrowSpeed * rangerC1Cfg.arrowLife);
  }
});

