import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CAMERA_FILTERS,
  clampZoom,
  cycleAspectRatio,
  cycleFlashForFacing,
  cycleGridMode,
  cycleTimerSeconds,
  findUltraWideLensId,
  formatShotTimestamp,
  formatZoomLabel,
  getAspectMaskInsets,
  getAspectRatioLabel,
  getAspectRatioValue,
  getAvailableFlashModes,
  getAvailableZoomPresets,
  getFilterPreset,
  getFlashShortLabel,
  getGridAccessibilityLabel,
  getGridLinePositions,
  getGridShortLabel,
  getReviewFrameAspectRatio,
  getTimerAccessibilityLabel,
  getTimerShortLabel,
  shouldTriggerScreenFlash,
  stepZoom,
} from '../utils/cameraFeatures';

describe('camera grid overlay helpers', () => {
  it('cycles grid modes in order off -> thirds -> golden -> crosshair -> off', () => {
    assert.equal(cycleGridMode('off'), 'thirds');
    assert.equal(cycleGridMode('thirds'), 'golden');
    assert.equal(cycleGridMode('golden'), 'crosshair');
    assert.equal(cycleGridMode('crosshair'), 'off');
  });

  it('returns compact HUD labels and accessible labels for each grid mode', () => {
    assert.equal(getGridShortLabel('off'), 'OFF');
    assert.equal(getGridShortLabel('thirds'), '3×3');
    assert.equal(getGridShortLabel('golden'), 'PHI');
    assert.equal(getGridShortLabel('crosshair'), 'CROSS');

    assert.equal(getGridAccessibilityLabel('off'), 'Grid: Off');
    assert.equal(getGridAccessibilityLabel('thirds'), 'Grid: Rule of thirds');
    assert.equal(getGridAccessibilityLabel('golden'), 'Grid: Golden ratio');
    assert.equal(
      getGridAccessibilityLabel('crosshair'),
      'Grid: Center crosshair',
    );
  });

  it('returns expected normalized guide line positions for each mode', () => {
    assert.deepEqual(getGridLinePositions('off'), {
      vertical: [],
      horizontal: [],
    });

    const thirds = getGridLinePositions('thirds');
    assert.equal(thirds.vertical.length, 2);
    assert.equal(thirds.horizontal.length, 2);
    assert.ok(Math.abs(thirds.vertical[0] - 1 / 3) < 1e-6);
    assert.ok(Math.abs(thirds.vertical[1] - 2 / 3) < 1e-6);

    const golden = getGridLinePositions('golden');
    assert.deepEqual(golden, {
      vertical: [0.382, 0.618],
      horizontal: [0.382, 0.618],
    });

    assert.deepEqual(getGridLinePositions('crosshair'), {
      vertical: [0.5],
      horizontal: [0.5],
    });
  });
});

describe('camera aspect ratio helpers', () => {
  it('cycles aspect ratios in order 4:3 -> 16:9 -> 1:1 -> 4:3', () => {
    assert.equal(cycleAspectRatio('4:3'), '16:9');
    assert.equal(cycleAspectRatio('16:9'), '1:1');
    assert.equal(cycleAspectRatio('1:1'), '4:3');
  });

  it('returns portrait ratio values and readable labels', () => {
    assert.equal(getAspectRatioValue('4:3'), 3 / 4);
    assert.equal(getAspectRatioValue('16:9'), 9 / 16);
    assert.equal(getAspectRatioValue('1:1'), 1);

    assert.equal(getAspectRatioLabel('4:3'), 'Aspect ratio: 4:3 standard');
    assert.equal(getAspectRatioLabel('16:9'), 'Aspect ratio: 16:9 wide');
    assert.equal(getAspectRatioLabel('1:1'), 'Aspect ratio: 1:1 square');
  });

  it('matches review frame aspect ratio to shot ratio and orientation', () => {
    assert.equal(getReviewFrameAspectRatio('1:1', 1000, 2000), 1);
    assert.equal(getReviewFrameAspectRatio('1:1', 2000, 1000), 1);

    assert.equal(getReviewFrameAspectRatio('4:3', 1080, 1440), 3 / 4);
    assert.equal(getReviewFrameAspectRatio('4:3', 1440, 1080), 4 / 3);

    assert.equal(getReviewFrameAspectRatio('16:9', 1080, 1920), 9 / 16);
    assert.equal(getReviewFrameAspectRatio('16:9', 1920, 1080), 16 / 9);
  });

  it('computes letterbox and pillarbox mask insets cleanly', () => {
    assert.deepEqual(getAspectMaskInsets(0, 400, '1:1'), {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    });

    assert.deepEqual(getAspectMaskInsets(300, 500, '1:1'), {
      top: 100,
      bottom: 100,
      left: 0,
      right: 0,
    });

    const pillar = getAspectMaskInsets(300, 500, '16:9');
    assert.equal(pillar.top, 0);
    assert.equal(pillar.bottom, 0);
    assert.ok(Math.abs(pillar.left - 9.375) < 1e-3);
    assert.ok(Math.abs(pillar.right - 9.375) < 1e-3);

    assert.deepEqual(getAspectMaskInsets(600, 400, '1:1'), {
      top: 0,
      bottom: 0,
      left: 100,
      right: 100,
    });
  });
});

describe('camera zoom and lens helpers', () => {
  it('clamps and steps zoom safely within [0, 1]', () => {
    assert.equal(clampZoom(-0.5), 0);
    assert.equal(clampZoom(1.8), 1);
    assert.equal(clampZoom(Number.NaN), 0);
    assert.equal(clampZoom(0.256), 0.26);

    assert.equal(stepZoom(0, -0.05), 0);
    assert.equal(stepZoom(0.2, 0.05), 0.25);
    assert.equal(stepZoom(0.98, 0.05), 1);
  });

  it('formats zoom labels honestly as percentages with UW for iOS ultra-wide', () => {
    assert.equal(formatZoomLabel(0), '0%');
    assert.equal(formatZoomLabel(0, { usingUltraWide: true }), 'UW');
    assert.equal(formatZoomLabel(0.25), '25%');
    assert.equal(formatZoomLabel(0.5), '50%');
    assert.equal(formatZoomLabel(0.75), '75%');
    assert.equal(formatZoomLabel(1), '100%');
  });

  it('includes UW preset only when an ultra-wide lens is available', () => {
    assert.deepEqual(
      getAvailableZoomPresets(false).map((p) => p.id),
      ['0', '25', '50', '75'],
    );
    assert.deepEqual(
      getAvailableZoomPresets(true).map((p) => p.id),
      ['uw', '0', '25', '50', '75'],
    );
  });

  it('finds iOS ultra-wide lens identifier case-insensitively', () => {
    assert.equal(
      findUltraWideLensId([
        {
          deviceType: 'AVCaptureDeviceTypeBuiltInWideAngleCamera',
          localizedName: 'Back Wide Camera',
        },
        {
          deviceType: 'AVCaptureDeviceTypeBuiltInUltraWideCamera',
          localizedName: 'Back Ultra Wide Camera',
        },
      ]),
      'AVCaptureDeviceTypeBuiltInUltraWideCamera',
    );
    assert.equal(
      findUltraWideLensId([
        {
          deviceType: 'AVCaptureDeviceTypeBuiltInWideAngleCamera',
          localizedName: 'Back Wide Camera',
        },
      ]),
      null,
    );
  });
});

describe('enhanced flash and torch helpers', () => {
  it('exposes screen flash on front camera across platforms and restricts back flash on web', () => {
    assert.deepEqual(getAvailableFlashModes('back', 'ios'), ['off', 'auto', 'on']);
    assert.deepEqual(getAvailableFlashModes('back', 'android'), [
      'off',
      'auto',
      'on',
    ]);
    assert.deepEqual(getAvailableFlashModes('back', 'web'), ['off']);
    assert.deepEqual(getAvailableFlashModes('front', 'web'), ['off', 'screen']);
    assert.deepEqual(getAvailableFlashModes('front', 'ios'), ['off', 'screen']);
  });

  it('cycles flash modes appropriately per facing and platform', () => {
    assert.equal(cycleFlashForFacing('off', 'front', 'web'), 'screen');
    assert.equal(cycleFlashForFacing('screen', 'front', 'web'), 'off');
    assert.equal(cycleFlashForFacing('on', 'back', 'ios'), 'off');
    assert.equal(cycleFlashForFacing('auto', 'back', 'web'), 'off');
  });

  it('returns short labels and screen-flash trigger rule', () => {
    assert.equal(getFlashShortLabel('off'), 'OFF');
    assert.equal(getFlashShortLabel('auto'), 'AUTO');
    assert.equal(getFlashShortLabel('on'), 'ON');
    assert.equal(getFlashShortLabel('screen'), 'SCRN');

    assert.equal(shouldTriggerScreenFlash('front', 'screen'), true);
    assert.equal(shouldTriggerScreenFlash('back', 'screen'), false);
    assert.equal(shouldTriggerScreenFlash('front', 'off'), false);
  });
});

describe('self-timer helpers', () => {
  it('cycles timer values off -> 3s -> 10s -> off and formats labels', () => {
    assert.equal(cycleTimerSeconds(0), 3);
    assert.equal(cycleTimerSeconds(3), 10);
    assert.equal(cycleTimerSeconds(10), 0);

    assert.equal(getTimerShortLabel(0), 'OFF');
    assert.equal(getTimerShortLabel(3), '3S');
    assert.equal(getTimerShortLabel(10), '10S');

    assert.equal(getTimerAccessibilityLabel(0), 'Self-timer: Off');
    assert.equal(getTimerAccessibilityLabel(3), 'Self-timer: 3 seconds');
    assert.equal(getTimerAccessibilityLabel(10), 'Self-timer: 10 seconds');
  });
});

describe('color filter preset helpers', () => {
  it('provides both CSS and native FilterFunction arrays for every non-original preset', () => {
    const ids = CAMERA_FILTERS.map((preset) => preset.id);
    assert.equal(new Set(ids).size, ids.length);

    for (const preset of CAMERA_FILTERS) {
      if (preset.id === 'original') {
        assert.equal(preset.cssFilter, 'none');
        assert.equal(preset.nativeFilter.length, 0);
      } else {
        assert.notEqual(preset.cssFilter, 'none');
        assert.ok(preset.nativeFilter.length > 0, `${preset.id} missing nativeFilter`);
      }
    }

    const bw = getFilterPreset('bw');
    assert.equal(bw.label, 'B&W');
    assert.ok(bw.cssFilter.includes('grayscale(1)'));
    assert.ok(
      bw.nativeFilter.some(
        (fn) => 'grayscale' in fn && fn.grayscale === 1,
      ),
    );

    const noir = getFilterPreset('noir');
    assert.ok(noir.cssFilter.includes('grayscale(1)'));
    assert.ok(
      noir.nativeFilter.some(
        (fn) => 'grayscale' in fn && fn.grayscale === 1,
      ),
    );

    assert.equal(getFilterPreset(undefined).id, 'original');
  });
});

describe('shot metadata formatting', () => {
  it('formats valid timestamps as HH:MM:SS and handles invalid values', () => {
    const sample = new Date(2026, 5, 1, 9, 5, 7).getTime();
    assert.equal(formatShotTimestamp(sample), '09:05:07');
    assert.equal(formatShotTimestamp(Number.NaN), '');
  });
});
